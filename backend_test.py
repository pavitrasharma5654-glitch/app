#!/usr/bin/env python3
"""
Comprehensive backend API test for MØMÉ platform
Tests all endpoints as specified in the review request
"""

import requests
import json
import random
import string
from datetime import datetime

# Load base URL from .env
BASE_URL = "https://next-education-hub.preview.emergentagent.com/api"

def random_email():
    """Generate random email for testing"""
    rand = ''.join(random.choices(string.ascii_lowercase + string.digits, k=8))
    return f"test_{rand}@example.com"

def print_test(name, passed, details=""):
    """Print test result"""
    status = "✅ PASS" if passed else "❌ FAIL"
    print(f"\n{status}: {name}")
    if details:
        print(f"  Details: {details}")

def test_ai_chat():
    """Test AI Chat endpoint"""
    print("\n" + "="*60)
    print("TEST 1: AI CHAT - POST /api/ai/chat")
    print("="*60)
    
    try:
        url = f"{BASE_URL}/ai/chat"
        payload = {
            "messages": [
                {"role": "user", "content": "What is FSME and its pricing?"}
            ]
        }
        
        response = requests.post(url, json=payload, timeout=30)
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            reply = data.get('reply', '')
            print(f"Reply preview: {reply[:200]}...")
            
            # Check if reply mentions key terms
            reply_lower = reply.lower()
            has_fsme = 'fsme' in reply_lower or 'future skills' in reply_lower
            has_pricing = '1000' in reply or '₹' in reply or 'pricing' in reply_lower
            has_pillars = 'pillar' in reply_lower or 'leadership' in reply_lower or 'entrepreneurship' in reply_lower
            
            if has_fsme and has_pricing:
                print_test("AI Chat returns relevant FSME info with pricing", True, f"FSME: {has_fsme}, Pricing: {has_pricing}, Pillars: {has_pillars}")
                return True
            else:
                print_test("AI Chat response missing key info", False, f"FSME: {has_fsme}, Pricing: {has_pricing}")
                return False
        else:
            print_test("AI Chat endpoint", False, f"Expected 200, got {response.status_code}: {response.text}")
            return False
            
    except Exception as e:
        print_test("AI Chat endpoint", False, f"Exception: {str(e)}")
        return False

def test_auth_signup():
    """Test Auth Signup endpoint with multiple scenarios"""
    print("\n" + "="*60)
    print("TEST 2: AUTH SIGNUP - POST /api/auth/signup")
    print("="*60)
    
    results = []
    
    # Test A: Regular user signup
    try:
        url = f"{BASE_URL}/auth/signup"
        email = random_email()
        payload = {
            "name": "Test Student",
            "email": email,
            "password": "test123"
        }
        
        response = requests.post(url, json=payload, timeout=10)
        print(f"\nTest A - Regular user: Status {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            if 'token' in data and 'user' in data and data['user'].get('role') == 'student':
                print_test("Signup regular user (student role)", True, f"Email: {email}, Role: {data['user']['role']}")
                results.append(True)
                # Save for later tests
                global test_student_id, test_student_token
                test_student_id = data['user']['id']
                test_student_token = data['token']
            else:
                print_test("Signup regular user", False, f"Missing token/user or wrong role: {data}")
                results.append(False)
        else:
            print_test("Signup regular user", False, f"Expected 200, got {response.status_code}: {response.text}")
            results.append(False)
    except Exception as e:
        print_test("Signup regular user", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test B: Super admin email (may already exist)
    try:
        url = f"{BASE_URL}/auth/signup"
        payload = {
            "name": "Pavitra Sharma",
            "email": "pavitrasharma5654@gmail.com",
            "password": "Pavi@2009"
        }
        
        response = requests.post(url, json=payload, timeout=10)
        print(f"\nTest B - Super admin email: Status {response.status_code}")
        
        if response.status_code == 400:
            data = response.json()
            if 'already exists' in data.get('error', '').lower():
                print_test("Signup super admin (already exists)", True, "Correctly returns 400 for existing email")
                results.append(True)
            else:
                print_test("Signup super admin", False, f"Wrong error message: {data}")
                results.append(False)
        elif response.status_code == 200:
            # If it doesn't exist yet, that's also OK
            data = response.json()
            if data['user'].get('role') == 'super_admin':
                print_test("Signup super admin (new)", True, "Created with super_admin role")
                results.append(True)
            else:
                print_test("Signup super admin", False, f"Wrong role: {data['user'].get('role')}")
                results.append(False)
        else:
            print_test("Signup super admin", False, f"Unexpected status {response.status_code}: {response.text}")
            results.append(False)
    except Exception as e:
        print_test("Signup super admin", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test C: Duplicate email
    try:
        url = f"{BASE_URL}/auth/signup"
        email = random_email()
        payload = {
            "name": "First User",
            "email": email,
            "password": "test123"
        }
        
        # First signup
        response1 = requests.post(url, json=payload, timeout=10)
        # Second signup with same email
        response2 = requests.post(url, json=payload, timeout=10)
        
        print(f"\nTest C - Duplicate email: First {response1.status_code}, Second {response2.status_code}")
        
        if response1.status_code == 200 and response2.status_code == 400:
            data2 = response2.json()
            if 'already exists' in data2.get('error', '').lower():
                print_test("Signup duplicate email", True, "Second signup correctly rejected")
                results.append(True)
            else:
                print_test("Signup duplicate email", False, f"Wrong error: {data2}")
                results.append(False)
        else:
            print_test("Signup duplicate email", False, f"Expected 200 then 400, got {response1.status_code} then {response2.status_code}")
            results.append(False)
    except Exception as e:
        print_test("Signup duplicate email", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test D: Missing fields
    try:
        url = f"{BASE_URL}/auth/signup"
        payload = {"email": "x@x.com"}
        
        response = requests.post(url, json=payload, timeout=10)
        print(f"\nTest D - Missing fields: Status {response.status_code}")
        
        if response.status_code == 400:
            print_test("Signup missing fields", True, "Correctly rejects missing name/password")
            results.append(True)
        else:
            print_test("Signup missing fields", False, f"Expected 400, got {response.status_code}")
            results.append(False)
    except Exception as e:
        print_test("Signup missing fields", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test E: Short password
    try:
        url = f"{BASE_URL}/auth/signup"
        payload = {
            "name": "Test",
            "email": random_email(),
            "password": "abc"
        }
        
        response = requests.post(url, json=payload, timeout=10)
        print(f"\nTest E - Short password: Status {response.status_code}")
        
        if response.status_code == 400:
            data = response.json()
            if 'password' in data.get('error', '').lower():
                print_test("Signup short password", True, "Correctly rejects password < 6 chars")
                results.append(True)
            else:
                print_test("Signup short password", False, f"Wrong error: {data}")
                results.append(False)
        else:
            print_test("Signup short password", False, f"Expected 400, got {response.status_code}")
            results.append(False)
    except Exception as e:
        print_test("Signup short password", False, f"Exception: {str(e)}")
        results.append(False)
    
    return all(results)

def test_auth_login():
    """Test Auth Login endpoint"""
    print("\n" + "="*60)
    print("TEST 3: AUTH LOGIN - POST /api/auth/login")
    print("="*60)
    
    results = []
    
    # Test A: Super admin login
    try:
        url = f"{BASE_URL}/auth/login"
        payload = {
            "email": "pavitrasharma5654@gmail.com",
            "password": "Pavi@2009"
        }
        
        response = requests.post(url, json=payload, timeout=10)
        print(f"\nTest A - Super admin login: Status {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            if 'token' in data and data.get('user', {}).get('role') == 'super_admin':
                print_test("Login super admin", True, f"Token received, role: {data['user']['role']}")
                results.append(True)
                # Save token for admin tests
                global super_admin_token
                super_admin_token = data['token']
            else:
                print_test("Login super admin", False, f"Missing token or wrong role: {data}")
                results.append(False)
        else:
            print_test("Login super admin", False, f"Expected 200, got {response.status_code}: {response.text}")
            results.append(False)
    except Exception as e:
        print_test("Login super admin", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test B: Wrong password
    try:
        url = f"{BASE_URL}/auth/login"
        payload = {
            "email": "pavitrasharma5654@gmail.com",
            "password": "wrong"
        }
        
        response = requests.post(url, json=payload, timeout=10)
        print(f"\nTest B - Wrong password: Status {response.status_code}")
        
        if response.status_code == 401:
            print_test("Login wrong password", True, "Correctly rejects with 401")
            results.append(True)
        else:
            print_test("Login wrong password", False, f"Expected 401, got {response.status_code}")
            results.append(False)
    except Exception as e:
        print_test("Login wrong password", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test C: Unknown email
    try:
        url = f"{BASE_URL}/auth/login"
        payload = {
            "email": "noone@example.com",
            "password": "anything"
        }
        
        response = requests.post(url, json=payload, timeout=10)
        print(f"\nTest C - Unknown email: Status {response.status_code}")
        
        if response.status_code == 401:
            print_test("Login unknown email", True, "Correctly rejects with 401")
            results.append(True)
        else:
            print_test("Login unknown email", False, f"Expected 401, got {response.status_code}")
            results.append(False)
    except Exception as e:
        print_test("Login unknown email", False, f"Exception: {str(e)}")
        results.append(False)
    
    return all(results)

def test_auth_me():
    """Test Auth Me endpoint"""
    print("\n" + "="*60)
    print("TEST 4: AUTH ME - GET /api/auth/me")
    print("="*60)
    
    results = []
    
    # Test with super admin token
    try:
        url = f"{BASE_URL}/auth/me"
        headers = {"Authorization": f"Bearer {super_admin_token}"}
        
        response = requests.get(url, headers=headers, timeout=10)
        print(f"\nWith super admin token: Status {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            if 'user' in data and 'id' in data['user'] and 'email' in data['user']:
                print_test("Auth me with token", True, f"User: {data['user'].get('email')}, Role: {data['user'].get('role')}")
                results.append(True)
            else:
                print_test("Auth me with token", False, f"Missing user data: {data}")
                results.append(False)
        else:
            print_test("Auth me with token", False, f"Expected 200, got {response.status_code}")
            results.append(False)
    except Exception as e:
        print_test("Auth me with token", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test without token
    try:
        url = f"{BASE_URL}/auth/me"
        
        response = requests.get(url, timeout=10)
        print(f"\nWithout token: Status {response.status_code}")
        
        if response.status_code == 401:
            print_test("Auth me without token", True, "Correctly rejects with 401")
            results.append(True)
        else:
            print_test("Auth me without token", False, f"Expected 401, got {response.status_code}")
            results.append(False)
    except Exception as e:
        print_test("Auth me without token", False, f"Exception: {str(e)}")
        results.append(False)
    
    return all(results)

def test_form_submissions():
    """Test Form Submission endpoints"""
    print("\n" + "="*60)
    print("TEST 5: FORM SUBMISSIONS")
    print("="*60)
    
    results = []
    
    # Test Contact Form
    try:
        url = f"{BASE_URL}/forms/contact"
        payload = {
            "name": "Auto Test",
            "email": "autotest@example.com",
            "phone": "+91 999",
            "subject": "Auto",
            "message": "Automated backend test"
        }
        
        import time
        start = time.time()
        response = requests.post(url, json=payload, timeout=10)
        elapsed = time.time() - start
        
        print(f"\nContact form: Status {response.status_code}, Time: {elapsed:.2f}s")
        
        if response.status_code == 200:
            data = response.json()
            if data.get('success') and 'id' in data and elapsed < 2:
                print_test("Contact form submission", True, f"ID: {data['id']}, Time: {elapsed:.2f}s (fire-and-forget)")
                results.append(True)
            elif elapsed >= 2:
                print_test("Contact form submission", False, f"Too slow: {elapsed:.2f}s (should be < 2s)")
                results.append(False)
            else:
                print_test("Contact form submission", False, f"Missing success/id: {data}")
                results.append(False)
        else:
            print_test("Contact form submission", False, f"Expected 200, got {response.status_code}")
            results.append(False)
    except Exception as e:
        print_test("Contact form submission", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test Partnership Form
    try:
        url = f"{BASE_URL}/forms/partnership"
        payload = {
            "school": "Test School",
            "name": "Principal",
            "role": "Head",
            "email": "school@test.com",
            "phone": "123",
            "students": "500",
            "message": "Interested"
        }
        
        start = time.time()
        response = requests.post(url, json=payload, timeout=10)
        elapsed = time.time() - start
        
        print(f"\nPartnership form: Status {response.status_code}, Time: {elapsed:.2f}s")
        
        if response.status_code == 200:
            data = response.json()
            if data.get('success') and 'id' in data and elapsed < 2:
                print_test("Partnership form submission", True, f"ID: {data['id']}, Time: {elapsed:.2f}s")
                results.append(True)
            elif elapsed >= 2:
                print_test("Partnership form submission", False, f"Too slow: {elapsed:.2f}s")
                results.append(False)
            else:
                print_test("Partnership form submission", False, f"Missing success/id: {data}")
                results.append(False)
        else:
            print_test("Partnership form submission", False, f"Expected 200, got {response.status_code}")
            results.append(False)
    except Exception as e:
        print_test("Partnership form submission", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test Career Form
    try:
        url = f"{BASE_URL}/forms/career"
        payload = {
            "name": "Applicant",
            "email": "app@test.com",
            "phone": "999",
            "role": "Educator",
            "experience": "5",
            "portfolio": "linkedin/x",
            "message": "Passionate"
        }
        
        start = time.time()
        response = requests.post(url, json=payload, timeout=10)
        elapsed = time.time() - start
        
        print(f"\nCareer form: Status {response.status_code}, Time: {elapsed:.2f}s")
        
        if response.status_code == 200:
            data = response.json()
            if data.get('success') and 'id' in data and elapsed < 2:
                print_test("Career form submission", True, f"ID: {data['id']}, Time: {elapsed:.2f}s")
                results.append(True)
            elif elapsed >= 2:
                print_test("Career form submission", False, f"Too slow: {elapsed:.2f}s")
                results.append(False)
            else:
                print_test("Career form submission", False, f"Missing success/id: {data}")
                results.append(False)
        else:
            print_test("Career form submission", False, f"Expected 200, got {response.status_code}")
            results.append(False)
    except Exception as e:
        print_test("Career form submission", False, f"Exception: {str(e)}")
        results.append(False)
    
    return all(results)

def test_admin_endpoints():
    """Test Admin endpoints"""
    print("\n" + "="*60)
    print("TEST 6: ADMIN ENDPOINTS")
    print("="*60)
    
    results = []
    
    # Test GET /api/admin/stats
    try:
        url = f"{BASE_URL}/admin/stats"
        headers = {"Authorization": f"Bearer {super_admin_token}"}
        
        response = requests.get(url, headers=headers, timeout=10)
        print(f"\nGET /admin/stats: Status {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            if 'users' in data and 'submissions' in data and 'conversations' in data:
                print_test("Admin stats", True, f"Users: {data['users']}, Submissions: {data['submissions']}, Conversations: {data['conversations']}")
                results.append(True)
            else:
                print_test("Admin stats", False, f"Missing fields: {data}")
                results.append(False)
        else:
            print_test("Admin stats", False, f"Expected 200, got {response.status_code}")
            results.append(False)
    except Exception as e:
        print_test("Admin stats", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test GET /api/admin/submissions
    try:
        url = f"{BASE_URL}/admin/submissions"
        headers = {"Authorization": f"Bearer {super_admin_token}"}
        
        response = requests.get(url, headers=headers, timeout=10)
        print(f"\nGET /admin/submissions: Status {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            if 'items' in data and isinstance(data['items'], list):
                print_test("Admin submissions", True, f"Found {len(data['items'])} submissions")
                results.append(True)
            else:
                print_test("Admin submissions", False, f"Missing items array: {data}")
                results.append(False)
        else:
            print_test("Admin submissions", False, f"Expected 200, got {response.status_code}")
            results.append(False)
    except Exception as e:
        print_test("Admin submissions", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test GET /api/admin/users
    try:
        url = f"{BASE_URL}/admin/users"
        headers = {"Authorization": f"Bearer {super_admin_token}"}
        
        response = requests.get(url, headers=headers, timeout=10)
        print(f"\nGET /admin/users: Status {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            if 'items' in data and isinstance(data['items'], list):
                print_test("Admin users", True, f"Found {len(data['items'])} users")
                results.append(True)
            else:
                print_test("Admin users", False, f"Missing items array: {data}")
                results.append(False)
        else:
            print_test("Admin users", False, f"Expected 200, got {response.status_code}")
            results.append(False)
    except Exception as e:
        print_test("Admin users", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test GET /api/admin/conversations
    try:
        url = f"{BASE_URL}/admin/conversations"
        headers = {"Authorization": f"Bearer {super_admin_token}"}
        
        response = requests.get(url, headers=headers, timeout=10)
        print(f"\nGET /admin/conversations: Status {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            if 'items' in data and isinstance(data['items'], list):
                print_test("Admin conversations", True, f"Found {len(data['items'])} conversations")
                results.append(True)
            else:
                print_test("Admin conversations", False, f"Missing items array: {data}")
                results.append(False)
        else:
            print_test("Admin conversations", False, f"Expected 200, got {response.status_code}")
            results.append(False)
    except Exception as e:
        print_test("Admin conversations", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test POST /api/admin/users/role (valid role)
    try:
        url = f"{BASE_URL}/admin/users/role"
        headers = {"Authorization": f"Bearer {super_admin_token}"}
        payload = {
            "userId": test_student_id,
            "role": "teacher"
        }
        
        response = requests.post(url, json=payload, headers=headers, timeout=10)
        print(f"\nPOST /admin/users/role (teacher): Status {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            if data.get('success'):
                print_test("Admin role update (valid)", True, f"Changed user {test_student_id} to teacher")
                results.append(True)
            else:
                print_test("Admin role update (valid)", False, f"Missing success: {data}")
                results.append(False)
        else:
            print_test("Admin role update (valid)", False, f"Expected 200, got {response.status_code}")
            results.append(False)
    except Exception as e:
        print_test("Admin role update (valid)", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test POST /api/admin/users/role (invalid role)
    try:
        url = f"{BASE_URL}/admin/users/role"
        headers = {"Authorization": f"Bearer {super_admin_token}"}
        payload = {
            "userId": test_student_id,
            "role": "invalid"
        }
        
        response = requests.post(url, json=payload, headers=headers, timeout=10)
        print(f"\nPOST /admin/users/role (invalid): Status {response.status_code}")
        
        if response.status_code == 400:
            print_test("Admin role update (invalid role)", True, "Correctly rejects invalid role")
            results.append(True)
        else:
            print_test("Admin role update (invalid role)", False, f"Expected 400, got {response.status_code}")
            results.append(False)
    except Exception as e:
        print_test("Admin role update (invalid role)", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test admin endpoint without token
    try:
        url = f"{BASE_URL}/admin/stats"
        
        response = requests.get(url, timeout=10)
        print(f"\nGET /admin/stats (no token): Status {response.status_code}")
        
        if response.status_code == 401:
            print_test("Admin endpoint without token", True, "Correctly rejects with 401")
            results.append(True)
        else:
            print_test("Admin endpoint without token", False, f"Expected 401, got {response.status_code}")
            results.append(False)
    except Exception as e:
        print_test("Admin endpoint without token", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test admin endpoint with student token
    try:
        url = f"{BASE_URL}/admin/stats"
        headers = {"Authorization": f"Bearer {test_student_token}"}
        
        response = requests.get(url, headers=headers, timeout=10)
        print(f"\nGET /admin/stats (student token): Status {response.status_code}")
        
        if response.status_code == 403:
            print_test("Admin endpoint with student token", True, "Correctly rejects with 403")
            results.append(True)
        else:
            print_test("Admin endpoint with student token", False, f"Expected 403, got {response.status_code}")
            results.append(False)
    except Exception as e:
        print_test("Admin endpoint with student token", False, f"Exception: {str(e)}")
        results.append(False)
    
    return all(results)

def main():
    """Run all tests"""
    print("\n" + "="*60)
    print("MØMÉ BACKEND API TEST SUITE")
    print("="*60)
    print(f"Base URL: {BASE_URL}")
    print(f"Started: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    # Initialize global variables
    global super_admin_token, test_student_id, test_student_token
    super_admin_token = None
    test_student_id = None
    test_student_token = None
    
    results = {}
    
    # Run tests in order
    results['AI Chat'] = test_ai_chat()
    results['Auth Signup'] = test_auth_signup()
    results['Auth Login'] = test_auth_login()
    results['Auth Me'] = test_auth_me()
    results['Form Submissions'] = test_form_submissions()
    results['Admin Endpoints'] = test_admin_endpoints()
    
    # Summary
    print("\n" + "="*60)
    print("TEST SUMMARY")
    print("="*60)
    
    for test_name, passed in results.items():
        status = "✅ PASS" if passed else "❌ FAIL"
        print(f"{status}: {test_name}")
    
    total = len(results)
    passed = sum(1 for v in results.values() if v)
    
    print(f"\nTotal: {passed}/{total} test groups passed")
    print(f"Completed: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    return all(results.values())

if __name__ == "__main__":
    success = main()
    exit(0 if success else 1)
