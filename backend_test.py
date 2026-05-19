#!/usr/bin/env python3
"""
Phase 3 Backend Testing for MØMÉ Platform
Tests new DELETE endpoints and password reset flow
"""

import requests
import json
import time
from datetime import datetime

# Base URL from .env
BASE_URL = "https://next-education-hub.preview.emergentagent.com/api"

# Super admin credentials
SUPER_ADMIN_EMAIL = "pavitrasharma5654@gmail.com"
SUPER_ADMIN_PASSWORD = "Pavi@2009"

# Test results
results = []

def log_test(name, passed, details=""):
    """Log test result"""
    status = "✅ PASS" if passed else "❌ FAIL"
    results.append({"name": name, "passed": passed, "details": details})
    print(f"{status}: {name}")
    if details:
        print(f"   Details: {details}")

def test_phase3_endpoints():
    """Test all Phase 3 endpoints"""
    
    print("\n" + "="*80)
    print("PHASE 3 BACKEND TESTING - MØMÉ PLATFORM")
    print("="*80 + "\n")
    
    # ========== STEP 1: Super Admin Login ==========
    print("\n[1] Super Admin Login")
    print("-" * 40)
    
    try:
        response = requests.post(
            f"{BASE_URL}/auth/login",
            json={"email": SUPER_ADMIN_EMAIL, "password": SUPER_ADMIN_PASSWORD},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            admin_token = data.get("token")
            admin_user = data.get("user", {})
            log_test("Super admin login", True, f"Role: {admin_user.get('role')}, Token obtained")
            admin_headers = {"Authorization": f"Bearer {admin_token}"}
            admin_user_id = admin_user.get("id")
        else:
            log_test("Super admin login", False, f"Status {response.status_code}: {response.text}")
            print("\n❌ Cannot proceed without admin token. Exiting.")
            return
    except Exception as e:
        log_test("Super admin login", False, f"Exception: {str(e)}")
        print("\n❌ Cannot proceed without admin token. Exiting.")
        return
    
    # ========== STEP 2: Create a Student User for Testing ==========
    print("\n[2] Create Test Student User")
    print("-" * 40)
    
    student_email = f"teststudent_{int(time.time())}@example.com"
    student_password = "student123"
    student_token = None
    student_user_id = None
    
    try:
        response = requests.post(
            f"{BASE_URL}/auth/signup",
            json={"name": "Test Student", "email": student_email, "password": student_password},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            student_token = data.get("token")
            student_user = data.get("user", {})
            student_user_id = student_user.get("id")
            log_test("Create test student", True, f"Email: {student_email}, ID: {student_user_id}")
            student_headers = {"Authorization": f"Bearer {student_token}"}
        else:
            log_test("Create test student", False, f"Status {response.status_code}: {response.text}")
            student_headers = {}
    except Exception as e:
        log_test("Create test student", False, f"Exception: {str(e)}")
        student_headers = {}
    
    # ========== STEP 3: Test DELETE Submission Endpoint ==========
    print("\n[3] Test DELETE /api/admin/submissions/{id}")
    print("-" * 40)
    
    # 3.1: Create a submission first
    submission_id = None
    try:
        response = requests.post(
            f"{BASE_URL}/forms/contact",
            json={"name": "Test User", "email": "test@example.com", "message": "Test message for deletion"},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            submission_id = data.get("id")
            log_test("Create test submission", True, f"Submission ID: {submission_id}")
        else:
            log_test("Create test submission", False, f"Status {response.status_code}: {response.text}")
    except Exception as e:
        log_test("Create test submission", False, f"Exception: {str(e)}")
    
    # 3.2: Delete the submission with admin token
    if submission_id:
        try:
            response = requests.delete(
                f"{BASE_URL}/admin/submissions/{submission_id}",
                headers=admin_headers,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and data.get("deleted") == 1:
                    log_test("DELETE submission (first time)", True, f"Deleted count: {data.get('deleted')}")
                else:
                    log_test("DELETE submission (first time)", False, f"Unexpected response: {data}")
            else:
                log_test("DELETE submission (first time)", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            log_test("DELETE submission (first time)", False, f"Exception: {str(e)}")
        
        # 3.3: Delete same submission again (should return deleted: 0)
        try:
            response = requests.delete(
                f"{BASE_URL}/admin/submissions/{submission_id}",
                headers=admin_headers,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and data.get("deleted") == 0:
                    log_test("DELETE submission (second time)", True, f"Deleted count: {data.get('deleted')} (expected 0)")
                else:
                    log_test("DELETE submission (second time)", False, f"Unexpected response: {data}")
            else:
                log_test("DELETE submission (second time)", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            log_test("DELETE submission (second time)", False, f"Exception: {str(e)}")
    
    # 3.4: Delete without auth (should return 401)
    try:
        response = requests.delete(
            f"{BASE_URL}/admin/submissions/dummy_id",
            timeout=10
        )
        
        if response.status_code == 401:
            log_test("DELETE submission without auth", True, "Correctly returned 401")
        else:
            log_test("DELETE submission without auth", False, f"Expected 401, got {response.status_code}")
    except Exception as e:
        log_test("DELETE submission without auth", False, f"Exception: {str(e)}")
    
    # 3.5: Delete with student token (should return 403)
    if student_token:
        try:
            response = requests.delete(
                f"{BASE_URL}/admin/submissions/dummy_id",
                headers=student_headers,
                timeout=10
            )
            
            if response.status_code == 403:
                log_test("DELETE submission with student token", True, "Correctly returned 403")
            else:
                log_test("DELETE submission with student token", False, f"Expected 403, got {response.status_code}")
        except Exception as e:
            log_test("DELETE submission with student token", False, f"Exception: {str(e)}")
    
    # ========== STEP 4: Test DELETE Single AI Conversation ==========
    print("\n[4] Test DELETE /api/admin/conversations/{id}")
    print("-" * 40)
    
    # 4.1: Create an AI conversation
    conversation_id = None
    try:
        response = requests.post(
            f"{BASE_URL}/ai/chat",
            json={"messages": [{"role": "user", "content": "test conversation for deletion"}]},
            timeout=15
        )
        
        if response.status_code == 200:
            log_test("Create test AI conversation", True, "AI conversation created")
            
            # Get the latest conversation ID
            time.sleep(1)  # Brief pause to ensure DB write
            response = requests.get(
                f"{BASE_URL}/admin/conversations",
                headers=admin_headers,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                items = data.get("items", [])
                if items:
                    conversation_id = items[0].get("id")
                    log_test("Get conversation ID", True, f"Conversation ID: {conversation_id}")
                else:
                    log_test("Get conversation ID", False, "No conversations found")
            else:
                log_test("Get conversation ID", False, f"Status {response.status_code}")
        else:
            log_test("Create test AI conversation", False, f"Status {response.status_code}: {response.text}")
    except Exception as e:
        log_test("Create test AI conversation", False, f"Exception: {str(e)}")
    
    # 4.2: Delete the conversation
    if conversation_id:
        try:
            response = requests.delete(
                f"{BASE_URL}/admin/conversations/{conversation_id}",
                headers=admin_headers,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and data.get("deleted") == 1:
                    log_test("DELETE single conversation", True, f"Deleted count: {data.get('deleted')}")
                else:
                    log_test("DELETE single conversation", False, f"Unexpected response: {data}")
            else:
                log_test("DELETE single conversation", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            log_test("DELETE single conversation", False, f"Exception: {str(e)}")
    
    # ========== STEP 5: Test DELETE All AI Conversations ==========
    print("\n[5] Test DELETE /api/admin/conversations (all)")
    print("-" * 40)
    
    # 5.1: Create 2 conversations
    created_count = 0
    for i in range(2):
        try:
            response = requests.post(
                f"{BASE_URL}/ai/chat",
                json={"messages": [{"role": "user", "content": f"test conversation {i+1} for bulk deletion"}]},
                timeout=15
            )
            
            if response.status_code == 200:
                created_count += 1
        except Exception as e:
            print(f"   Error creating conversation {i+1}: {str(e)}")
    
    log_test("Create 2 test conversations", created_count >= 2, f"Created {created_count} conversations")
    
    # 5.2: Delete all conversations
    try:
        time.sleep(1)  # Brief pause
        response = requests.delete(
            f"{BASE_URL}/admin/conversations",
            headers=admin_headers,
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            deleted_count = data.get("deleted", 0)
            if data.get("success") and deleted_count >= 2:
                log_test("DELETE all conversations", True, f"Deleted count: {deleted_count}")
            else:
                log_test("DELETE all conversations", False, f"Expected deleted >= 2, got {deleted_count}")
        else:
            log_test("DELETE all conversations", False, f"Status {response.status_code}: {response.text}")
    except Exception as e:
        log_test("DELETE all conversations", False, f"Exception: {str(e)}")
    
    # 5.3: Verify conversations list is empty
    try:
        response = requests.get(
            f"{BASE_URL}/admin/conversations",
            headers=admin_headers,
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            items = data.get("items", [])
            if len(items) == 0:
                log_test("Verify conversations empty", True, "Conversations list is empty")
            else:
                log_test("Verify conversations empty", False, f"Found {len(items)} conversations, expected 0")
        else:
            log_test("Verify conversations empty", False, f"Status {response.status_code}")
    except Exception as e:
        log_test("Verify conversations empty", False, f"Exception: {str(e)}")
    
    # ========== STEP 6: Test DELETE User ==========
    print("\n[6] Test DELETE /api/admin/users/{id}")
    print("-" * 40)
    
    # 6.1: Create a new test user for deletion
    delete_test_email = f"deletetest_{int(time.time())}@example.com"
    delete_test_user_id = None
    
    try:
        response = requests.post(
            f"{BASE_URL}/auth/signup",
            json={"name": "Delete Test User", "email": delete_test_email, "password": "delete123"},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            delete_test_user_id = data.get("user", {}).get("id")
            log_test("Create user for deletion test", True, f"User ID: {delete_test_user_id}")
        else:
            log_test("Create user for deletion test", False, f"Status {response.status_code}")
    except Exception as e:
        log_test("Create user for deletion test", False, f"Exception: {str(e)}")
    
    # 6.2: Delete the test user
    if delete_test_user_id:
        try:
            response = requests.delete(
                f"{BASE_URL}/admin/users/{delete_test_user_id}",
                headers=admin_headers,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and data.get("deleted") == 1:
                    log_test("DELETE user", True, f"Deleted count: {data.get('deleted')}")
                else:
                    log_test("DELETE user", False, f"Unexpected response: {data}")
            else:
                log_test("DELETE user", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            log_test("DELETE user", False, f"Exception: {str(e)}")
    
    # 6.3: Try to delete admin's own account (should return 400)
    try:
        response = requests.delete(
            f"{BASE_URL}/admin/users/{admin_user_id}",
            headers=admin_headers,
            timeout=10
        )
        
        if response.status_code == 400:
            data = response.json()
            if "cannot delete your own account" in data.get("error", "").lower():
                log_test("DELETE own account (should fail)", True, "Correctly prevented self-deletion")
            else:
                log_test("DELETE own account (should fail)", False, f"Wrong error message: {data.get('error')}")
        else:
            log_test("DELETE own account (should fail)", False, f"Expected 400, got {response.status_code}")
    except Exception as e:
        log_test("DELETE own account (should fail)", False, f"Exception: {str(e)}")
    
    # 6.4: Try to delete super admin account (should return 400)
    # First get the super admin user ID
    super_admin_user_id = None
    try:
        response = requests.get(
            f"{BASE_URL}/admin/users",
            headers=admin_headers,
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            users = data.get("items", [])
            for user in users:
                if user.get("email") == SUPER_ADMIN_EMAIL.lower():
                    super_admin_user_id = user.get("id")
                    break
            
            if super_admin_user_id:
                response = requests.delete(
                    f"{BASE_URL}/admin/users/{super_admin_user_id}",
                    headers=admin_headers,
                    timeout=10
                )
                
                if response.status_code == 400:
                    data = response.json()
                    if "cannot delete the founder super admin account" in data.get("error", "").lower():
                        log_test("DELETE founder super admin (should fail)", True, "Correctly prevented founder deletion")
                    else:
                        log_test("DELETE founder super admin (should fail)", False, f"Wrong error: {data.get('error')}")
                else:
                    log_test("DELETE founder super admin (should fail)", False, f"Expected 400, got {response.status_code}")
            else:
                log_test("DELETE founder super admin (should fail)", False, "Could not find super admin user ID")
        else:
            log_test("DELETE founder super admin (should fail)", False, f"Could not get users list: {response.status_code}")
    except Exception as e:
        log_test("DELETE founder super admin (should fail)", False, f"Exception: {str(e)}")
    
    # ========== STEP 7: Test Forgot Password Flow ==========
    print("\n[7] Test POST /api/auth/forgot-password")
    print("-" * 40)
    
    # 7.1: Valid email (super admin)
    try:
        response = requests.post(
            f"{BASE_URL}/auth/forgot-password",
            json={"email": SUPER_ADMIN_EMAIL},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            if data.get("success"):
                log_test("Forgot password (valid email)", True, f"Message: {data.get('message')}")
            else:
                log_test("Forgot password (valid email)", False, f"Unexpected response: {data}")
        else:
            log_test("Forgot password (valid email)", False, f"Status {response.status_code}: {response.text}")
    except Exception as e:
        log_test("Forgot password (valid email)", False, f"Exception: {str(e)}")
    
    # 7.2: Non-existent email (should still return 200 to prevent enumeration)
    try:
        response = requests.post(
            f"{BASE_URL}/auth/forgot-password",
            json={"email": "nonexistent@example.com"},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            if data.get("success"):
                log_test("Forgot password (non-existent email)", True, "Returns success (prevents enumeration)")
            else:
                log_test("Forgot password (non-existent email)", False, f"Unexpected response: {data}")
        else:
            log_test("Forgot password (non-existent email)", False, f"Expected 200, got {response.status_code}")
    except Exception as e:
        log_test("Forgot password (non-existent email)", False, f"Exception: {str(e)}")
    
    # 7.3: Missing email (should return 400)
    try:
        response = requests.post(
            f"{BASE_URL}/auth/forgot-password",
            json={},
            timeout=10
        )
        
        if response.status_code == 400:
            log_test("Forgot password (missing email)", True, "Correctly returned 400")
        else:
            log_test("Forgot password (missing email)", False, f"Expected 400, got {response.status_code}")
    except Exception as e:
        log_test("Forgot password (missing email)", False, f"Exception: {str(e)}")
    
    # ========== STEP 8: Test Reset Password Flow ==========
    print("\n[8] Test POST /api/auth/reset-password")
    print("-" * 40)
    
    # 8.1: Invalid token (should return 400)
    try:
        response = requests.post(
            f"{BASE_URL}/auth/reset-password",
            json={"token": "invalid_token_12345", "password": "newpass123"},
            timeout=10
        )
        
        if response.status_code == 400:
            data = response.json()
            if "invalid" in data.get("error", "").lower() or "expired" in data.get("error", "").lower():
                log_test("Reset password (invalid token)", True, f"Error: {data.get('error')}")
            else:
                log_test("Reset password (invalid token)", False, f"Wrong error message: {data.get('error')}")
        else:
            log_test("Reset password (invalid token)", False, f"Expected 400, got {response.status_code}")
    except Exception as e:
        log_test("Reset password (invalid token)", False, f"Exception: {str(e)}")
    
    # 8.2: Short password (should return 400)
    try:
        response = requests.post(
            f"{BASE_URL}/auth/reset-password",
            json={"token": "some_token", "password": "abc"},
            timeout=10
        )
        
        if response.status_code == 400:
            data = response.json()
            if "6 characters" in data.get("error", "").lower() or "at least 6" in data.get("error", "").lower():
                log_test("Reset password (short password)", True, f"Error: {data.get('error')}")
            else:
                log_test("Reset password (short password)", False, f"Wrong error message: {data.get('error')}")
        else:
            log_test("Reset password (short password)", False, f"Expected 400, got {response.status_code}")
    except Exception as e:
        log_test("Reset password (short password)", False, f"Exception: {str(e)}")
    
    # 8.3: Missing fields (should return 400)
    try:
        response = requests.post(
            f"{BASE_URL}/auth/reset-password",
            json={},
            timeout=10
        )
        
        if response.status_code == 400:
            log_test("Reset password (missing fields)", True, "Correctly returned 400")
        else:
            log_test("Reset password (missing fields)", False, f"Expected 400, got {response.status_code}")
    except Exception as e:
        log_test("Reset password (missing fields)", False, f"Exception: {str(e)}")
    
    # ========== STEP 9: Regression Tests - Existing Endpoints ==========
    print("\n[9] Regression Tests - Existing Endpoints")
    print("-" * 40)
    
    # 9.1: AI Chat
    try:
        response = requests.post(
            f"{BASE_URL}/ai/chat",
            json={"messages": [{"role": "user", "content": "Tell me about FSME"}]},
            timeout=15
        )
        
        if response.status_code == 200:
            data = response.json()
            reply = data.get("reply", "")
            if reply and len(reply) > 10:
                log_test("Regression: AI chat", True, f"Reply length: {len(reply)} chars")
            else:
                log_test("Regression: AI chat", False, "Empty or too short reply")
        else:
            log_test("Regression: AI chat", False, f"Status {response.status_code}")
    except Exception as e:
        log_test("Regression: AI chat", False, f"Exception: {str(e)}")
    
    # 9.2: Signup + Login
    regression_email = f"regression_{int(time.time())}@example.com"
    try:
        # Signup
        response = requests.post(
            f"{BASE_URL}/auth/signup",
            json={"name": "Regression Test", "email": regression_email, "password": "regtest123"},
            timeout=10
        )
        
        if response.status_code == 200:
            log_test("Regression: Signup", True, f"Email: {regression_email}")
            
            # Login
            response = requests.post(
                f"{BASE_URL}/auth/login",
                json={"email": regression_email, "password": "regtest123"},
                timeout=10
            )
            
            if response.status_code == 200:
                log_test("Regression: Login", True, "Login successful")
            else:
                log_test("Regression: Login", False, f"Status {response.status_code}")
        else:
            log_test("Regression: Signup", False, f"Status {response.status_code}")
    except Exception as e:
        log_test("Regression: Signup/Login", False, f"Exception: {str(e)}")
    
    # 9.3: Form submissions
    form_types = ["contact", "partnership", "career"]
    for form_type in form_types:
        try:
            start_time = time.time()
            response = requests.post(
                f"{BASE_URL}/forms/{form_type}",
                json={"name": "Regression Test", "email": "regression@example.com", "message": f"Test {form_type} form"},
                timeout=10
            )
            elapsed = time.time() - start_time
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success"):
                    log_test(f"Regression: {form_type} form", True, f"Response time: {elapsed:.2f}s")
                else:
                    log_test(f"Regression: {form_type} form", False, f"Unexpected response: {data}")
            else:
                log_test(f"Regression: {form_type} form", False, f"Status {response.status_code}")
        except Exception as e:
            log_test(f"Regression: {form_type} form", False, f"Exception: {str(e)}")
    
    # 9.4: Admin endpoints
    admin_endpoints = [
        ("stats", "GET"),
        ("submissions", "GET"),
        ("users", "GET"),
        ("conversations", "GET")
    ]
    
    for endpoint, method in admin_endpoints:
        try:
            response = requests.get(
                f"{BASE_URL}/admin/{endpoint}",
                headers=admin_headers,
                timeout=10
            )
            
            if response.status_code == 200:
                log_test(f"Regression: GET /admin/{endpoint}", True, "Working")
            else:
                log_test(f"Regression: GET /admin/{endpoint}", False, f"Status {response.status_code}")
        except Exception as e:
            log_test(f"Regression: GET /admin/{endpoint}", False, f"Exception: {str(e)}")
    
    # ========== SUMMARY ==========
    print("\n" + "="*80)
    print("TEST SUMMARY")
    print("="*80 + "\n")
    
    passed = sum(1 for r in results if r["passed"])
    failed = sum(1 for r in results if not r["passed"])
    total = len(results)
    
    print(f"Total Tests: {total}")
    print(f"Passed: {passed} ✅")
    print(f"Failed: {failed} ❌")
    print(f"Success Rate: {(passed/total*100):.1f}%\n")
    
    if failed > 0:
        print("Failed Tests:")
        print("-" * 40)
        for r in results:
            if not r["passed"]:
                print(f"❌ {r['name']}")
                if r["details"]:
                    print(f"   {r['details']}")
        print()
    
    print("="*80)
    print(f"Testing completed at {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("="*80 + "\n")
    
    return passed, failed, total

if __name__ == "__main__":
    test_phase3_endpoints()
