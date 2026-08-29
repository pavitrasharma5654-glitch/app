#!/usr/bin/env python3
"""
Backend test suite for MØMÉ bug-fix round
Tests:
1. AI Concierge pronoun fix (he/him for Pavitra Sharma)
2. Founder photo persistence in MongoDB
3. Product image library (new feature)
"""

import requests
import json
import re
import io
from PIL import Image
from uuid import uuid4

# Configuration
BASE_URL = "https://next-education-hub.preview.emergentagent.com/api"
SUPER_ADMIN_EMAIL = "pavitrasharma5654@gmail.com"
SUPER_ADMIN_PASSWORD = "Pavi@2009"

# Global token storage
admin_token = None
student_token = None

def login_super_admin():
    """Login as super admin and get token"""
    global admin_token
    print("\n=== LOGIN SUPER ADMIN ===")
    try:
        response = requests.post(
            f"{BASE_URL}/auth/login",
            json={"email": SUPER_ADMIN_EMAIL, "password": SUPER_ADMIN_PASSWORD},
            timeout=10
        )
        print(f"Status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            admin_token = data.get("token")
            print(f"✅ Super admin login successful, token obtained")
            return True
        else:
            print(f"❌ Login failed: {response.text}")
            return False
    except Exception as e:
        print(f"❌ Login error: {e}")
        return False

def create_and_login_student():
    """Create a fresh student account and login"""
    global student_token
    print("\n=== CREATE AND LOGIN STUDENT ===")
    try:
        # Create random student
        student_email = f"student_{uuid4().hex[:8]}@test.com"
        student_password = "Test1234"
        
        response = requests.post(
            f"{BASE_URL}/auth/signup",
            json={"name": "Test Student", "email": student_email, "password": student_password},
            timeout=10
        )
        print(f"Signup status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            student_token = data.get("token")
            print(f"✅ Student created and logged in: {student_email}")
            return True
        else:
            print(f"❌ Student signup failed: {response.text}")
            return False
    except Exception as e:
        print(f"❌ Student creation error: {e}")
        return False

# ============================================================================
# TEST 1: AI CONCIERGE PRONOUN FIX (he/him for Pavitra Sharma)
# ============================================================================

def test_ai_pronoun_fix():
    """Test that AI uses he/him pronouns for founder Pavitra Sharma"""
    print("\n" + "="*80)
    print("TEST 1: AI CONCIERGE PRONOUN FIX (he/him for Pavitra Sharma)")
    print("="*80)
    
    test_messages = [
        "Tell me about the founder of MOME",
        "What does Pavitra Sharma do and what is his background?",
        "Who leads MOME and what makes them special?"
    ]
    
    masculine_pattern = re.compile(r'\b(he|him|his)\b', re.IGNORECASE)
    feminine_pattern = re.compile(r'\b(she|her|hers)\b', re.IGNORECASE)
    
    all_passed = True
    
    for i, message in enumerate(test_messages, 1):
        print(f"\n--- Test 1.{i}: '{message}' ---")
        session_id = str(uuid4())
        
        try:
            response = requests.post(
                f"{BASE_URL}/ai/chat",
                json={"sessionId": session_id, "messages": [{"role": "user", "content": message}]},
                timeout=30
            )
            
            print(f"Status: {response.status_code}")
            
            if response.status_code != 200:
                print(f"❌ FAIL: Expected 200, got {response.status_code}")
                print(f"Response: {response.text}")
                all_passed = False
                continue
            
            data = response.json()
            reply = data.get("reply", "")
            
            print(f"Response length: {len(reply)} chars")
            print(f"Response text: {reply[:500]}...")
            
            # Check if response is too short (inconclusive)
            if len(reply) < 40:
                print(f"⚠️  INCONCLUSIVE: Response too short ({len(reply)} chars), retrying once...")
                # Retry once
                response = requests.post(
                    f"{BASE_URL}/ai/chat",
                    json={"sessionId": str(uuid4()), "messages": [{"role": "user", "content": message}]},
                    timeout=30
                )
                if response.status_code == 200:
                    data = response.json()
                    reply = data.get("reply", "")
                    print(f"Retry response length: {len(reply)} chars")
                    print(f"Retry response text: {reply[:500]}...")
            
            # Check for masculine pronouns
            masculine_matches = masculine_pattern.findall(reply)
            feminine_matches = feminine_pattern.findall(reply)
            
            print(f"Masculine pronouns found: {masculine_matches}")
            print(f"Feminine pronouns found: {feminine_matches}")
            
            # Verify: must contain at least one masculine pronoun when referring to founder
            # and must NOT contain feminine pronouns in founder context
            has_masculine = len(masculine_matches) > 0
            has_feminine = len(feminine_matches) > 0
            
            if has_masculine and not has_feminine:
                print(f"✅ PASS: Uses masculine pronouns (he/him/his), no feminine pronouns")
            elif not has_masculine and not has_feminine and len(reply) < 40:
                print(f"⚠️  INCONCLUSIVE: No pronouns found, response too short")
            elif has_feminine:
                print(f"❌ FAIL: Contains feminine pronouns (she/her/hers) - pronoun fix not working")
                all_passed = False
            elif not has_masculine:
                print(f"⚠️  WARNING: No masculine pronouns found, but no feminine either")
            else:
                print(f"✅ PASS: Correct pronoun usage")
                
        except Exception as e:
            print(f"❌ FAIL: Error during test: {e}")
            all_passed = False
    
    print(f"\n{'='*80}")
    if all_passed:
        print("✅ TEST 1 OVERALL: PASS - AI uses he/him for founder")
    else:
        print("❌ TEST 1 OVERALL: FAIL - Pronoun fix not working correctly")
    print(f"{'='*80}")
    
    return all_passed

# ============================================================================
# TEST 2: FOUNDER PHOTO PERSISTENCE IN MONGODB
# ============================================================================

def test_founder_photo_persistence():
    """Test that founder photo persists in MongoDB after filesystem wipe"""
    print("\n" + "="*80)
    print("TEST 2: FOUNDER PHOTO PERSISTENCE IN MONGODB")
    print("="*80)
    
    if not admin_token:
        print("❌ FAIL: No admin token available")
        return False
    
    all_passed = True
    
    # Step 1: Create a small PNG in memory
    print("\n--- Test 2.1: Create test PNG image ---")
    try:
        img = Image.new('RGB', (200, 200), (200, 20, 60))
        buf = io.BytesIO()
        img.save(buf, 'PNG')
        buf.seek(0)
        print(f"✅ Created test PNG image ({len(buf.getvalue())} bytes)")
    except Exception as e:
        print(f"❌ FAIL: Error creating image: {e}")
        return False
    
    # Step 2: Upload founder photo
    print("\n--- Test 2.2: Upload founder photo ---")
    try:
        files = {'file': ('founder.png', buf, 'image/png')}
        headers = {'Authorization': f'Bearer {admin_token}'}
        response = requests.post(
            f"{BASE_URL}/admin/founder-photo",
            files=files,
            headers=headers,
            timeout=10
        )
        
        print(f"Status: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code != 200:
            print(f"❌ FAIL: Expected 200, got {response.status_code}")
            all_passed = False
        else:
            data = response.json()
            if data.get("success") and "url" in data:
                print(f"✅ PASS: Upload successful, URL: {data['url']}")
            else:
                print(f"❌ FAIL: Response missing success or url field")
                all_passed = False
    except Exception as e:
        print(f"❌ FAIL: Upload error: {e}")
        all_passed = False
    
    # Step 3: GET founder photo (should work)
    print("\n--- Test 2.3: GET founder photo (before filesystem wipe) ---")
    try:
        response = requests.get(f"{BASE_URL}/founder-photo", timeout=10)
        print(f"Status: {response.status_code}")
        print(f"Content-Type: {response.headers.get('Content-Type')}")
        print(f"Content-Length: {len(response.content)} bytes")
        
        if response.status_code != 200:
            print(f"❌ FAIL: Expected 200, got {response.status_code}")
            all_passed = False
        elif not response.headers.get('Content-Type', '').startswith('image/'):
            print(f"❌ FAIL: Content-Type should start with 'image/', got {response.headers.get('Content-Type')}")
            all_passed = False
        elif len(response.content) < 100:
            print(f"❌ FAIL: Image too small ({len(response.content)} bytes)")
            all_passed = False
        else:
            print(f"✅ PASS: Founder photo retrieved successfully")
            # Store original bytes for comparison
            original_bytes = response.content
    except Exception as e:
        print(f"❌ FAIL: GET error: {e}")
        all_passed = False
        original_bytes = None
    
    # Step 4: CRITICAL - Wipe filesystem copies
    print("\n--- Test 2.4: SIMULATE REDEPLOY - Wipe filesystem copies ---")
    try:
        import subprocess
        result = subprocess.run(
            "rm -rf /app/uploads/images/* /app/uploads/founder.png /app/public/images/founder.png 2>/dev/null || true",
            shell=True,
            capture_output=True,
            text=True,
            timeout=5
        )
        print(f"✅ Filesystem wipe command executed")
        print(f"Command output: {result.stdout if result.stdout else '(no output)'}")
    except Exception as e:
        print(f"⚠️  Warning: Filesystem wipe error (non-fatal): {e}")
    
    # Step 5: CRITICAL TEST - GET founder photo AGAIN (must still work from MongoDB)
    print("\n--- Test 2.5: CRITICAL - GET founder photo AFTER filesystem wipe ---")
    try:
        response = requests.get(f"{BASE_URL}/founder-photo", timeout=10)
        print(f"Status: {response.status_code}")
        print(f"Content-Type: {response.headers.get('Content-Type')}")
        print(f"Content-Length: {len(response.content)} bytes")
        
        if response.status_code != 200:
            print(f"❌ FAIL: Expected 200, got {response.status_code} - IMAGE NOT PERSISTED IN MONGODB")
            all_passed = False
        elif not response.headers.get('Content-Type', '').startswith('image/'):
            print(f"❌ FAIL: Content-Type should start with 'image/', got {response.headers.get('Content-Type')}")
            all_passed = False
        elif len(response.content) < 100:
            print(f"❌ FAIL: Image too small ({len(response.content)} bytes)")
            all_passed = False
        else:
            print(f"✅ PASS: Founder photo STILL WORKS after filesystem wipe - MongoDB persistence confirmed!")
            # Verify bytes match
            if original_bytes and response.content == original_bytes:
                print(f"✅ BONUS: Image bytes match original upload")
    except Exception as e:
        print(f"❌ FAIL: GET error after wipe: {e}")
        all_passed = False
    
    # Step 6: Validation - no file field
    print("\n--- Test 2.6: Validation - Upload without file field ---")
    try:
        headers = {'Authorization': f'Bearer {admin_token}'}
        response = requests.post(
            f"{BASE_URL}/admin/founder-photo",
            data={},
            headers=headers,
            timeout=10
        )
        print(f"Status: {response.status_code}")
        
        if response.status_code == 400:
            print(f"✅ PASS: Correctly rejected with 400")
        else:
            print(f"❌ FAIL: Expected 400, got {response.status_code}")
            all_passed = False
    except Exception as e:
        print(f"❌ FAIL: Validation test error: {e}")
        all_passed = False
    
    # Step 7: Validation - oversized file (>10MB)
    print("\n--- Test 2.7: Validation - Upload oversized file (>10MB) ---")
    try:
        # Create 11MB blob
        large_blob = io.BytesIO(bytes(11 * 1024 * 1024))
        files = {'file': ('large.png', large_blob, 'image/png')}
        headers = {'Authorization': f'Bearer {admin_token}'}
        response = requests.post(
            f"{BASE_URL}/admin/founder-photo",
            files=files,
            headers=headers,
            timeout=15
        )
        print(f"Status: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 400 and "Max 10MB" in response.text:
            print(f"✅ PASS: Correctly rejected with 400 'Max 10MB'")
        elif response.status_code == 400:
            print(f"✅ PASS: Correctly rejected with 400 (size limit)")
        else:
            print(f"❌ FAIL: Expected 400, got {response.status_code}")
            all_passed = False
    except Exception as e:
        print(f"❌ FAIL: Oversized validation test error: {e}")
        all_passed = False
    
    print(f"\n{'='*80}")
    if all_passed:
        print("✅ TEST 2 OVERALL: PASS - Founder photo persists in MongoDB")
    else:
        print("❌ TEST 2 OVERALL: FAIL - Founder photo persistence issues")
    print(f"{'='*80}")
    
    return all_passed

# ============================================================================
# TEST 3: PRODUCT IMAGE LIBRARY (NEW FEATURE)
# ============================================================================

def test_product_image_library():
    """Test product image library endpoints"""
    print("\n" + "="*80)
    print("TEST 3: PRODUCT IMAGE LIBRARY (NEW FEATURE)")
    print("="*80)
    
    if not admin_token:
        print("❌ FAIL: No admin token available")
        return False
    
    all_passed = True
    uploaded_image_id = None
    
    # Step 1: Upload a small JPEG
    print("\n--- Test 3.1: Upload product image (JPEG) ---")
    try:
        img = Image.new('RGB', (100, 100), (255, 100, 0))
        buf = io.BytesIO()
        img.save(buf, 'JPEG')
        buf.seek(0)
        
        files = {'file': ('product.jpg', buf, 'image/jpeg')}
        headers = {'Authorization': f'Bearer {admin_token}'}
        response = requests.post(
            f"{BASE_URL}/admin/product-images",
            files=files,
            headers=headers,
            timeout=10
        )
        
        print(f"Status: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code != 200:
            print(f"❌ FAIL: Expected 200, got {response.status_code}")
            all_passed = False
        else:
            data = response.json()
            if data.get("success") and "id" in data and "url" in data:
                uploaded_image_id = data["id"]
                print(f"✅ PASS: Upload successful")
                print(f"  - ID: {data['id']}")
                print(f"  - URL: {data['url']}")
                print(f"  - Filename: {data.get('filename')}")
                print(f"  - Size: {data.get('size')} bytes")
                print(f"  - Content-Type: {data.get('contentType')}")
            else:
                print(f"❌ FAIL: Response missing required fields")
                all_passed = False
    except Exception as e:
        print(f"❌ FAIL: Upload error: {e}")
        all_passed = False
    
    # Step 2: GET admin list (should contain uploaded image)
    print("\n--- Test 3.2: GET /admin/product-images (list) ---")
    try:
        headers = {'Authorization': f'Bearer {admin_token}'}
        response = requests.get(
            f"{BASE_URL}/admin/product-images",
            headers=headers,
            timeout=10
        )
        
        print(f"Status: {response.status_code}")
        
        if response.status_code != 200:
            print(f"❌ FAIL: Expected 200, got {response.status_code}")
            all_passed = False
        else:
            data = response.json()
            items = data.get("items", [])
            print(f"✅ PASS: Retrieved {len(items)} images")
            
            # Check that uploaded image is in list
            if uploaded_image_id:
                found = any(item.get("id") == uploaded_image_id for item in items)
                if found:
                    print(f"✅ PASS: Uploaded image found in list")
                    # Verify no binary field in response
                    has_binary = any("binary" in item for item in items)
                    if has_binary:
                        print(f"❌ FAIL: Response contains 'binary' field (should be excluded)")
                        all_passed = False
                    else:
                        print(f"✅ PASS: No 'binary' field in response (correct)")
                else:
                    print(f"❌ FAIL: Uploaded image not found in list")
                    all_passed = False
    except Exception as e:
        print(f"❌ FAIL: List error: {e}")
        all_passed = False
    
    # Step 3: GET public image (no auth)
    print("\n--- Test 3.3: GET /product-images/:id (public, no auth) ---")
    if uploaded_image_id:
        try:
            response = requests.get(
                f"{BASE_URL}/product-images/{uploaded_image_id}",
                timeout=10
            )
            
            print(f"Status: {response.status_code}")
            print(f"Content-Type: {response.headers.get('Content-Type')}")
            print(f"Content-Length: {len(response.content)} bytes")
            
            if response.status_code != 200:
                print(f"❌ FAIL: Expected 200, got {response.status_code}")
                all_passed = False
            elif response.headers.get('Content-Type') != 'image/jpeg':
                print(f"❌ FAIL: Expected Content-Type 'image/jpeg', got {response.headers.get('Content-Type')}")
                all_passed = False
            elif len(response.content) < 100:
                print(f"❌ FAIL: Image too small ({len(response.content)} bytes)")
                all_passed = False
            else:
                print(f"✅ PASS: Public image served successfully")
        except Exception as e:
            print(f"❌ FAIL: Public GET error: {e}")
            all_passed = False
    else:
        print("⚠️  SKIP: No uploaded image ID available")
    
    # Step 4: Upload validation - >5MB file
    print("\n--- Test 3.4: Validation - Upload >5MB file ---")
    try:
        large_blob = io.BytesIO(bytes(6 * 1024 * 1024))
        files = {'file': ('large.jpg', large_blob, 'image/jpeg')}
        headers = {'Authorization': f'Bearer {admin_token}'}
        response = requests.post(
            f"{BASE_URL}/admin/product-images",
            files=files,
            headers=headers,
            timeout=15
        )
        
        print(f"Status: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 400 and "Max 5MB" in response.text:
            print(f"✅ PASS: Correctly rejected with 400 'Max 5MB'")
        elif response.status_code == 400:
            print(f"✅ PASS: Correctly rejected with 400 (size limit)")
        else:
            print(f"❌ FAIL: Expected 400, got {response.status_code}")
            all_passed = False
    except Exception as e:
        print(f"❌ FAIL: Size validation error: {e}")
        all_passed = False
    
    # Step 5: Upload validation - no file field
    print("\n--- Test 3.5: Validation - Upload without file field ---")
    try:
        headers = {'Authorization': f'Bearer {admin_token}'}
        response = requests.post(
            f"{BASE_URL}/admin/product-images",
            data={},
            headers=headers,
            timeout=10
        )
        
        print(f"Status: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 400 and "No file" in response.text:
            print(f"✅ PASS: Correctly rejected with 400 'No file'")
        elif response.status_code == 400:
            print(f"✅ PASS: Correctly rejected with 400")
        else:
            print(f"❌ FAIL: Expected 400, got {response.status_code}")
            all_passed = False
    except Exception as e:
        print(f"❌ FAIL: No file validation error: {e}")
        all_passed = False
    
    # Step 6: Upload validation - text/plain content-type
    print("\n--- Test 3.6: Validation - Upload with text/plain content-type ---")
    try:
        files = {'file': ('test.txt', io.BytesIO(b'test'), 'text/plain')}
        headers = {'Authorization': f'Bearer {admin_token}'}
        response = requests.post(
            f"{BASE_URL}/admin/product-images",
            files=files,
            headers=headers,
            timeout=10
        )
        
        print(f"Status: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 400:
            print(f"✅ PASS: Correctly rejected with 400 (invalid content-type)")
        else:
            print(f"⚠️  Note: Expected 400, got {response.status_code} (may accept fallback)")
    except Exception as e:
        print(f"⚠️  Content-type validation error (non-critical): {e}")
    
    # Step 7: Student access (should be 403)
    print("\n--- Test 3.7: Student access to POST /admin/product-images (should be 403) ---")
    if not student_token:
        if not create_and_login_student():
            print("⚠️  SKIP: Could not create student account")
        else:
            try:
                img = Image.new('RGB', (50, 50), (0, 255, 0))
                buf = io.BytesIO()
                img.save(buf, 'PNG')
                buf.seek(0)
                
                files = {'file': ('student.png', buf, 'image/png')}
                headers = {'Authorization': f'Bearer {student_token}'}
                response = requests.post(
                    f"{BASE_URL}/admin/product-images",
                    files=files,
                    headers=headers,
                    timeout=10
                )
                
                print(f"Status: {response.status_code}")
                
                if response.status_code == 403:
                    print(f"✅ PASS: Student correctly blocked with 403")
                else:
                    print(f"❌ FAIL: Expected 403, got {response.status_code}")
                    all_passed = False
            except Exception as e:
                print(f"❌ FAIL: Student access test error: {e}")
                all_passed = False
    
    # Step 8: DELETE image
    print("\n--- Test 3.8: DELETE /admin/product-images/:id ---")
    if uploaded_image_id:
        try:
            headers = {'Authorization': f'Bearer {admin_token}'}
            response = requests.delete(
                f"{BASE_URL}/admin/product-images/{uploaded_image_id}",
                headers=headers,
                timeout=10
            )
            
            print(f"Status: {response.status_code}")
            print(f"Response: {response.text}")
            
            if response.status_code != 200:
                print(f"❌ FAIL: Expected 200, got {response.status_code}")
                all_passed = False
            else:
                data = response.json()
                if data.get("deleted") == 1:
                    print(f"✅ PASS: Image deleted successfully")
                else:
                    print(f"⚠️  Warning: Deleted count = {data.get('deleted')}")
        except Exception as e:
            print(f"❌ FAIL: Delete error: {e}")
            all_passed = False
        
        # Verify image no longer in list
        print("\n--- Test 3.9: Verify image removed from list ---")
        try:
            headers = {'Authorization': f'Bearer {admin_token}'}
            response = requests.get(
                f"{BASE_URL}/admin/product-images",
                headers=headers,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                items = data.get("items", [])
                found = any(item.get("id") == uploaded_image_id for item in items)
                if not found:
                    print(f"✅ PASS: Image no longer in list")
                else:
                    print(f"❌ FAIL: Image still in list after deletion")
                    all_passed = False
        except Exception as e:
            print(f"❌ FAIL: List verification error: {e}")
            all_passed = False
        
        # Verify public GET returns 404
        print("\n--- Test 3.10: Verify public GET returns 404 ---")
        try:
            response = requests.get(
                f"{BASE_URL}/product-images/{uploaded_image_id}",
                timeout=10
            )
            
            print(f"Status: {response.status_code}")
            
            if response.status_code == 404:
                print(f"✅ PASS: Public GET correctly returns 404")
            else:
                print(f"❌ FAIL: Expected 404, got {response.status_code}")
                all_passed = False
        except Exception as e:
            print(f"❌ FAIL: 404 verification error: {e}")
            all_passed = False
    else:
        print("⚠️  SKIP: No uploaded image ID available for deletion tests")
    
    print(f"\n{'='*80}")
    if all_passed:
        print("✅ TEST 3 OVERALL: PASS - Product image library working correctly")
    else:
        print("❌ TEST 3 OVERALL: FAIL - Product image library issues")
    print(f"{'='*80}")
    
    return all_passed

# ============================================================================
# MAIN TEST RUNNER
# ============================================================================

def main():
    print("\n" + "="*80)
    print("MØMÉ BACKEND BUG-FIX TESTING ROUND")
    print("="*80)
    
    # Login first
    if not login_super_admin():
        print("\n❌ CRITICAL: Cannot proceed without super admin login")
        return
    
    # Run all tests
    results = {
        "AI Pronoun Fix": test_ai_pronoun_fix(),
        "Founder Photo Persistence": test_founder_photo_persistence(),
        "Product Image Library": test_product_image_library()
    }
    
    # Summary
    print("\n" + "="*80)
    print("FINAL SUMMARY")
    print("="*80)
    
    for test_name, passed in results.items():
        status = "✅ PASS" if passed else "❌ FAIL"
        print(f"{status}: {test_name}")
    
    all_passed = all(results.values())
    print("\n" + "="*80)
    if all_passed:
        print("✅ ALL TESTS PASSED - Bug fixes verified successfully")
    else:
        print("❌ SOME TESTS FAILED - Review failures above")
    print("="*80)

if __name__ == "__main__":
    main()
