#!/usr/bin/env python3
"""
Phase 5 Backend Testing for MØMÉ Platform
Tests XP system, Groups, Site Content, and Founder Photo
"""

import requests
import json
import time
import io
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

def create_minimal_mp4():
    """Create a minimal valid MP4 file for testing"""
    # Minimal MP4 file structure (ftyp + mdat boxes)
    ftyp = b'\x00\x00\x00\x20\x66\x74\x79\x70\x69\x73\x6f\x6d\x00\x00\x02\x00\x69\x73\x6f\x6d\x69\x73\x6f\x32\x6d\x70\x34\x31'
    mdat = b'\x00\x00\x00\x08\x6d\x64\x61\x74'
    return ftyp + mdat

def create_minimal_png():
    """Create a minimal valid PNG file for testing"""
    # Minimal 1x1 PNG
    return b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15\xc4\x89\x00\x00\x00\nIDATx\x9cc\x00\x01\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82'

def test_phase5_endpoints():
    """Test all Phase 5 endpoints"""
    
    print("\n" + "="*80)
    print("PHASE 5 BACKEND TESTING - MØMÉ PLATFORM")
    print("="*80 + "\n")
    
    # ========== STEP 1: Super Admin Login ==========
    print("\n[1] Super Admin Login")
    print("-" * 40)
    
    admin_token = None
    admin_headers = {}
    admin_user_id = None
    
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
            admin_user_id = admin_user.get("id")
            login_bonus = data.get("loginBonus", 0)
            log_test("Super admin login", True, f"Role: {admin_user.get('role')}, loginBonus: {login_bonus} (should be 0 for super_admin)")
            admin_headers = {"Authorization": f"Bearer {admin_token}"}
            
            # Verify super admin does NOT get login bonus
            if login_bonus != 0:
                log_test("Super admin NO login bonus", False, f"Super admin got loginBonus={login_bonus}, expected 0")
            else:
                log_test("Super admin NO login bonus", True, "Super admin correctly gets no login bonus")
        else:
            log_test("Super admin login", False, f"Status {response.status_code}: {response.text}")
            print("\n❌ Cannot proceed without admin token. Exiting.")
            return
    except Exception as e:
        log_test("Super admin login", False, f"Exception: {str(e)}")
        print("\n❌ Cannot proceed without admin token. Exiting.")
        return
    
    # ========== STEP 2: Test Daily Login XP Bonus ==========
    print("\n[2] Test Daily Login XP Bonus")
    print("-" * 40)
    
    # 2.1: Create a new student
    student1_email = f"student-test-xp1-{int(time.time())}@example.com"
    student1_password = "Test1234"
    student1_token = None
    student1_id = None
    
    try:
        response = requests.post(
            f"{BASE_URL}/auth/signup",
            json={"name": "XP Test Student 1", "email": student1_email, "password": student1_password},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            student1_token = data.get("token")
            student1_id = data.get("user", {}).get("id")
            log_test("Create student for XP test", True, f"Email: {student1_email}, ID: {student1_id}")
            student1_headers = {"Authorization": f"Bearer {student1_token}"}
        else:
            log_test("Create student for XP test", False, f"Status {response.status_code}: {response.text}")
            student1_headers = {}
    except Exception as e:
        log_test("Create student for XP test", False, f"Exception: {str(e)}")
        student1_headers = {}
    
    # 2.2: Login student (first time today) - should get 50 XP bonus
    if student1_id:
        try:
            response = requests.post(
                f"{BASE_URL}/auth/login",
                json={"email": student1_email, "password": student1_password},
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                login_bonus = data.get("loginBonus", 0)
                if login_bonus == 50:
                    log_test("First login bonus (50 XP)", True, f"loginBonus: {login_bonus}")
                else:
                    log_test("First login bonus (50 XP)", False, f"Expected 50, got {login_bonus}")
                
                # Update token
                student1_token = data.get("token")
                student1_headers = {"Authorization": f"Bearer {student1_token}"}
            else:
                log_test("First login bonus (50 XP)", False, f"Status {response.status_code}")
        except Exception as e:
            log_test("First login bonus (50 XP)", False, f"Exception: {str(e)}")
        
        # 2.3: Check XP via GET /api/me/xp
        try:
            response = requests.get(
                f"{BASE_URL}/me/xp",
                headers=student1_headers,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                xp = data.get("xp", 0)
                level = data.get("level", 0)
                events = data.get("events", [])
                
                # Check if XP >= 50 and level >= 1
                if xp >= 50 and level >= 1:
                    log_test("GET /me/xp shows XP >= 50", True, f"XP: {xp}, Level: {level}")
                else:
                    log_test("GET /me/xp shows XP >= 50", False, f"XP: {xp}, Level: {level}")
                
                # Check if events contain "Daily login bonus"
                login_event = next((e for e in events if "Daily login bonus" in e.get("reason", "")), None)
                if login_event and login_event.get("amount") == 50:
                    log_test("XP events contain login bonus", True, f"Event: {login_event.get('reason')}, Amount: {login_event.get('amount')}")
                else:
                    log_test("XP events contain login bonus", False, f"No login bonus event found in {len(events)} events")
            else:
                log_test("GET /me/xp", False, f"Status {response.status_code}")
        except Exception as e:
            log_test("GET /me/xp", False, f"Exception: {str(e)}")
        
        # 2.4: Login same student again immediately - should get 0 bonus
        try:
            time.sleep(1)  # Brief pause
            response = requests.post(
                f"{BASE_URL}/auth/login",
                json={"email": student1_email, "password": student1_password},
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                login_bonus = data.get("loginBonus", 0)
                if login_bonus == 0:
                    log_test("Second login same day (0 XP)", True, f"loginBonus: {login_bonus} (no double-award)")
                else:
                    log_test("Second login same day (0 XP)", False, f"Expected 0, got {login_bonus}")
            else:
                log_test("Second login same day (0 XP)", False, f"Status {response.status_code}")
        except Exception as e:
            log_test("Second login same day (0 XP)", False, f"Exception: {str(e)}")
    
    # ========== STEP 3: Test Auto +5 XP on Video Submission ==========
    print("\n[3] Test Auto +5 XP on Video Submission")
    print("-" * 40)
    
    if student1_token and student1_id:
        # Get current XP before upload
        current_xp = 0
        try:
            response = requests.get(
                f"{BASE_URL}/me/xp",
                headers=student1_headers,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                current_xp = data.get("xp", 0)
                log_test("Get XP before video upload", True, f"Current XP: {current_xp}")
            else:
                log_test("Get XP before video upload", False, f"Status {response.status_code}")
        except Exception as e:
            log_test("Get XP before video upload", False, f"Exception: {str(e)}")
        
        # Upload a video
        video_id = None
        try:
            mp4_data = create_minimal_mp4()
            files = {'file': ('test_video.mp4', io.BytesIO(mp4_data), 'video/mp4')}
            data = {
                'title': 'XP Test Video',
                'description': 'Testing auto XP award',
                'category': 'workshop'
            }
            
            response = requests.post(
                f"{BASE_URL}/videos/upload",
                headers=student1_headers,
                files=files,
                data=data,
                timeout=15
            )
            
            if response.status_code == 200:
                resp_data = response.json()
                video_id = resp_data.get("video", {}).get("id")
                log_test("Upload video for XP test", True, f"Video ID: {video_id}")
            else:
                log_test("Upload video for XP test", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            log_test("Upload video for XP test", False, f"Exception: {str(e)}")
        
        # Check XP increased by 5
        if video_id:
            try:
                time.sleep(1)  # Brief pause for DB update
                response = requests.get(
                    f"{BASE_URL}/me/xp",
                    headers=student1_headers,
                    timeout=10
                )
                
                if response.status_code == 200:
                    data = response.json()
                    new_xp = data.get("xp", 0)
                    events = data.get("events", [])
                    
                    # Check if XP increased by 5
                    if new_xp >= current_xp + 5:
                        log_test("XP increased by 5 after upload", True, f"Old XP: {current_xp}, New XP: {new_xp}, Diff: {new_xp - current_xp}")
                    else:
                        log_test("XP increased by 5 after upload", False, f"Old XP: {current_xp}, New XP: {new_xp}, Diff: {new_xp - current_xp}")
                    
                    # Check if events contain "Video submission"
                    video_event = next((e for e in events if "Video submission" in e.get("reason", "")), None)
                    if video_event and video_event.get("amount") == 5:
                        log_test("XP events contain video submission", True, f"Event: {video_event.get('reason')}, Amount: {video_event.get('amount')}")
                    else:
                        log_test("XP events contain video submission", False, f"No video submission event found")
                else:
                    log_test("XP increased by 5 after upload", False, f"Status {response.status_code}")
            except Exception as e:
                log_test("XP increased by 5 after upload", False, f"Exception: {str(e)}")
    
    # ========== STEP 4: Test XP Award (admin/xp/award) ==========
    print("\n[4] Test XP Award Endpoint")
    print("-" * 40)
    
    # 4.1: Award positive XP to video uploader
    if video_id and student1_id:
        try:
            response = requests.post(
                f"{BASE_URL}/admin/xp/award",
                headers=admin_headers,
                json={"videoId": video_id, "amount": 100, "reason": "Outstanding work"},
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success"):
                    log_test("Award +100 XP to video uploader", True, "Success")
                    
                    # Verify XP increased
                    time.sleep(1)
                    response = requests.get(
                        f"{BASE_URL}/me/xp",
                        headers=student1_headers,
                        timeout=10
                    )
                    
                    if response.status_code == 200:
                        xp_data = response.json()
                        events = xp_data.get("events", [])
                        award_event = next((e for e in events if "Outstanding work" in e.get("reason", "")), None)
                        if award_event and award_event.get("amount") == 100:
                            log_test("Verify +100 XP award received", True, f"Event found: {award_event.get('reason')}")
                        else:
                            log_test("Verify +100 XP award received", False, "Award event not found")
                else:
                    log_test("Award +100 XP to video uploader", False, f"Response: {data}")
            else:
                log_test("Award +100 XP to video uploader", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            log_test("Award +100 XP to video uploader", False, f"Exception: {str(e)}")
    
    # 4.2: Award negative XP (penalty)
    if student1_id:
        try:
            response = requests.post(
                f"{BASE_URL}/admin/xp/award",
                headers=admin_headers,
                json={"userId": student1_id, "amount": -30, "reason": "Missed deadline"},
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success"):
                    log_test("Award -30 XP (penalty)", True, "Success")
                    
                    # Verify XP decreased
                    time.sleep(1)
                    response = requests.get(
                        f"{BASE_URL}/me/xp",
                        headers=student1_headers,
                        timeout=10
                    )
                    
                    if response.status_code == 200:
                        xp_data = response.json()
                        events = xp_data.get("events", [])
                        penalty_event = next((e for e in events if "Missed deadline" in e.get("reason", "")), None)
                        if penalty_event and penalty_event.get("amount") == -30:
                            log_test("Verify -30 XP penalty received", True, f"Event found: {penalty_event.get('reason')}")
                        else:
                            log_test("Verify -30 XP penalty received", False, "Penalty event not found")
                else:
                    log_test("Award -30 XP (penalty)", False, f"Response: {data}")
            else:
                log_test("Award -30 XP (penalty)", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            log_test("Award -30 XP (penalty)", False, f"Exception: {str(e)}")
    
    # 4.3: Try to award 0 XP (should fail)
    try:
        response = requests.post(
            f"{BASE_URL}/admin/xp/award",
            headers=admin_headers,
            json={"userId": student1_id, "amount": 0, "reason": "Test zero"},
            timeout=10
        )
        
        if response.status_code == 400:
            log_test("Award 0 XP (should fail)", True, "Correctly rejected with 400")
        else:
            log_test("Award 0 XP (should fail)", False, f"Expected 400, got {response.status_code}")
    except Exception as e:
        log_test("Award 0 XP (should fail)", False, f"Exception: {str(e)}")
    
    # 4.4: Try to award out-of-range XP (should fail)
    try:
        response = requests.post(
            f"{BASE_URL}/admin/xp/award",
            headers=admin_headers,
            json={"userId": student1_id, "amount": 99999, "reason": "Too much"},
            timeout=10
        )
        
        if response.status_code == 400:
            log_test("Award 99999 XP (out of range)", True, "Correctly rejected with 400")
        else:
            log_test("Award 99999 XP (out of range)", False, f"Expected 400, got {response.status_code}")
    except Exception as e:
        log_test("Award 99999 XP (out of range)", False, f"Exception: {str(e)}")
    
    # 4.5: Try to award as student (should fail with 403)
    if student1_token:
        try:
            response = requests.post(
                f"{BASE_URL}/admin/xp/award",
                headers=student1_headers,
                json={"userId": student1_id, "amount": 10, "reason": "Test"},
                timeout=10
            )
            
            if response.status_code == 403:
                log_test("Award XP as student (should fail)", True, "Correctly rejected with 403")
            else:
                log_test("Award XP as student (should fail)", False, f"Expected 403, got {response.status_code}")
        except Exception as e:
            log_test("Award XP as student (should fail)", False, f"Exception: {str(e)}")
    
    # 4.6: Create a teacher and test if teacher can award XP
    teacher_email = f"teacher-test-{int(time.time())}@example.com"
    teacher_password = "Teacher123"
    teacher_token = None
    
    try:
        # Create teacher via admin endpoint
        response = requests.post(
            f"{BASE_URL}/admin/users",
            headers=admin_headers,
            json={"name": "Test Teacher", "email": teacher_email, "password": teacher_password, "role": "teacher"},
            timeout=10
        )
        
        if response.status_code == 200:
            log_test("Create teacher user", True, f"Email: {teacher_email}")
            
            # Login as teacher
            response = requests.post(
                f"{BASE_URL}/auth/login",
                json={"email": teacher_email, "password": teacher_password},
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                teacher_token = data.get("token")
                teacher_headers = {"Authorization": f"Bearer {teacher_token}"}
                log_test("Login as teacher", True, "Success")
                
                # Try to award XP as teacher
                response = requests.post(
                    f"{BASE_URL}/admin/xp/award",
                    headers=teacher_headers,
                    json={"userId": student1_id, "amount": 25, "reason": "Good work from teacher"},
                    timeout=10
                )
                
                if response.status_code == 200:
                    log_test("Teacher can award XP", True, "Teacher successfully awarded XP")
                else:
                    log_test("Teacher can award XP", False, f"Status {response.status_code}: {response.text}")
            else:
                log_test("Login as teacher", False, f"Status {response.status_code}")
        else:
            log_test("Create teacher user", False, f"Status {response.status_code}: {response.text}")
    except Exception as e:
        log_test("Create/test teacher", False, f"Exception: {str(e)}")
    
    # ========== STEP 5: Test Groups ==========
    print("\n[5] Test Groups")
    print("-" * 40)
    
    # 5.1: Create a group as student-1
    group_id = None
    group_code = None
    
    if student1_token:
        try:
            response = requests.post(
                f"{BASE_URL}/groups",
                headers=student1_headers,
                json={"name": "Test Squad"},
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                group = data.get("group", {})
                group_id = group.get("id")
                group_code = group.get("code")
                log_test("Create group", True, f"Group ID: {group_id}, Code: {group_code}")
            else:
                log_test("Create group", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            log_test("Create group", False, f"Exception: {str(e)}")
    
    # 5.2: Create student-2 and join group
    student2_email = f"student-test-2-{int(time.time())}@example.com"
    student2_password = "Test1234"
    student2_token = None
    student2_id = None
    
    try:
        response = requests.post(
            f"{BASE_URL}/auth/signup",
            json={"name": "Test Student 2", "email": student2_email, "password": student2_password},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            student2_token = data.get("token")
            student2_id = data.get("user", {}).get("id")
            student2_headers = {"Authorization": f"Bearer {student2_token}"}
            log_test("Create student-2", True, f"Email: {student2_email}")
            
            # Join group
            if group_code:
                response = requests.post(
                    f"{BASE_URL}/groups/join",
                    headers=student2_headers,
                    json={"code": group_code},
                    timeout=10
                )
                
                if response.status_code == 200:
                    log_test("Student-2 join group", True, "Success")
                else:
                    log_test("Student-2 join group", False, f"Status {response.status_code}: {response.text}")
        else:
            log_test("Create student-2", False, f"Status {response.status_code}")
    except Exception as e:
        log_test("Create student-2", False, f"Exception: {str(e)}")
    
    # 5.3: Create student-3 and join group
    student3_email = f"student-test-3-{int(time.time())}@example.com"
    student3_password = "Test1234"
    student3_token = None
    student3_id = None
    
    try:
        response = requests.post(
            f"{BASE_URL}/auth/signup",
            json={"name": "Test Student 3", "email": student3_email, "password": student3_password},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            student3_token = data.get("token")
            student3_id = data.get("user", {}).get("id")
            student3_headers = {"Authorization": f"Bearer {student3_token}"}
            log_test("Create student-3", True, f"Email: {student3_email}")
            
            # Join group
            if group_code:
                response = requests.post(
                    f"{BASE_URL}/groups/join",
                    headers=student3_headers,
                    json={"code": group_code},
                    timeout=10
                )
                
                if response.status_code == 200:
                    log_test("Student-3 join group", True, "Success")
                else:
                    log_test("Student-3 join group", False, f"Status {response.status_code}: {response.text}")
        else:
            log_test("Create student-3", False, f"Status {response.status_code}")
    except Exception as e:
        log_test("Create student-3", False, f"Exception: {str(e)}")
    
    # 5.4: Try to leave group as creator (should fail - locked with 2+ members)
    if student1_token and group_id:
        try:
            response = requests.post(
                f"{BASE_URL}/groups/leave",
                headers=student1_headers,
                timeout=10
            )
            
            if response.status_code == 403:
                data = response.json()
                if "locked" in data.get("error", "").lower():
                    log_test("Leave locked group (should fail)", True, f"Correctly rejected: {data.get('error')}")
                else:
                    log_test("Leave locked group (should fail)", False, f"Wrong error: {data.get('error')}")
            else:
                log_test("Leave locked group (should fail)", False, f"Expected 403, got {response.status_code}")
        except Exception as e:
            log_test("Leave locked group (should fail)", False, f"Exception: {str(e)}")
    
    # 5.5: GET /api/admin/groups (as super admin)
    try:
        response = requests.get(
            f"{BASE_URL}/admin/groups",
            headers=admin_headers,
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            items = data.get("items", [])
            test_group = next((g for g in items if g.get("id") == group_id), None)
            
            if test_group:
                members = test_group.get("members", [])
                total_xp = test_group.get("totalXp", 0)
                log_test("GET /admin/groups", True, f"Found group with {len(members)} members, totalXp: {total_xp}")
            else:
                log_test("GET /admin/groups", False, "Test group not found")
        else:
            log_test("GET /admin/groups", False, f"Status {response.status_code}")
    except Exception as e:
        log_test("GET /admin/groups", False, f"Exception: {str(e)}")
    
    # 5.6: Add a 4th member via admin endpoint
    student4_email = f"student-test-4-{int(time.time())}@example.com"
    student4_password = "Test1234"
    student4_id = None
    
    try:
        # Create student-4
        response = requests.post(
            f"{BASE_URL}/auth/signup",
            json={"name": "Test Student 4", "email": student4_email, "password": student4_password},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            student4_id = data.get("user", {}).get("id")
            log_test("Create student-4", True, f"Email: {student4_email}")
            
            # Add to group via admin
            if group_id and student4_id:
                response = requests.post(
                    f"{BASE_URL}/admin/groups/{group_id}/members",
                    headers=admin_headers,
                    json={"userId": student4_id},
                    timeout=10
                )
                
                if response.status_code == 200:
                    log_test("Admin add member to group", True, "Success")
                    
                    # Verify group now has 4 members
                    response = requests.get(
                        f"{BASE_URL}/admin/groups",
                        headers=admin_headers,
                        timeout=10
                    )
                    
                    if response.status_code == 200:
                        data = response.json()
                        items = data.get("items", [])
                        test_group = next((g for g in items if g.get("id") == group_id), None)
                        
                        if test_group and len(test_group.get("members", [])) == 4:
                            log_test("Verify 4 members in group", True, f"Members: {len(test_group.get('members', []))}")
                        else:
                            log_test("Verify 4 members in group", False, f"Expected 4, got {len(test_group.get('members', []))}")
                else:
                    log_test("Admin add member to group", False, f"Status {response.status_code}: {response.text}")
        else:
            log_test("Create student-4", False, f"Status {response.status_code}")
    except Exception as e:
        log_test("Create/add student-4", False, f"Exception: {str(e)}")
    
    # 5.7: Remove student-2 via admin
    if group_id and student2_id:
        try:
            response = requests.delete(
                f"{BASE_URL}/admin/groups/{group_id}/members/{student2_id}",
                headers=admin_headers,
                timeout=10
            )
            
            if response.status_code == 200:
                log_test("Admin remove member from group", True, "Success")
            else:
                log_test("Admin remove member from group", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            log_test("Admin remove member from group", False, f"Exception: {str(e)}")
    
    # 5.8: Unlock group via admin PATCH
    if group_id:
        try:
            response = requests.patch(
                f"{BASE_URL}/admin/groups/{group_id}",
                headers=admin_headers,
                json={"adminUnlocked": True},
                timeout=10
            )
            
            if response.status_code == 200:
                log_test("Admin unlock group", True, "Success")
                
                # Now student-1 should be able to leave
                time.sleep(1)
                response = requests.post(
                    f"{BASE_URL}/groups/leave",
                    headers=student1_headers,
                    timeout=10
                )
                
                if response.status_code == 200:
                    log_test("Leave unlocked group", True, "Student-1 successfully left")
                else:
                    log_test("Leave unlocked group", False, f"Status {response.status_code}: {response.text}")
            else:
                log_test("Admin unlock group", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            log_test("Admin unlock group", False, f"Exception: {str(e)}")
    
    # 5.9: Rename group via admin PATCH
    if group_id:
        try:
            response = requests.patch(
                f"{BASE_URL}/admin/groups/{group_id}",
                headers=admin_headers,
                json={"name": "Renamed Squad"},
                timeout=10
            )
            
            if response.status_code == 200:
                log_test("Admin rename group", True, "Success")
                
                # Verify new name
                response = requests.get(
                    f"{BASE_URL}/admin/groups",
                    headers=admin_headers,
                    timeout=10
                )
                
                if response.status_code == 200:
                    data = response.json()
                    items = data.get("items", [])
                    test_group = next((g for g in items if g.get("id") == group_id), None)
                    
                    if test_group and test_group.get("name") == "Renamed Squad":
                        log_test("Verify group renamed", True, f"New name: {test_group.get('name')}")
                    else:
                        log_test("Verify group renamed", False, f"Expected 'Renamed Squad', got '{test_group.get('name') if test_group else 'N/A'}'")
            else:
                log_test("Admin rename group", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            log_test("Admin rename group", False, f"Exception: {str(e)}")
    
    # 5.10: Delete group via admin
    if group_id:
        try:
            response = requests.delete(
                f"{BASE_URL}/admin/groups/{group_id}",
                headers=admin_headers,
                timeout=10
            )
            
            if response.status_code == 200:
                log_test("Admin delete group", True, "Success")
                
                # Verify members have groupId unset
                if student3_token:
                    time.sleep(1)
                    response = requests.get(
                        f"{BASE_URL}/groups/me",
                        headers=student3_headers,
                        timeout=10
                    )
                    
                    if response.status_code == 200:
                        data = response.json()
                        if data.get("group") is None:
                            log_test("Verify group dissolved", True, "Members have no group")
                        else:
                            log_test("Verify group dissolved", False, f"Member still has group: {data.get('group')}")
            else:
                log_test("Admin delete group", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            log_test("Admin delete group", False, f"Exception: {str(e)}")
    
    # 5.11: Test group XP bulk award
    # Create a new group with 3 members
    new_group_id = None
    new_group_code = None
    
    if student1_token:
        try:
            # Student-1 create new group
            response = requests.post(
                f"{BASE_URL}/groups",
                headers=student1_headers,
                json={"name": "XP Test Group"},
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                new_group = data.get("group", {})
                new_group_id = new_group.get("id")
                new_group_code = new_group.get("code")
                log_test("Create new group for XP test", True, f"Group ID: {new_group_id}")
                
                # Student-2 and student-3 join
                if new_group_code and student2_token and student3_token:
                    # Student-2 join
                    response = requests.post(
                        f"{BASE_URL}/groups/join",
                        headers=student2_headers,
                        json={"code": new_group_code},
                        timeout=10
                    )
                    
                    # Student-3 join
                    response = requests.post(
                        f"{BASE_URL}/groups/join",
                        headers=student3_headers,
                        json={"code": new_group_code},
                        timeout=10
                    )
                    
                    log_test("3 members joined XP test group", True, "Success")
                    
                    # Get current XP for all 3 members
                    xp_before = {}
                    for sid, sheaders, sname in [(student1_id, student1_headers, "student1"), 
                                                   (student2_id, student2_headers, "student2"), 
                                                   (student3_id, student3_headers, "student3")]:
                        response = requests.get(
                            f"{BASE_URL}/me/xp",
                            headers=sheaders,
                            timeout=10
                        )
                        if response.status_code == 200:
                            xp_before[sid] = response.json().get("xp", 0)
                    
                    # Award 25 XP to entire group
                    response = requests.post(
                        f"{BASE_URL}/admin/xp/award",
                        headers=admin_headers,
                        json={"groupId": new_group_id, "amount": 25, "reason": "Team bonus"},
                        timeout=10
                    )
                    
                    if response.status_code == 200:
                        data = response.json()
                        if data.get("success") and data.get("members") == 3:
                            log_test("Award XP to group (bulk)", True, f"Awarded to {data.get('members')} members")
                            
                            # Verify each member got 25 XP
                            time.sleep(1)
                            all_got_xp = True
                            for sid, sheaders, sname in [(student1_id, student1_headers, "student1"), 
                                                           (student2_id, student2_headers, "student2"), 
                                                           (student3_id, student3_headers, "student3")]:
                                response = requests.get(
                                    f"{BASE_URL}/me/xp",
                                    headers=sheaders,
                                    timeout=10
                                )
                                if response.status_code == 200:
                                    xp_after = response.json().get("xp", 0)
                                    if xp_after < xp_before.get(sid, 0) + 25:
                                        all_got_xp = False
                                        break
                            
                            if all_got_xp:
                                log_test("Verify all 3 members got +25 XP", True, "All members received XP")
                            else:
                                log_test("Verify all 3 members got +25 XP", False, "Not all members received XP")
                        else:
                            log_test("Award XP to group (bulk)", False, f"Response: {data}")
                    else:
                        log_test("Award XP to group (bulk)", False, f"Status {response.status_code}: {response.text}")
            else:
                log_test("Create new group for XP test", False, f"Status {response.status_code}")
        except Exception as e:
            log_test("Group XP bulk award test", False, f"Exception: {str(e)}")
    
    # 5.12: Test group full (max 5 members)
    if new_group_id and new_group_code:
        try:
            # Add student-4 and create student-5
            if student4_id:
                # Student-4 join
                student4_token_resp = requests.post(
                    f"{BASE_URL}/auth/login",
                    json={"email": student4_email, "password": student4_password},
                    timeout=10
                )
                if student4_token_resp.status_code == 200:
                    student4_token = student4_token_resp.json().get("token")
                    student4_headers = {"Authorization": f"Bearer {student4_token}"}
                    
                    response = requests.post(
                        f"{BASE_URL}/groups/join",
                        headers=student4_headers,
                        json={"code": new_group_code},
                        timeout=10
                    )
            
            # Create student-5
            student5_email = f"student-test-5-{int(time.time())}@example.com"
            response = requests.post(
                f"{BASE_URL}/auth/signup",
                json={"name": "Test Student 5", "email": student5_email, "password": "Test1234"},
                timeout=10
            )
            
            if response.status_code == 200:
                student5_token = response.json().get("token")
                student5_headers = {"Authorization": f"Bearer {student5_token}"}
                
                # Student-5 join
                response = requests.post(
                    f"{BASE_URL}/groups/join",
                    headers=student5_headers,
                    json={"code": new_group_code},
                    timeout=10
                )
                
                # Now group should have 5 members, try to add 6th
                student6_email = f"student-test-6-{int(time.time())}@example.com"
                response = requests.post(
                    f"{BASE_URL}/auth/signup",
                    json={"name": "Test Student 6", "email": student6_email, "password": "Test1234"},
                    timeout=10
                )
                
                if response.status_code == 200:
                    student6_token = response.json().get("token")
                    student6_headers = {"Authorization": f"Bearer {student6_token}"}
                    
                    # Try to join (should fail)
                    response = requests.post(
                        f"{BASE_URL}/groups/join",
                        headers=student6_headers,
                        json={"code": new_group_code},
                        timeout=10
                    )
                    
                    if response.status_code == 400:
                        data = response.json()
                        if "full" in data.get("error", "").lower():
                            log_test("Group full (max 5)", True, f"Correctly rejected: {data.get('error')}")
                        else:
                            log_test("Group full (max 5)", False, f"Wrong error: {data.get('error')}")
                    else:
                        log_test("Group full (max 5)", False, f"Expected 400, got {response.status_code}")
        except Exception as e:
            log_test("Group full test", False, f"Exception: {str(e)}")
    
    # ========== STEP 6: Test Site Content / Page Content ==========
    print("\n[6] Test Site Content / Page Content")
    print("-" * 40)
    
    # 6.1: GET /api/admin/site-content (list all)
    try:
        response = requests.get(
            f"{BASE_URL}/admin/site-content",
            headers=admin_headers,
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            items = data.get("items", [])
            log_test("GET /admin/site-content", True, f"Found {len(items)} content items")
        else:
            log_test("GET /admin/site-content", False, f"Status {response.status_code}")
    except Exception as e:
        log_test("GET /admin/site-content", False, f"Exception: {str(e)}")
    
    # 6.2: PUT /api/admin/site-content/page_home
    try:
        response = requests.put(
            f"{BASE_URL}/admin/site-content/page_home",
            headers=admin_headers,
            json={"content": {"headline": "TEST HEADLINE"}},
            timeout=10
        )
        
        if response.status_code == 200:
            log_test("PUT /admin/site-content/page_home", True, "Success")
        else:
            log_test("PUT /admin/site-content/page_home", False, f"Status {response.status_code}: {response.text}")
    except Exception as e:
        log_test("PUT /admin/site-content/page_home", False, f"Exception: {str(e)}")
    
    # 6.3: GET /api/site-content/page_home (public, no auth)
    try:
        response = requests.get(
            f"{BASE_URL}/site-content/page_home",
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            content = data.get("content", {})
            if content.get("headline") == "TEST HEADLINE":
                log_test("GET /site-content/page_home (public)", True, f"Content: {content}")
            else:
                log_test("GET /site-content/page_home (public)", False, f"Expected 'TEST HEADLINE', got {content.get('headline')}")
        else:
            log_test("GET /site-content/page_home (public)", False, f"Status {response.status_code}")
    except Exception as e:
        log_test("GET /site-content/page_home (public)", False, f"Exception: {str(e)}")
    
    # ========== STEP 7: Test Founder Photo ==========
    print("\n[7] Test Founder Photo")
    print("-" * 40)
    
    # 7.1: POST /api/admin/founder-photo with PNG
    try:
        png_data = create_minimal_png()
        files = {'file': ('founder.png', io.BytesIO(png_data), 'image/png')}
        
        response = requests.post(
            f"{BASE_URL}/admin/founder-photo",
            headers=admin_headers,
            files=files,
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            if data.get("success") and data.get("url"):
                log_test("POST /admin/founder-photo", True, f"URL: {data.get('url')}")
            else:
                log_test("POST /admin/founder-photo", False, f"Response: {data}")
        else:
            log_test("POST /admin/founder-photo", False, f"Status {response.status_code}: {response.text}")
    except Exception as e:
        log_test("POST /admin/founder-photo", False, f"Exception: {str(e)}")
    
    # 7.2: GET /api/founder-photo
    try:
        response = requests.get(
            f"{BASE_URL}/founder-photo",
            timeout=10
        )
        
        if response.status_code == 200:
            content_type = response.headers.get("Content-Type", "")
            if "image" in content_type:
                log_test("GET /founder-photo", True, f"Content-Type: {content_type}")
            else:
                log_test("GET /founder-photo", False, f"Wrong Content-Type: {content_type}")
        else:
            log_test("GET /founder-photo", False, f"Status {response.status_code}")
    except Exception as e:
        log_test("GET /founder-photo", False, f"Exception: {str(e)}")
    
    # 7.3: Try to upload oversized file (should fail)
    try:
        # Create 11MB file
        large_data = b'\x00' * (11 * 1024 * 1024)
        files = {'file': ('large.png', io.BytesIO(large_data), 'image/png')}
        
        response = requests.post(
            f"{BASE_URL}/admin/founder-photo",
            headers=admin_headers,
            files=files,
            timeout=15
        )
        
        if response.status_code == 400:
            log_test("Upload oversized file (should fail)", True, "Correctly rejected with 400")
        else:
            log_test("Upload oversized file (should fail)", False, f"Expected 400, got {response.status_code}")
    except Exception as e:
        log_test("Upload oversized file (should fail)", False, f"Exception: {str(e)}")
    
    # ========== STEP 8: Regression Tests ==========
    print("\n[8] Regression Tests")
    print("-" * 40)
    
    # 8.1: POST /api/auth/signup
    try:
        regression_email = f"regression-phase5-{int(time.time())}@example.com"
        response = requests.post(
            f"{BASE_URL}/auth/signup",
            json={"name": "Regression Test", "email": regression_email, "password": "regtest123"},
            timeout=10
        )
        
        if response.status_code == 200:
            log_test("Regression: Signup", True, "Working")
        else:
            log_test("Regression: Signup", False, f"Status {response.status_code}")
    except Exception as e:
        log_test("Regression: Signup", False, f"Exception: {str(e)}")
    
    # 8.2: POST /api/auth/login
    try:
        response = requests.post(
            f"{BASE_URL}/auth/login",
            json={"email": SUPER_ADMIN_EMAIL, "password": SUPER_ADMIN_PASSWORD},
            timeout=10
        )
        
        if response.status_code == 200:
            log_test("Regression: Login", True, "Working")
        else:
            log_test("Regression: Login", False, f"Status {response.status_code}")
    except Exception as e:
        log_test("Regression: Login", False, f"Exception: {str(e)}")
    
    # 8.3: POST /api/ai/chat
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
                log_test("Regression: AI chat", True, "Working")
            else:
                log_test("Regression: AI chat", False, "Empty reply")
        else:
            log_test("Regression: AI chat", False, f"Status {response.status_code}")
    except Exception as e:
        log_test("Regression: AI chat", False, f"Exception: {str(e)}")
    
    # 8.4: POST /api/forms/contact
    try:
        response = requests.post(
            f"{BASE_URL}/forms/contact",
            json={"name": "Regression Test", "email": "regression@example.com", "message": "Test message"},
            timeout=10
        )
        
        if response.status_code == 200:
            log_test("Regression: Contact form", True, "Working")
        else:
            log_test("Regression: Contact form", False, f"Status {response.status_code}")
    except Exception as e:
        log_test("Regression: Contact form", False, f"Exception: {str(e)}")
    
    # 8.5: GET /api/admin/stats
    try:
        response = requests.get(
            f"{BASE_URL}/admin/stats",
            headers=admin_headers,
            timeout=10
        )
        
        if response.status_code == 200:
            log_test("Regression: Admin stats", True, "Working")
        else:
            log_test("Regression: Admin stats", False, f"Status {response.status_code}")
    except Exception as e:
        log_test("Regression: Admin stats", False, f"Exception: {str(e)}")
    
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
    test_phase5_endpoints()
