#!/usr/bin/env python3
"""
Phase 8 Backend Testing for MØMÉ Platform
Tests: Marketplace CRUD, Redemption, Submission status, Chat oversight, Staff roles, Form emails
"""

import requests
import json
import time
import io

# Configuration
BASE_URL = "https://next-education-hub.preview.emergentagent.com/api"
SUPER_ADMIN_EMAIL = "pavitrasharma5654@gmail.com"
SUPER_ADMIN_PASSWORD = "Pavi@2009"

# Test state
test_results = {
    "passed": 0,
    "failed": 0,
    "tests": []
}

def log_test(name, passed, details=""):
    """Log test result"""
    status = "✅ PASS" if passed else "❌ FAIL"
    print(f"{status}: {name}")
    if details:
        print(f"   {details}")
    test_results["tests"].append({"name": name, "passed": passed, "details": details})
    if passed:
        test_results["passed"] += 1
    else:
        test_results["failed"] += 1

def signup_user(name, email, password):
    """Create a new user account"""
    try:
        resp = requests.post(f"{BASE_URL}/auth/signup", json={
            "name": name,
            "email": email,
            "password": password
        }, timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            return {"success": True, "token": data.get("token"), "user": data.get("user")}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def login_user(email, password):
    """Login user"""
    try:
        resp = requests.post(f"{BASE_URL}/auth/login", json={
            "email": email,
            "password": password
        }, timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            return {"success": True, "token": data.get("token"), "user": data.get("user"), "loginBonus": data.get("loginBonus", 0)}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def get_my_xp(token):
    """Get current user's XP"""
    try:
        resp = requests.get(f"{BASE_URL}/me/xp", headers={
            "Authorization": f"Bearer {token}"
        }, timeout=10)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def create_test_video_bytes(size_kb=1, unique_marker=None):
    """Create a small MP4 file with valid magic bytes"""
    mp4_header = b'\x00\x00\x00\x20\x66\x74\x79\x70\x69\x73\x6f\x6d\x00\x00\x02\x00'
    mp4_header += b'\x69\x73\x6f\x6d\x69\x73\x6f\x32\x6d\x70\x34\x31'
    if unique_marker:
        mp4_header += unique_marker.encode()
    padding = b'\x00' * (size_kb * 1024 - len(mp4_header))
    return mp4_header + padding

def upload_video(token, file_bytes, title="Test Video", description="Test", category="workshop"):
    """Upload a video"""
    try:
        files = {'file': ('test_video.mp4', io.BytesIO(file_bytes), 'video/mp4')}
        data = {
            'title': title,
            'description': description,
            'category': category
        }
        resp = requests.post(f"{BASE_URL}/videos/upload", headers={
            "Authorization": f"Bearer {token}"
        }, files=files, data=data, timeout=30)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def award_xp(token, user_id, amount, reason="Test award"):
    """Award XP to a user"""
    try:
        resp = requests.post(f"{BASE_URL}/admin/xp/award", headers={
            "Authorization": f"Bearer {token}"
        }, json={
            "userId": user_id,
            "amount": amount,
            "reason": reason
        }, timeout=10)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def main():
    print("=" * 80)
    print("PHASE 8 BACKEND TESTING - MØMÉ Platform")
    print("=" * 80)
    print()

    # Login as super admin
    print("🔐 Logging in as super admin...")
    admin_login = login_user(SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD)
    if not admin_login["success"]:
        print(f"❌ Failed to login as super admin: {admin_login.get('error')}")
        return
    
    admin_token = admin_login["token"]
    print(f"✅ Super admin logged in successfully")
    print()

    # ========================================================================
    # A. MARKETPLACE CRUD
    # ========================================================================
    print("=" * 80)
    print("A. MARKETPLACE CRUD")
    print("=" * 80)
    print()

    # A1. Create product as super admin
    print("A1. Create product as super admin...")
    try:
        resp = requests.post(f"{BASE_URL}/admin/marketplace", headers={
            "Authorization": f"Bearer {admin_token}"
        }, json={
            "name": "Hoodie",
            "mrp": 2500,
            "category": "merch",
            "description": "Premium black",
            "stock": 50
        }, timeout=10)
        
        if resp.status_code == 200:
            data = resp.json()
            product = data.get("product", {})
            product_id = product.get("id")
            
            if product_id and product.get("active") == True and product.get("name") == "Hoodie":
                log_test("A1. Create product as super admin", True, 
                        f"Product created with id={product_id}, active=True")
            else:
                log_test("A1. Create product as super admin", False, 
                        f"Product missing expected fields: {product}")
        else:
            log_test("A1. Create product as super admin", False, 
                    f"Expected 200, got {resp.status_code}: {resp.text}")
    except Exception as e:
        log_test("A1. Create product as super admin", False, f"Exception: {str(e)}")
    print()

    # A2. Create product without name or mrp
    print("A2. Create product without name or mrp...")
    try:
        resp = requests.post(f"{BASE_URL}/admin/marketplace", headers={
            "Authorization": f"Bearer {admin_token}"
        }, json={
            "description": "Test"
        }, timeout=10)
        
        if resp.status_code == 400:
            error_text = resp.text.lower()
            if "name" in error_text and "mrp" in error_text:
                log_test("A2. Create product without name/mrp returns 400", True, 
                        f"Correctly rejected with 400: {resp.text}")
            else:
                log_test("A2. Create product without name/mrp returns 400", False, 
                        f"400 but wrong error message: {resp.text}")
        else:
            log_test("A2. Create product without name/mrp returns 400", False, 
                    f"Expected 400, got {resp.status_code}")
    except Exception as e:
        log_test("A2. Create product without name/mrp returns 400", False, f"Exception: {str(e)}")
    print()

    # A3. GET /api/marketplace/products (no auth) - should see new product
    print("A3. GET /api/marketplace/products (no auth)...")
    try:
        resp = requests.get(f"{BASE_URL}/marketplace/products", timeout=10)
        
        if resp.status_code == 200:
            data = resp.json()
            items = data.get("items", [])
            hoodie_found = any(p.get("name") == "Hoodie" for p in items)
            
            if hoodie_found:
                log_test("A3. GET /marketplace/products returns new product", True, 
                        f"Found Hoodie in {len(items)} products")
            else:
                log_test("A3. GET /marketplace/products returns new product", False, 
                        f"Hoodie not found in {len(items)} products")
        else:
            log_test("A3. GET /marketplace/products returns new product", False, 
                    f"Expected 200, got {resp.status_code}")
    except Exception as e:
        log_test("A3. GET /marketplace/products returns new product", False, f"Exception: {str(e)}")
    print()

    # A4. PATCH product as super admin (set stock=10, active=false)
    print("A4. PATCH product as super admin...")
    try:
        resp = requests.patch(f"{BASE_URL}/admin/marketplace/{product_id}", headers={
            "Authorization": f"Bearer {admin_token}"
        }, json={
            "stock": 10,
            "active": False
        }, timeout=10)
        
        if resp.status_code == 200:
            log_test("A4. PATCH product returns 200", True, "Product updated successfully")
        else:
            log_test("A4. PATCH product returns 200", False, 
                    f"Expected 200, got {resp.status_code}: {resp.text}")
    except Exception as e:
        log_test("A4. PATCH product returns 200", False, f"Exception: {str(e)}")
    print()

    # A5. GET /api/marketplace/products - product should NOT be returned (inactive)
    print("A5. GET /api/marketplace/products - inactive product not visible...")
    try:
        resp = requests.get(f"{BASE_URL}/marketplace/products", timeout=10)
        
        if resp.status_code == 200:
            data = resp.json()
            items = data.get("items", [])
            hoodie_found = any(p.get("name") == "Hoodie" for p in items)
            
            if not hoodie_found:
                log_test("A5. Inactive product not in public list", True, 
                        "Hoodie correctly hidden from public list")
            else:
                log_test("A5. Inactive product not in public list", False, 
                        "Hoodie still visible in public list (should be hidden)")
        else:
            log_test("A5. Inactive product not in public list", False, 
                    f"Expected 200, got {resp.status_code}")
    except Exception as e:
        log_test("A5. Inactive product not in public list", False, f"Exception: {str(e)}")
    print()

    # A6. GET /api/admin/marketplace as super admin - product IS returned
    print("A6. GET /api/admin/marketplace as super admin...")
    try:
        resp = requests.get(f"{BASE_URL}/admin/marketplace", headers={
            "Authorization": f"Bearer {admin_token}"
        }, timeout=10)
        
        if resp.status_code == 200:
            data = resp.json()
            items = data.get("items", [])
            hoodie_found = any(p.get("name") == "Hoodie" for p in items)
            
            if hoodie_found:
                log_test("A6. Staff sees inactive products", True, 
                        f"Hoodie visible in staff list ({len(items)} products)")
            else:
                log_test("A6. Staff sees inactive products", False, 
                        "Hoodie not found in staff list")
        else:
            log_test("A6. Staff sees inactive products", False, 
                    f"Expected 200, got {resp.status_code}")
    except Exception as e:
        log_test("A6. Staff sees inactive products", False, f"Exception: {str(e)}")
    print()

    # A7. PATCH to set active=true again
    print("A7. PATCH to set active=true...")
    try:
        resp = requests.patch(f"{BASE_URL}/admin/marketplace/{product_id}", headers={
            "Authorization": f"Bearer {admin_token}"
        }, json={
            "active": True
        }, timeout=10)
        
        if resp.status_code == 200:
            # Verify it's now in public list
            resp2 = requests.get(f"{BASE_URL}/marketplace/products", timeout=10)
            if resp2.status_code == 200:
                items = resp2.json().get("items", [])
                hoodie_found = any(p.get("name") == "Hoodie" for p in items)
                if hoodie_found:
                    log_test("A7. Reactivate product", True, "Product now visible in public list")
                else:
                    log_test("A7. Reactivate product", False, "Product still not in public list")
            else:
                log_test("A7. Reactivate product", False, "Failed to verify public list")
        else:
            log_test("A7. Reactivate product", False, 
                    f"Expected 200, got {resp.status_code}")
    except Exception as e:
        log_test("A7. Reactivate product", False, f"Exception: {str(e)}")
    print()

    # A8. GET /api/admin/marketplace as student - should be 403
    print("A8. GET /api/admin/marketplace as student...")
    # Create a student user
    student_email = f"student_phase8_{int(time.time())}@test.com"
    student_signup = signup_user("Student Phase8", student_email, "Test1234")
    
    if student_signup["success"]:
        student_token = student_signup["token"]
        try:
            resp = requests.get(f"{BASE_URL}/admin/marketplace", headers={
                "Authorization": f"Bearer {student_token}"
            }, timeout=10)
            
            if resp.status_code == 403:
                log_test("A8. Student cannot access admin marketplace", True, 
                        "Correctly rejected with 403")
            else:
                log_test("A8. Student cannot access admin marketplace", False, 
                        f"Expected 403, got {resp.status_code}")
        except Exception as e:
            log_test("A8. Student cannot access admin marketplace", False, f"Exception: {str(e)}")
    else:
        log_test("A8. Student cannot access admin marketplace", False, 
                f"Failed to create student: {student_signup.get('error')}")
    print()

    # A9. DELETE product as super admin
    print("A9. DELETE product as super admin...")
    try:
        resp = requests.delete(f"{BASE_URL}/admin/marketplace/{product_id}", headers={
            "Authorization": f"Bearer {admin_token}"
        }, timeout=10)
        
        if resp.status_code == 200:
            # Verify it's gone
            resp2 = requests.get(f"{BASE_URL}/admin/marketplace", headers={
                "Authorization": f"Bearer {admin_token}"
            }, timeout=10)
            if resp2.status_code == 200:
                items = resp2.json().get("items", [])
                hoodie_found = any(p.get("id") == product_id for p in items)
                if not hoodie_found:
                    log_test("A9. DELETE product", True, "Product successfully deleted")
                else:
                    log_test("A9. DELETE product", False, "Product still exists after delete")
            else:
                log_test("A9. DELETE product", False, "Failed to verify deletion")
        else:
            log_test("A9. DELETE product", False, 
                    f"Expected 200, got {resp.status_code}")
    except Exception as e:
        log_test("A9. DELETE product", False, f"Exception: {str(e)}")
    print()

    # ========================================================================
    # B. MARKETPLACE REDEEM (XP discount)
    # ========================================================================
    print("=" * 80)
    print("B. MARKETPLACE REDEEM (XP discount)")
    print("=" * 80)
    print()

    # Setup: Create a student with 400 XP
    print("Setup: Creating student with 400 XP...")
    redeem_student_email = f"redeem_student_{int(time.time())}@test.com"
    redeem_signup = signup_user("Redeem Student", redeem_student_email, "Test1234")
    
    if not redeem_signup["success"]:
        print(f"❌ Failed to create redeem student: {redeem_signup.get('error')}")
        return
    
    redeem_student_token = redeem_signup["token"]
    redeem_student_id = redeem_signup["user"]["id"]
    
    # Upload a video to get +5 XP (students only)
    video_bytes = create_test_video_bytes(100, f"redeem_test_{int(time.time())}")
    upload_result = upload_video(redeem_student_token, video_bytes, "Redeem Test Video")
    
    if not upload_result["success"]:
        print(f"❌ Failed to upload video: {upload_result.get('error')}")
        return
    
    # Award 395 more XP to reach 400 total (5 from upload + 395 = 400)
    award_result = award_xp(admin_token, redeem_student_id, 395, "Setup for redeem test")
    if not award_result["success"]:
        print(f"❌ Failed to award XP: {award_result.get('error')}")
        return
    
    # Verify student has 400 XP
    xp_check = get_my_xp(redeem_student_token)
    if xp_check["success"]:
        current_xp = xp_check["data"].get("xp", 0)
        print(f"✅ Student has {current_xp} XP")
    else:
        print(f"❌ Failed to check XP: {xp_check.get('error')}")
        return
    
    # Create a product with MRP=1000 and unlimited stock
    print("Setup: Creating product with MRP=1000...")
    try:
        resp = requests.post(f"{BASE_URL}/admin/marketplace", headers={
            "Authorization": f"Bearer {admin_token}"
        }, json={
            "name": "Test Product",
            "mrp": 1000,
            "category": "test",
            "description": "For redemption testing",
            "stock": -1  # unlimited
        }, timeout=10)
        
        if resp.status_code == 200:
            test_product = resp.json().get("product", {})
            test_product_id = test_product.get("id")
            print(f"✅ Test product created with id={test_product_id}")
        else:
            print(f"❌ Failed to create test product: {resp.text}")
            return
    except Exception as e:
        print(f"❌ Exception creating test product: {str(e)}")
        return
    print()

    # B1. Redeem with xpSpent=50
    print("B1. Redeem with xpSpent=50...")
    try:
        resp = requests.post(f"{BASE_URL}/marketplace/redeem", headers={
            "Authorization": f"Bearer {redeem_student_token}"
        }, json={
            "productId": test_product_id,
            "xpSpent": 50
        }, timeout=10)
        
        if resp.status_code == 200:
            data = resp.json()
            redemption = data.get("redemption", {})
            
            # Verify redemption details
            checks = []
            checks.append(("xpSpent", redemption.get("xpSpent") == 50))
            checks.append(("discountPercent", redemption.get("discountPercent") == 10))
            checks.append(("finalPrice", redemption.get("finalPrice") == 900))
            checks.append(("savings", redemption.get("savings") == 100))
            checks.append(("status", redemption.get("status") == "pending"))
            checks.append(("code starts with MOME-", redemption.get("code", "").startswith("MOME-")))
            
            all_passed = all(check[1] for check in checks)
            failed_checks = [check[0] for check in checks if not check[1]]
            
            if all_passed:
                # Verify XP decreased
                xp_after = get_my_xp(redeem_student_token)
                if xp_after["success"]:
                    new_xp = xp_after["data"].get("xp", 0)
                    if new_xp == current_xp - 50:
                        log_test("B1. Redeem with xpSpent=50", True, 
                                f"Redemption successful, XP decreased from {current_xp} to {new_xp}")
                        current_xp = new_xp
                        redemption_id_1 = redemption.get("id")
                    else:
                        log_test("B1. Redeem with xpSpent=50", False, 
                                f"XP not decreased correctly: {current_xp} -> {new_xp}")
                else:
                    log_test("B1. Redeem with xpSpent=50", False, "Failed to verify XP decrease")
            else:
                log_test("B1. Redeem with xpSpent=50", False, 
                        f"Failed checks: {', '.join(failed_checks)}")
        else:
            log_test("B1. Redeem with xpSpent=50", False, 
                    f"Expected 200, got {resp.status_code}: {resp.text}")
    except Exception as e:
        log_test("B1. Redeem with xpSpent=50", False, f"Exception: {str(e)}")
    print()

    # B2. Redeem with xpSpent=350
    print("B2. Redeem with xpSpent=350...")
    try:
        resp = requests.post(f"{BASE_URL}/marketplace/redeem", headers={
            "Authorization": f"Bearer {redeem_student_token}"
        }, json={
            "productId": test_product_id,
            "xpSpent": 350
        }, timeout=10)
        
        if resp.status_code == 200:
            data = resp.json()
            redemption = data.get("redemption", {})
            
            # Verify: discountPercent=70, finalPrice=300
            if redemption.get("discountPercent") == 70 and redemption.get("finalPrice") == 300:
                # Verify XP decreased
                xp_after = get_my_xp(redeem_student_token)
                if xp_after["success"]:
                    new_xp = xp_after["data"].get("xp", 0)
                    if new_xp == current_xp - 350:
                        log_test("B2. Redeem with xpSpent=350", True, 
                                f"70% discount, finalPrice=300, XP: {current_xp} -> {new_xp}")
                        current_xp = new_xp
                    else:
                        log_test("B2. Redeem with xpSpent=350", False, 
                                f"XP not decreased correctly: {current_xp} -> {new_xp}")
                else:
                    log_test("B2. Redeem with xpSpent=350", False, "Failed to verify XP")
            else:
                log_test("B2. Redeem with xpSpent=350", False, 
                        f"Wrong discount: {redemption.get('discountPercent')}%, price: {redemption.get('finalPrice')}")
        else:
            log_test("B2. Redeem with xpSpent=350", False, 
                    f"Expected 200, got {resp.status_code}: {resp.text}")
    except Exception as e:
        log_test("B2. Redeem with xpSpent=350", False, f"Exception: {str(e)}")
    print()

    # B3. Redeem with xpSpent=30 (invalid)
    print("B3. Redeem with xpSpent=30 (invalid)...")
    try:
        resp = requests.post(f"{BASE_URL}/marketplace/redeem", headers={
            "Authorization": f"Bearer {redeem_student_token}"
        }, json={
            "productId": test_product_id,
            "xpSpent": 30
        }, timeout=10)
        
        if resp.status_code == 400:
            log_test("B3. Invalid xpSpent rejected", True, 
                    f"Correctly rejected with 400: {resp.text}")
        else:
            log_test("B3. Invalid xpSpent rejected", False, 
                    f"Expected 400, got {resp.status_code}")
    except Exception as e:
        log_test("B3. Invalid xpSpent rejected", False, f"Exception: {str(e)}")
    print()

    # B4. Redeem with xpSpent=400 (out of range)
    print("B4. Redeem with xpSpent=400 (out of range)...")
    try:
        resp = requests.post(f"{BASE_URL}/marketplace/redeem", headers={
            "Authorization": f"Bearer {redeem_student_token}"
        }, json={
            "productId": test_product_id,
            "xpSpent": 400
        }, timeout=10)
        
        if resp.status_code == 400:
            log_test("B4. Out of range xpSpent rejected", True, 
                    f"Correctly rejected with 400: {resp.text}")
        else:
            log_test("B4. Out of range xpSpent rejected", False, 
                    f"Expected 400, got {resp.status_code}")
    except Exception as e:
        log_test("B4. Out of range xpSpent rejected", False, f"Exception: {str(e)}")
    print()

    # B5. Redeem with xpSpent=50 when student has 0 XP
    print("B5. Redeem with insufficient XP...")
    try:
        resp = requests.post(f"{BASE_URL}/marketplace/redeem", headers={
            "Authorization": f"Bearer {redeem_student_token}"
        }, json={
            "productId": test_product_id,
            "xpSpent": 50
        }, timeout=10)
        
        if resp.status_code == 400:
            error_text = resp.text.lower()
            if "need" in error_text and "50" in error_text:
                log_test("B5. Insufficient XP rejected", True, 
                        f"Correctly rejected with 400: {resp.text}")
            else:
                log_test("B5. Insufficient XP rejected", False, 
                        f"400 but wrong error: {resp.text}")
        else:
            log_test("B5. Insufficient XP rejected", False, 
                    f"Expected 400, got {resp.status_code}")
    except Exception as e:
        log_test("B5. Insufficient XP rejected", False, f"Exception: {str(e)}")
    print()

    # B6. Redeem as teacher (should be 403)
    print("B6. Teacher cannot redeem...")
    # Create a teacher
    teacher_email = f"teacher_phase8_{int(time.time())}@test.com"
    try:
        # Create teacher via admin endpoint
        resp = requests.post(f"{BASE_URL}/admin/users", headers={
            "Authorization": f"Bearer {admin_token}"
        }, json={
            "name": "Teacher Phase8",
            "email": teacher_email,
            "password": "Test1234",
            "role": "teacher"
        }, timeout=10)
        
        if resp.status_code == 200:
            # Login as teacher
            teacher_login = login_user(teacher_email, "Test1234")
            if teacher_login["success"]:
                teacher_token = teacher_login["token"]
                
                # Try to redeem
                resp2 = requests.post(f"{BASE_URL}/marketplace/redeem", headers={
                    "Authorization": f"Bearer {teacher_token}"
                }, json={
                    "productId": test_product_id,
                    "xpSpent": 50
                }, timeout=10)
                
                if resp2.status_code == 403:
                    error_text = resp2.text.lower()
                    if "student" in error_text:
                        log_test("B6. Teacher cannot redeem", True, 
                                f"Correctly rejected with 403: {resp2.text}")
                    else:
                        log_test("B6. Teacher cannot redeem", False, 
                                f"403 but wrong error: {resp2.text}")
                else:
                    log_test("B6. Teacher cannot redeem", False, 
                            f"Expected 403, got {resp2.status_code}")
            else:
                log_test("B6. Teacher cannot redeem", False, "Failed to login as teacher")
        else:
            log_test("B6. Teacher cannot redeem", False, "Failed to create teacher")
    except Exception as e:
        log_test("B6. Teacher cannot redeem", False, f"Exception: {str(e)}")
    print()

    # B7. Redeem with non-existent productId
    print("B7. Redeem with non-existent productId...")
    # Create another student with XP for this test
    b7_student_email = f"b7_student_{int(time.time())}@test.com"
    b7_signup = signup_user("B7 Student", b7_student_email, "Test1234")
    
    if b7_signup["success"]:
        b7_token = b7_signup["token"]
        b7_id = b7_signup["user"]["id"]
        
        # Award 100 XP
        award_xp(admin_token, b7_id, 100, "B7 test")
        
        try:
            resp = requests.post(f"{BASE_URL}/marketplace/redeem", headers={
                "Authorization": f"Bearer {b7_token}"
            }, json={
                "productId": "nonexistent-id-12345",
                "xpSpent": 50
            }, timeout=10)
            
            if resp.status_code == 404:
                log_test("B7. Non-existent product rejected", True, 
                        f"Correctly rejected with 404: {resp.text}")
            else:
                log_test("B7. Non-existent product rejected", False, 
                        f"Expected 404, got {resp.status_code}")
        except Exception as e:
            log_test("B7. Non-existent product rejected", False, f"Exception: {str(e)}")
    else:
        log_test("B7. Non-existent product rejected", False, "Failed to create student")
    print()

    # B8. Stock depletion test
    print("B8. Stock depletion test...")
    # Create product with stock=1
    try:
        resp = requests.post(f"{BASE_URL}/admin/marketplace", headers={
            "Authorization": f"Bearer {admin_token}"
        }, json={
            "name": "Limited Product",
            "mrp": 500,
            "category": "test",
            "stock": 1
        }, timeout=10)
        
        if resp.status_code == 200:
            limited_product_id = resp.json().get("product", {}).get("id")
            
            # Create student with 100 XP
            b8_student_email = f"b8_student_{int(time.time())}@test.com"
            b8_signup = signup_user("B8 Student", b8_student_email, "Test1234")
            
            if b8_signup["success"]:
                b8_token = b8_signup["token"]
                b8_id = b8_signup["user"]["id"]
                award_xp(admin_token, b8_id, 100, "B8 test")
                
                # First redemption should succeed
                resp2 = requests.post(f"{BASE_URL}/marketplace/redeem", headers={
                    "Authorization": f"Bearer {b8_token}"
                }, json={
                    "productId": limited_product_id,
                    "xpSpent": 50
                }, timeout=10)
                
                if resp2.status_code == 200:
                    # Create another student
                    b8_student2_email = f"b8_student2_{int(time.time())}@test.com"
                    b8_signup2 = signup_user("B8 Student 2", b8_student2_email, "Test1234")
                    
                    if b8_signup2["success"]:
                        b8_token2 = b8_signup2["token"]
                        b8_id2 = b8_signup2["user"]["id"]
                        award_xp(admin_token, b8_id2, 100, "B8 test")
                        
                        # Second redemption should fail (out of stock)
                        resp3 = requests.post(f"{BASE_URL}/marketplace/redeem", headers={
                            "Authorization": f"Bearer {b8_token2}"
                        }, json={
                            "productId": limited_product_id,
                            "xpSpent": 50
                        }, timeout=10)
                        
                        if resp3.status_code == 400:
                            error_text = resp3.text.lower()
                            if "stock" in error_text:
                                log_test("B8. Stock depletion", True, 
                                        f"Out of stock correctly rejected: {resp3.text}")
                            else:
                                log_test("B8. Stock depletion", False, 
                                        f"400 but wrong error: {resp3.text}")
                        else:
                            log_test("B8. Stock depletion", False, 
                                    f"Expected 400, got {resp3.status_code}")
                    else:
                        log_test("B8. Stock depletion", False, "Failed to create second student")
                else:
                    log_test("B8. Stock depletion", False, "First redemption failed")
            else:
                log_test("B8. Stock depletion", False, "Failed to create first student")
        else:
            log_test("B8. Stock depletion", False, "Failed to create limited product")
    except Exception as e:
        log_test("B8. Stock depletion", False, f"Exception: {str(e)}")
    print()

    # B9. GET /api/me/redemptions
    print("B9. GET /api/me/redemptions...")
    # Use the first redeem student who made 2 redemptions
    try:
        resp = requests.get(f"{BASE_URL}/me/redemptions", headers={
            "Authorization": f"Bearer {redeem_student_token}"
        }, timeout=10)
        
        if resp.status_code == 200:
            data = resp.json()
            items = data.get("items", [])
            
            if len(items) >= 2:
                # Check if sorted by createdAt desc
                dates = [item.get("createdAt") for item in items]
                is_sorted = all(dates[i] >= dates[i+1] for i in range(len(dates)-1))
                
                if is_sorted:
                    log_test("B9. GET /me/redemptions", True, 
                            f"Returns {len(items)} redemptions sorted by createdAt desc")
                else:
                    log_test("B9. GET /me/redemptions", False, 
                            "Redemptions not sorted correctly")
            else:
                log_test("B9. GET /me/redemptions", False, 
                        f"Expected at least 2 redemptions, got {len(items)}")
        else:
            log_test("B9. GET /me/redemptions", False, 
                    f"Expected 200, got {resp.status_code}")
    except Exception as e:
        log_test("B9. GET /me/redemptions", False, f"Exception: {str(e)}")
    print()

    # B10. GET /api/admin/redemptions as super admin
    print("B10. GET /api/admin/redemptions as super admin...")
    try:
        resp = requests.get(f"{BASE_URL}/admin/redemptions", headers={
            "Authorization": f"Bearer {admin_token}"
        }, timeout=10)
        
        if resp.status_code == 200:
            data = resp.json()
            items = data.get("items", [])
            
            if len(items) >= 3:
                log_test("B10. GET /admin/redemptions", True, 
                        f"Returns all {len(items)} redemptions")
            else:
                log_test("B10. GET /admin/redemptions", False, 
                        f"Expected at least 3 redemptions, got {len(items)}")
        else:
            log_test("B10. GET /admin/redemptions", False, 
                    f"Expected 200, got {resp.status_code}")
    except Exception as e:
        log_test("B10. GET /admin/redemptions", False, f"Exception: {str(e)}")
    print()

    # B11. PATCH /api/admin/redemptions/{id} status
    print("B11. PATCH /api/admin/redemptions/{id} status...")
    # Get a redemption ID from the list
    try:
        resp = requests.get(f"{BASE_URL}/admin/redemptions", headers={
            "Authorization": f"Bearer {admin_token}"
        }, timeout=10)
        
        if resp.status_code == 200:
            items = resp.json().get("items", [])
            if items:
                redemption_id = items[0].get("id")
                
                # Update status to fulfilled
                resp2 = requests.patch(f"{BASE_URL}/admin/redemptions/{redemption_id}", headers={
                    "Authorization": f"Bearer {admin_token}"
                }, json={
                    "status": "fulfilled"
                }, timeout=10)
                
                if resp2.status_code == 200:
                    # Verify the update
                    resp3 = requests.get(f"{BASE_URL}/admin/redemptions", headers={
                        "Authorization": f"Bearer {admin_token}"
                    }, timeout=10)
                    
                    if resp3.status_code == 200:
                        updated_items = resp3.json().get("items", [])
                        updated_redemption = next((r for r in updated_items if r.get("id") == redemption_id), None)
                        
                        if updated_redemption and updated_redemption.get("status") == "fulfilled":
                            if updated_redemption.get("updatedBy") and updated_redemption.get("updatedAt"):
                                log_test("B11. PATCH redemption status", True, 
                                        f"Status updated to fulfilled with updatedBy and updatedAt")
                            else:
                                log_test("B11. PATCH redemption status", False, 
                                        "Status updated but missing updatedBy/updatedAt")
                        else:
                            log_test("B11. PATCH redemption status", False, 
                                    "Status not updated correctly")
                    else:
                        log_test("B11. PATCH redemption status", False, 
                                "Failed to verify update")
                else:
                    log_test("B11. PATCH redemption status", False, 
                            f"Expected 200, got {resp2.status_code}")
            else:
                log_test("B11. PATCH redemption status", False, "No redemptions found")
        else:
            log_test("B11. PATCH redemption status", False, "Failed to get redemptions")
    except Exception as e:
        log_test("B11. PATCH redemption status", False, f"Exception: {str(e)}")
    print()

    # ========================================================================
    # C. SUBMISSION STATUS UPDATE
    # ========================================================================
    print("=" * 80)
    print("C. SUBMISSION STATUS UPDATE")
    print("=" * 80)
    print()

    # C1. Create a contact form submission
    print("C1. Create contact form submission...")
    try:
        resp = requests.post(f"{BASE_URL}/forms/contact", json={
            "name": "Test User",
            "email": "x@y.com",
            "message": "Hi"
        }, timeout=10)
        
        if resp.status_code == 200:
            submission_id = resp.json().get("id")
            log_test("C1. Create contact form submission", True, 
                    f"Submission created with id={submission_id}")
        else:
            log_test("C1. Create contact form submission", False, 
                    f"Expected 200, got {resp.status_code}")
            submission_id = None
    except Exception as e:
        log_test("C1. Create contact form submission", False, f"Exception: {str(e)}")
        submission_id = None
    print()

    if submission_id:
        # C2. PATCH status to in_progress
        print("C2. PATCH submission status to in_progress...")
        try:
            resp = requests.patch(f"{BASE_URL}/admin/submissions/{submission_id}/status", headers={
                "Authorization": f"Bearer {admin_token}"
            }, json={
                "status": "in_progress"
            }, timeout=10)
            
            if resp.status_code == 200:
                log_test("C2. PATCH submission status", True, 
                        "Status updated to in_progress")
            else:
                log_test("C2. PATCH submission status", False, 
                        f"Expected 200, got {resp.status_code}")
        except Exception as e:
            log_test("C2. PATCH submission status", False, f"Exception: {str(e)}")
        print()

        # C3. Verify status in GET /api/admin/submissions
        print("C3. Verify status in GET /api/admin/submissions...")
        try:
            resp = requests.get(f"{BASE_URL}/admin/submissions", headers={
                "Authorization": f"Bearer {admin_token}"
            }, timeout=10)
            
            if resp.status_code == 200:
                items = resp.json().get("items", [])
                submission = next((s for s in items if s.get("id") == submission_id), None)
                
                if submission and submission.get("status") == "in_progress":
                    log_test("C3. Verify submission status", True, 
                            "Status correctly shows in_progress")
                else:
                    log_test("C3. Verify submission status", False, 
                            f"Status not updated: {submission.get('status') if submission else 'not found'}")
            else:
                log_test("C3. Verify submission status", False, 
                        f"Expected 200, got {resp.status_code}")
        except Exception as e:
            log_test("C3. Verify submission status", False, f"Exception: {str(e)}")
        print()

        # C4. PATCH with invalid status
        print("C4. PATCH with invalid status...")
        try:
            resp = requests.patch(f"{BASE_URL}/admin/submissions/{submission_id}/status", headers={
                "Authorization": f"Bearer {admin_token}"
            }, json={
                "status": "invalid"
            }, timeout=10)
            
            if resp.status_code == 400:
                log_test("C4. Invalid status rejected", True, 
                        f"Correctly rejected with 400: {resp.text}")
            else:
                log_test("C4. Invalid status rejected", False, 
                        f"Expected 400, got {resp.status_code}")
        except Exception as e:
            log_test("C4. Invalid status rejected", False, f"Exception: {str(e)}")
        print()

        # C5. PATCH as student (should be 403)
        print("C5. PATCH as student (should be 403)...")
        try:
            resp = requests.patch(f"{BASE_URL}/admin/submissions/{submission_id}/status", headers={
                "Authorization": f"Bearer {student_token}"
            }, json={
                "status": "resolved"
            }, timeout=10)
            
            if resp.status_code == 403:
                log_test("C5. Student cannot update submission status", True, 
                        "Correctly rejected with 403")
            else:
                log_test("C5. Student cannot update submission status", False, 
                        f"Expected 403, got {resp.status_code}")
        except Exception as e:
            log_test("C5. Student cannot update submission status", False, f"Exception: {str(e)}")
        print()

    # ========================================================================
    # D. CHAT OVERSIGHT LOCKED TO SUPER_ADMIN
    # ========================================================================
    print("=" * 80)
    print("D. CHAT OVERSIGHT LOCKED TO SUPER_ADMIN")
    print("=" * 80)
    print()

    # D1. Create an admin user
    print("D1. Create admin user...")
    admin_user_email = f"admin_phase8_{int(time.time())}@test.com"
    try:
        resp = requests.post(f"{BASE_URL}/admin/users", headers={
            "Authorization": f"Bearer {admin_token}"
        }, json={
            "name": "Admin Phase8",
            "email": admin_user_email,
            "password": "Test1234",
            "role": "admin"
        }, timeout=10)
        
        if resp.status_code == 200:
            log_test("D1. Create admin user", True, f"Admin user created: {admin_user_email}")
            
            # Login as admin
            admin_user_login = login_user(admin_user_email, "Test1234")
            if admin_user_login["success"]:
                admin_user_token = admin_user_login["token"]
            else:
                log_test("D1. Create admin user", False, "Failed to login as admin")
                admin_user_token = None
        else:
            log_test("D1. Create admin user", False, 
                    f"Expected 200, got {resp.status_code}: {resp.text}")
            admin_user_token = None
    except Exception as e:
        log_test("D1. Create admin user", False, f"Exception: {str(e)}")
        admin_user_token = None
    print()

    if admin_user_token:
        # D2. GET /api/admin/chats as admin (should be 403)
        print("D2. GET /api/admin/chats as admin (should be 403)...")
        try:
            resp = requests.get(f"{BASE_URL}/admin/chats", headers={
                "Authorization": f"Bearer {admin_user_token}"
            }, timeout=10)
            
            if resp.status_code == 403:
                log_test("D2. Admin cannot access chat oversight", True, 
                        "Correctly rejected with 403")
            else:
                log_test("D2. Admin cannot access chat oversight", False, 
                        f"Expected 403, got {resp.status_code}")
        except Exception as e:
            log_test("D2. Admin cannot access chat oversight", False, f"Exception: {str(e)}")
        print()

        # D3. GET /api/admin/chats/{threadId} as admin (should be 403)
        print("D3. GET /api/admin/chats/{threadId} as admin (should be 403)...")
        try:
            resp = requests.get(f"{BASE_URL}/admin/chats/some-thread-id", headers={
                "Authorization": f"Bearer {admin_user_token}"
            }, timeout=10)
            
            if resp.status_code == 403:
                log_test("D3. Admin cannot access specific thread", True, 
                        "Correctly rejected with 403")
            else:
                log_test("D3. Admin cannot access specific thread", False, 
                        f"Expected 403, got {resp.status_code}")
        except Exception as e:
            log_test("D3. Admin cannot access specific thread", False, f"Exception: {str(e)}")
        print()

    # D4. GET /api/admin/chats as super admin (should be 200)
    print("D4. GET /api/admin/chats as super admin (should be 200)...")
    try:
        resp = requests.get(f"{BASE_URL}/admin/chats", headers={
            "Authorization": f"Bearer {admin_token}"
        }, timeout=10)
        
        if resp.status_code == 200:
            log_test("D4. Super admin can access chat oversight", True, 
                    "Successfully accessed chat oversight")
        else:
            log_test("D4. Super admin can access chat oversight", False, 
                    f"Expected 200, got {resp.status_code}")
    except Exception as e:
        log_test("D4. Super admin can access chat oversight", False, f"Exception: {str(e)}")
    print()

    # ========================================================================
    # E. STAFF ROLE BROADENING
    # ========================================================================
    print("=" * 80)
    print("E. STAFF ROLE BROADENING")
    print("=" * 80)
    print()

    if admin_user_token:
        # E1. Admin can access basic endpoints
        print("E1. Admin can access basic endpoints...")
        endpoints_to_test = [
            ("GET /admin/stats", f"{BASE_URL}/admin/stats"),
            ("GET /admin/submissions", f"{BASE_URL}/admin/submissions"),
            ("GET /admin/users", f"{BASE_URL}/admin/users"),
            ("GET /admin/site-content", f"{BASE_URL}/admin/site-content"),
            ("GET /admin/conversations", f"{BASE_URL}/admin/conversations"),
            ("GET /admin/marketplace", f"{BASE_URL}/admin/marketplace")
        ]
        
        all_passed = True
        results = []
        for name, url in endpoints_to_test:
            try:
                resp = requests.get(url, headers={
                    "Authorization": f"Bearer {admin_user_token}"
                }, timeout=10)
                
                if resp.status_code == 200:
                    results.append(f"{name}: ✅")
                else:
                    results.append(f"{name}: ❌ ({resp.status_code})")
                    all_passed = False
            except Exception as e:
                results.append(f"{name}: ❌ (Exception)")
                all_passed = False
        
        if all_passed:
            log_test("E1. Admin can access basic endpoints", True, 
                    "\n   ".join(results))
        else:
            log_test("E1. Admin can access basic endpoints", False, 
                    "\n   ".join(results))
        print()

        # E2. Admin cannot change roles (super_admin only)
        print("E2. Admin cannot change roles...")
        try:
            # Use the redeem student ID from earlier
            resp = requests.post(f"{BASE_URL}/admin/users/role", headers={
                "Authorization": f"Bearer {admin_user_token}"
            }, json={
                "userId": redeem_student_id,
                "role": "teacher"
            }, timeout=10)
            
            if resp.status_code == 403:
                log_test("E2. Admin cannot change roles", True, 
                        "Correctly rejected with 403")
            else:
                log_test("E2. Admin cannot change roles", False, 
                        f"Expected 403, got {resp.status_code}")
        except Exception as e:
            log_test("E2. Admin cannot change roles", False, f"Exception: {str(e)}")
        print()

        # E3. Admin can create student but not admin
        print("E3. Admin can create student but not admin...")
        try:
            # Create student - should succeed
            resp1 = requests.post(f"{BASE_URL}/admin/users", headers={
                "Authorization": f"Bearer {admin_user_token}"
            }, json={
                "name": "Test Student",
                "email": f"test_student_{int(time.time())}@test.com",
                "password": "Test1234",
                "role": "student"
            }, timeout=10)
            
            # Try to create admin - should fail
            resp2 = requests.post(f"{BASE_URL}/admin/users", headers={
                "Authorization": f"Bearer {admin_user_token}"
            }, json={
                "name": "Test Admin",
                "email": f"test_admin_{int(time.time())}@test.com",
                "password": "Test1234",
                "role": "admin"
            }, timeout=10)
            
            if resp1.status_code == 200 and resp2.status_code == 403:
                log_test("E3. Admin can create student but not admin", True, 
                        "Student creation: 200, Admin creation: 403")
            else:
                log_test("E3. Admin can create student but not admin", False, 
                        f"Student: {resp1.status_code}, Admin: {resp2.status_code}")
        except Exception as e:
            log_test("E3. Admin can create student but not admin", False, f"Exception: {str(e)}")
        print()

    # E4. Expert can access and create marketplace items
    print("E4. Expert can access and create marketplace items...")
    expert_email = f"expert_phase8_{int(time.time())}@test.com"
    try:
        # Create expert user
        resp = requests.post(f"{BASE_URL}/admin/users", headers={
            "Authorization": f"Bearer {admin_token}"
        }, json={
            "name": "Expert Phase8",
            "email": expert_email,
            "password": "Test1234",
            "role": "expert"
        }, timeout=10)
        
        if resp.status_code == 200:
            # Login as expert
            expert_login = login_user(expert_email, "Test1234")
            if expert_login["success"]:
                expert_token = expert_login["token"]
                
                # Test GET /admin/submissions
                resp1 = requests.get(f"{BASE_URL}/admin/submissions", headers={
                    "Authorization": f"Bearer {expert_token}"
                }, timeout=10)
                
                # Test GET /admin/marketplace
                resp2 = requests.get(f"{BASE_URL}/admin/marketplace", headers={
                    "Authorization": f"Bearer {expert_token}"
                }, timeout=10)
                
                # Test POST /admin/marketplace
                resp3 = requests.post(f"{BASE_URL}/admin/marketplace", headers={
                    "Authorization": f"Bearer {expert_token}"
                }, json={
                    "name": "Course",
                    "mrp": 5000
                }, timeout=10)
                
                if resp1.status_code == 200 and resp2.status_code == 200 and resp3.status_code == 200:
                    log_test("E4. Expert can access and create marketplace items", True, 
                            "GET /admin/submissions: 200, GET /admin/marketplace: 200, POST /admin/marketplace: 200")
                else:
                    log_test("E4. Expert can access and create marketplace items", False, 
                            f"Submissions: {resp1.status_code}, Marketplace GET: {resp2.status_code}, Marketplace POST: {resp3.status_code}")
            else:
                log_test("E4. Expert can access and create marketplace items", False, 
                        "Failed to login as expert")
        else:
            log_test("E4. Expert can access and create marketplace items", False, 
                    "Failed to create expert user")
    except Exception as e:
        log_test("E4. Expert can access and create marketplace items", False, f"Exception: {str(e)}")
    print()

    # ========================================================================
    # F. FORM SUBMISSION EMAILS EXPERTS
    # ========================================================================
    print("=" * 80)
    print("F. FORM SUBMISSION EMAILS EXPERTS")
    print("=" * 80)
    print()

    # F1. Form submission should not crash (experts query added)
    print("F1. Form submission with experts query...")
    try:
        resp = requests.post(f"{BASE_URL}/forms/contact", json={
            "name": "Expert Email Test",
            "email": "expert_test@test.com",
            "message": "Testing expert email functionality"
        }, timeout=10)
        
        if resp.status_code == 200:
            log_test("F1. Form submission with experts query", True, 
                    "Form submission successful (experts query did not crash)")
        else:
            log_test("F1. Form submission with experts query", False, 
                    f"Expected 200, got {resp.status_code}")
    except Exception as e:
        log_test("F1. Form submission with experts query", False, f"Exception: {str(e)}")
    print()

    # ========================================================================
    # G. REGRESSION
    # ========================================================================
    print("=" * 80)
    print("G. REGRESSION")
    print("=" * 80)
    print()

    # G1. Students still get +50 XP daily login bonus once
    print("G1. Daily login bonus still works...")
    regression_student_email = f"regression_student_{int(time.time())}@test.com"
    regression_signup = signup_user("Regression Student", regression_student_email, "Test1234")
    
    if regression_signup["success"]:
        regression_token = regression_signup["token"]
        
        # Login again to get bonus
        regression_login = login_user(regression_student_email, "Test1234")
        if regression_login["success"]:
            login_bonus = regression_login.get("loginBonus", 0)
            
            if login_bonus == 50:
                log_test("G1. Daily login bonus still works", True, 
                        f"Student received {login_bonus} XP login bonus")
            else:
                log_test("G1. Daily login bonus still works", False, 
                        f"Expected 50 XP, got {login_bonus}")
        else:
            log_test("G1. Daily login bonus still works", False, "Failed to login")
    else:
        log_test("G1. Daily login bonus still works", False, "Failed to create student")
    print()

    # G2. Video upload still works
    print("G2. Video upload still works...")
    if regression_signup["success"]:
        video_bytes = create_test_video_bytes(100, f"regression_{int(time.time())}")
        upload_result = upload_video(regression_token, video_bytes, "Regression Test Video")
        
        if upload_result["success"]:
            log_test("G2. Video upload still works", True, 
                    "Video uploaded successfully")
        else:
            log_test("G2. Video upload still works", False, 
                    f"Upload failed: {upload_result.get('error')}")
    else:
        log_test("G2. Video upload still works", False, "No student token")
    print()

    # G3. Auth login still works for all roles
    print("G3. Auth login still works for all roles...")
    try:
        # Test super admin login
        admin_test = login_user(SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD)
        
        # Test student login
        student_test = login_user(regression_student_email, "Test1234")
        
        # Test teacher login (if we created one)
        teacher_test = login_user(teacher_email, "Test1234")
        
        if admin_test["success"] and student_test["success"] and teacher_test["success"]:
            log_test("G3. Auth login works for all roles", True, 
                    "Super admin, student, and teacher login successful")
        else:
            log_test("G3. Auth login works for all roles", False, 
                    f"Admin: {admin_test['success']}, Student: {student_test['success']}, Teacher: {teacher_test['success']}")
    except Exception as e:
        log_test("G3. Auth login works for all roles", False, f"Exception: {str(e)}")
    print()

    # ========================================================================
    # SUMMARY
    # ========================================================================
    print()
    print("=" * 80)
    print("TEST SUMMARY")
    print("=" * 80)
    print(f"Total Tests: {test_results['passed'] + test_results['failed']}")
    print(f"✅ Passed: {test_results['passed']}")
    print(f"❌ Failed: {test_results['failed']}")
    print(f"Success Rate: {(test_results['passed'] / (test_results['passed'] + test_results['failed']) * 100):.1f}%")
    print()

    if test_results['failed'] > 0:
        print("Failed Tests:")
        for test in test_results['tests']:
            if not test['passed']:
                print(f"  ❌ {test['name']}")
                if test['details']:
                    print(f"     {test['details']}")
        print()

if __name__ == "__main__":
    main()
