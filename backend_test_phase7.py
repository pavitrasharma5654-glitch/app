#!/usr/bin/env python3
"""
Phase 7 Backend Testing for MØMÉ Platform
Tests: Students-only XP, Teacher video status updates, Role-based video listing, Group XP filtering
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

def create_test_video_bytes(size_kb=1, unique_marker=None):
    """Create a small MP4 file with valid magic bytes"""
    mp4_header = b'\x00\x00\x00\x20\x66\x74\x79\x70\x69\x73\x6f\x6d\x00\x00\x02\x00'
    mp4_header += b'\x69\x73\x6f\x6d\x69\x73\x6f\x32\x6d\x70\x34\x31'
    if unique_marker:
        mp4_header += unique_marker.encode()
    padding = b'\x00' * (size_kb * 1024 - len(mp4_header))
    return mp4_header + padding

def signup_user(name, email, password):
    """Create a new user account"""
    try:
        resp = requests.post(f"{BASE_URL}/auth/signup", json={
            "name": name, "email": email, "password": password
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
            "email": email, "password": password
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
        resp = requests.get(f"{BASE_URL}/me/xp", headers={"Authorization": f"Bearer {token}"}, timeout=10)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def upload_video(token, file_bytes, title="Test Video", description="Test", category="workshop"):
    """Upload a video"""
    try:
        files = {'file': ('test_video.mp4', io.BytesIO(file_bytes), 'video/mp4')}
        data = {'title': title, 'description': description, 'category': category}
        resp = requests.post(f"{BASE_URL}/videos/upload", 
                           headers={"Authorization": f"Bearer {token}"},
                           files=files, data=data, timeout=30)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def create_user_admin(token, name, email, password, role):
    """Admin creates a user"""
    try:
        resp = requests.post(f"{BASE_URL}/admin/users",
                           headers={"Authorization": f"Bearer {token}"},
                           json={"name": name, "email": email, "password": password, "role": role},
                           timeout=10)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def award_xp(token, user_id=None, video_id=None, group_id=None, amount=0, reason=""):
    """Award XP"""
    try:
        payload = {"amount": amount, "reason": reason}
        if user_id:
            payload["userId"] = user_id
        if video_id:
            payload["videoId"] = video_id
        if group_id:
            payload["groupId"] = group_id
        resp = requests.post(f"{BASE_URL}/admin/xp/award",
                           headers={"Authorization": f"Bearer {token}"},
                           json=payload, timeout=10)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def update_video_status(token, video_id, status):
    """Update video status"""
    try:
        resp = requests.patch(f"{BASE_URL}/admin/videos/{video_id}/status",
                            headers={"Authorization": f"Bearer {token}"},
                            json={"status": status}, timeout=10)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def get_videos(token):
    """Get videos list"""
    try:
        resp = requests.get(f"{BASE_URL}/videos",
                          headers={"Authorization": f"Bearer {token}"},
                          timeout=10)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def get_admin_videos(token):
    """Get all videos (admin)"""
    try:
        resp = requests.get(f"{BASE_URL}/admin/videos",
                          headers={"Authorization": f"Bearer {token}"},
                          timeout=10)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def create_group(token, name):
    """Create a group"""
    try:
        resp = requests.post(f"{BASE_URL}/groups",
                           headers={"Authorization": f"Bearer {token}"},
                           json={"name": name}, timeout=10)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def join_group(token, code):
    """Join a group by code"""
    try:
        resp = requests.post(f"{BASE_URL}/groups/join",
                           headers={"Authorization": f"Bearer {token}"},
                           json={"code": code}, timeout=10)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def add_group_member_admin(token, group_id, user_id):
    """Admin adds member to group"""
    try:
        resp = requests.post(f"{BASE_URL}/admin/groups/{group_id}/members",
                           headers={"Authorization": f"Bearer {token}"},
                           json={"userId": user_id}, timeout=10)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def change_user_role(token, user_id, role):
    """Change user role"""
    try:
        resp = requests.post(f"{BASE_URL}/admin/users/role",
                           headers={"Authorization": f"Bearer {token}"},
                           json={"userId": user_id, "role": role}, timeout=10)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def get_admin_users(token):
    """Get all users (admin)"""
    try:
        resp = requests.get(f"{BASE_URL}/admin/users",
                          headers={"Authorization": f"Bearer {token}"},
                          timeout=10)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def send_message(token, peer_id, text):
    """Send a message to peer"""
    try:
        resp = requests.post(f"{BASE_URL}/chats/thread/{peer_id}",
                           headers={"Authorization": f"Bearer {token}"},
                           json={"text": text}, timeout=10)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def get_thread(token, peer_id):
    """Get chat thread with peer"""
    try:
        resp = requests.get(f"{BASE_URL}/chats/thread/{peer_id}",
                          headers={"Authorization": f"Bearer {token}"},
                          timeout=10)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

# ============================================================================
# TEST SUITE
# ============================================================================

def test_students_only_login_bonus(admin_token):
    """Test A: Students-only daily login bonus"""
    print("\n" + "="*80)
    print("TEST A: Students-only daily login bonus")
    print("="*80)
    
    timestamp = int(time.time())
    
    # A1: Signup a brand-new student
    student_email = f"phase7-student-A-{timestamp}@example.com"
    student_result = signup_user("Phase 7 Student A", student_email, "Test1234")
    
    if not student_result["success"]:
        log_test("A1: Signup brand-new student", False, f"Signup failed: {student_result.get('error')}")
        return {}
    
    student_token = student_result["token"]
    student_id = student_result["user"]["id"]
    log_test("A1: Signup brand-new student", True, f"Student created: {student_email}")
    
    # A2: Login → expect loginBonus: 50 AND a "Daily login bonus" event in /api/me/xp
    login_result = login_user(student_email, "Test1234")
    
    if not login_result["success"]:
        log_test("A2: Login student → expect loginBonus: 50", False, f"Login failed: {login_result.get('error')}")
        return {}
    
    login_bonus = login_result.get("loginBonus", 0)
    
    if login_bonus == 50:
        log_test("A2: Login student → expect loginBonus: 50", True, f"loginBonus: {login_bonus}")
    else:
        log_test("A2: Login student → expect loginBonus: 50", False, f"Expected 50, got {login_bonus}")
    
    # Check XP events
    time.sleep(1)
    xp_result = get_my_xp(student_token)
    
    if not xp_result["success"]:
        log_test("A3: Check 'Daily login bonus' event in /api/me/xp", False, f"Failed: {xp_result.get('error')}")
    else:
        events = xp_result["data"].get("events", [])
        has_login_bonus = any("Daily login bonus" in e.get("reason", "") for e in events)
        
        if has_login_bonus:
            log_test("A3: Check 'Daily login bonus' event in /api/me/xp", True, "Found 'Daily login bonus' event")
        else:
            log_test("A3: Check 'Daily login bonus' event in /api/me/xp", False, "No 'Daily login bonus' event found")
    
    # A3: Have super admin create a TEACHER via POST /api/admin/users
    teacher_email = f"phase7-teacher-{timestamp}@example.com"
    teacher_result = create_user_admin(admin_token, "Phase 7 Teacher", teacher_email, "Test1234", "teacher")
    
    if not teacher_result["success"]:
        log_test("A4: Super admin create TEACHER", False, f"Failed: {teacher_result.get('error')}")
        return {}
    
    teacher_id = teacher_result["data"]["user"]["id"]
    log_test("A4: Super admin create TEACHER", True, f"Teacher created: {teacher_email}")
    
    # Login as teacher → expect loginBonus: 0
    teacher_login = login_user(teacher_email, "Test1234")
    
    if not teacher_login["success"]:
        log_test("A5: Login as teacher → expect loginBonus: 0", False, f"Login failed: {teacher_login.get('error')}")
        return {}
    
    teacher_token = teacher_login["token"]
    teacher_login_bonus = teacher_login.get("loginBonus", 0)
    
    if teacher_login_bonus == 0:
        log_test("A5: Login as teacher → expect loginBonus: 0", True, f"loginBonus: {teacher_login_bonus}")
    else:
        log_test("A5: Login as teacher → expect loginBonus: 0", False, f"Expected 0, got {teacher_login_bonus}")
    
    # GET /api/me/xp for teacher should be 0
    teacher_xp_result = get_my_xp(teacher_token)
    
    if not teacher_xp_result["success"]:
        log_test("A6: GET /api/me/xp for teacher should be 0", False, f"Failed: {teacher_xp_result.get('error')}")
    else:
        teacher_xp = teacher_xp_result["data"]["xp"]
        
        if teacher_xp == 0:
            log_test("A6: GET /api/me/xp for teacher should be 0", True, f"Teacher XP: {teacher_xp}")
        else:
            log_test("A6: GET /api/me/xp for teacher should be 0", False, f"Expected 0, got {teacher_xp}")
    
    # A4: Super admin login → expect loginBonus: 0
    admin_login = login_user(SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD)
    
    if not admin_login["success"]:
        log_test("A7: Super admin login → expect loginBonus: 0", False, f"Login failed: {admin_login.get('error')}")
    else:
        admin_login_bonus = admin_login.get("loginBonus", 0)
        
        if admin_login_bonus == 0:
            log_test("A7: Super admin login → expect loginBonus: 0", True, f"loginBonus: {admin_login_bonus}")
        else:
            log_test("A7: Super admin login → expect loginBonus: 0", False, f"Expected 0, got {admin_login_bonus}")
    
    return {
        "student_token": student_token,
        "student_id": student_id,
        "teacher_token": teacher_token,
        "teacher_id": teacher_id
    }

def test_students_only_video_submission_xp(test_data, admin_token):
    """Test B: Students-only video submission XP"""
    print("\n" + "="*80)
    print("TEST B: Students-only video submission XP")
    print("="*80)
    
    student_token = test_data.get("student_token")
    teacher_token = test_data.get("teacher_token")
    
    if not student_token or not teacher_token:
        log_test("B0: Prerequisites", False, "Missing student or teacher token")
        return {}
    
    timestamp = int(time.time())
    
    # B1: As student-A upload a tiny mp4
    student_xp_before = get_my_xp(student_token)
    if not student_xp_before["success"]:
        log_test("B1: Get student XP before upload", False, f"Failed: {student_xp_before.get('error')}")
        return {}
    
    student_xp_before_val = student_xp_before["data"]["xp"]
    
    video_bytes_student = create_test_video_bytes(size_kb=1, unique_marker=f"student-video-{timestamp}")
    upload_result_student = upload_video(student_token, video_bytes_student, "Student Video", "Test", "workshop")
    
    if not upload_result_student["success"]:
        log_test("B1: Student upload video", False, f"Upload failed: {upload_result_student.get('error')}")
        return {}
    
    student_video_id = upload_result_student["data"]["video"]["id"]
    log_test("B1: Student upload video", True, f"Video uploaded: {student_video_id}")
    
    # GET /api/me/xp → should show +5 from submission
    time.sleep(1)
    student_xp_after = get_my_xp(student_token)
    
    if not student_xp_after["success"]:
        log_test("B2: GET /api/me/xp → should show +5 from submission", False, f"Failed: {student_xp_after.get('error')}")
    else:
        student_xp_after_val = student_xp_after["data"]["xp"]
        xp_gained = student_xp_after_val - student_xp_before_val
        
        if xp_gained >= 5:
            log_test("B2: GET /api/me/xp → should show +5 from submission", True, f"XP gained: {xp_gained}")
        else:
            log_test("B2: GET /api/me/xp → should show +5 from submission", False, f"Expected +5, got +{xp_gained}")
    
    # B2: As the teacher upload a different mp4
    teacher_xp_before = get_my_xp(teacher_token)
    if not teacher_xp_before["success"]:
        log_test("B3: Get teacher XP before upload", False, f"Failed: {teacher_xp_before.get('error')}")
        return {}
    
    teacher_xp_before_val = teacher_xp_before["data"]["xp"]
    
    video_bytes_teacher = create_test_video_bytes(size_kb=1, unique_marker=f"teacher-video-{timestamp}")
    upload_result_teacher = upload_video(teacher_token, video_bytes_teacher, "Teacher Video", "Test", "workshop")
    
    if not upload_result_teacher["success"]:
        log_test("B3: Teacher upload video", False, f"Upload failed: {upload_result_teacher.get('error')}")
        return {}
    
    teacher_video_id = upload_result_teacher["data"]["video"]["id"]
    log_test("B3: Teacher upload video", True, f"Video uploaded: {teacher_video_id}")
    
    # GET /api/me/xp for teacher → should still be 0 (no submission XP for teachers)
    time.sleep(1)
    teacher_xp_after = get_my_xp(teacher_token)
    
    if not teacher_xp_after["success"]:
        log_test("B4: GET /api/me/xp for teacher → should still be 0", False, f"Failed: {teacher_xp_after.get('error')}")
    else:
        teacher_xp_after_val = teacher_xp_after["data"]["xp"]
        xp_gained_teacher = teacher_xp_after_val - teacher_xp_before_val
        
        if xp_gained_teacher == 0:
            log_test("B4: GET /api/me/xp for teacher → should still be 0", True, f"Teacher XP unchanged: {teacher_xp_after_val}")
        else:
            log_test("B4: GET /api/me/xp for teacher → should still be 0", False, f"Expected 0 gain, got +{xp_gained_teacher}")
    
    return {
        "student_video_id": student_video_id,
        "teacher_video_id": teacher_video_id
    }

def test_xp_award_gated_to_students(test_data, admin_token):
    """Test C: XP award gated to students"""
    print("\n" + "="*80)
    print("TEST C: XP award gated to students")
    print("="*80)
    
    teacher_id = test_data.get("teacher_id")
    student_id = test_data.get("student_id")
    teacher_video_id = test_data.get("teacher_video_id")
    student_video_id = test_data.get("student_video_id")
    
    if not all([teacher_id, student_id, teacher_video_id, student_video_id]):
        log_test("C0: Prerequisites", False, "Missing required IDs")
        return
    
    # C1: As super admin POST /api/admin/xp/award {userId: <teacher-id>, amount: 50, reason: "test"} → expect 400
    award_teacher_result = award_xp(admin_token, user_id=teacher_id, amount=50, reason="test")
    
    if not award_teacher_result["success"] and award_teacher_result.get("status") == 400:
        error_text = award_teacher_result.get("error", "")
        if "student" in error_text.lower():
            log_test("C1: Award XP to teacher userId → expect 400 with 'students'", True, f"Correctly rejected: {error_text[:100]}")
        else:
            log_test("C1: Award XP to teacher userId → expect 400 with 'students'", False, f"Got 400 but wrong message: {error_text[:100]}")
    else:
        log_test("C1: Award XP to teacher userId → expect 400 with 'students'", False, f"Expected 400, got: {award_teacher_result.get('status')}")
    
    # C2: As super admin POST /api/admin/xp/award {videoId: <teacher's video>, amount: 50, reason: "test"} → expect 400
    award_teacher_video_result = award_xp(admin_token, video_id=teacher_video_id, amount=50, reason="test")
    
    if not award_teacher_video_result["success"] and award_teacher_video_result.get("status") == 400:
        error_text = award_teacher_video_result.get("error", "")
        if "student" in error_text.lower():
            log_test("C2: Award XP to teacher videoId → expect 400 with 'students'", True, f"Correctly rejected: {error_text[:100]}")
        else:
            log_test("C2: Award XP to teacher videoId → expect 400 with 'students'", False, f"Got 400 but wrong message: {error_text[:100]}")
    else:
        log_test("C2: Award XP to teacher videoId → expect 400 with 'students'", False, f"Expected 400, got: {award_teacher_video_result.get('status')}")
    
    # C3: As super admin POST /api/admin/xp/award {userId: <student-id>, amount: 50, reason: "test"} → 200
    award_student_result = award_xp(admin_token, user_id=student_id, amount=50, reason="test")
    
    if award_student_result["success"]:
        log_test("C3: Award XP to student userId → 200", True, "XP awarded successfully")
    else:
        log_test("C3: Award XP to student userId → 200", False, f"Failed: {award_student_result.get('error')}")
    
    # C4: As super admin POST /api/admin/xp/award {userId: <super-admin-id>, amount: 1, reason: "test"} → 400
    # Get super admin user ID
    admin_users_result = get_admin_users(admin_token)
    
    if not admin_users_result["success"]:
        log_test("C4: Get super admin user ID", False, f"Failed: {admin_users_result.get('error')}")
        return
    
    users = admin_users_result["data"]["items"]
    super_admin_user = next((u for u in users if u["email"] == SUPER_ADMIN_EMAIL), None)
    
    if not super_admin_user:
        log_test("C4: Award XP to super admin → 400", False, "Super admin user not found")
        return
    
    super_admin_id = super_admin_user["id"]
    
    award_super_admin_result = award_xp(admin_token, user_id=super_admin_id, amount=1, reason="test")
    
    if not award_super_admin_result["success"] and award_super_admin_result.get("status") == 400:
        error_text = award_super_admin_result.get("error", "")
        if "student" in error_text.lower():
            log_test("C4: Award XP to super admin → 400 (only students)", True, f"Correctly rejected: {error_text[:100]}")
        else:
            log_test("C4: Award XP to super admin → 400 (only students)", False, f"Got 400 but wrong message: {error_text[:100]}")
    else:
        log_test("C4: Award XP to super admin → 400 (only students)", False, f"Expected 400, got: {award_super_admin_result.get('status')}")

def test_group_xp_only_credits_students(test_data, admin_token):
    """Test D: Group XP only credits student members"""
    print("\n" + "="*80)
    print("TEST D: Group XP only credits student members")
    print("="*80)
    
    student_token = test_data.get("student_token")
    student_id = test_data.get("student_id")
    teacher_id = test_data.get("teacher_id")
    
    if not all([student_token, student_id, teacher_id]):
        log_test("D0: Prerequisites", False, "Missing required tokens/IDs")
        return
    
    timestamp = int(time.time())
    
    # D1: Create a group: student-A creates one
    group_result = create_group(student_token, f"Phase 7 Test Group {timestamp}")
    
    if not group_result["success"]:
        log_test("D1: Student-A creates group", False, f"Failed: {group_result.get('error')}")
        return
    
    group_id = group_result["data"]["group"]["id"]
    group_code = group_result["data"]["group"]["code"]
    log_test("D1: Student-A creates group", True, f"Group created: {group_id}, code: {group_code}")
    
    # D2: Have student-B (new signup) join
    student_b_email = f"phase7-student-B-{timestamp}@example.com"
    student_b_result = signup_user("Phase 7 Student B", student_b_email, "Test1234")
    
    if not student_b_result["success"]:
        log_test("D2: Create student-B", False, f"Signup failed: {student_b_result.get('error')}")
        return
    
    student_b_token = student_b_result["token"]
    student_b_id = student_b_result["user"]["id"]
    log_test("D2: Create student-B", True, f"Student created: {student_b_email}")
    
    # Student-B joins group
    join_result = join_group(student_b_token, group_code)
    
    if not join_result["success"]:
        log_test("D3: Student-B joins group", False, f"Failed: {join_result.get('error')}")
        return
    
    log_test("D3: Student-B joins group", True, "Student-B joined")
    
    # D3: Super admin manually adds the teacher to the group
    add_teacher_result = add_group_member_admin(admin_token, group_id, teacher_id)
    
    if not add_teacher_result["success"]:
        log_test("D4: Super admin adds teacher to group", False, f"Failed: {add_teacher_result.get('error')}")
        return
    
    log_test("D4: Super admin adds teacher to group", True, "Teacher added to group")
    
    # Get XP before group award
    student_a_xp_before = get_my_xp(student_token)
    student_b_xp_before = get_my_xp(student_b_token)
    teacher_token = test_data.get("teacher_token")
    teacher_xp_before = get_my_xp(teacher_token)
    
    student_a_xp_before_val = student_a_xp_before["data"]["xp"] if student_a_xp_before["success"] else 0
    student_b_xp_before_val = student_b_xp_before["data"]["xp"] if student_b_xp_before["success"] else 0
    teacher_xp_before_val = teacher_xp_before["data"]["xp"] if teacher_xp_before["success"] else 0
    
    # D4: POST /api/admin/xp/award {groupId, amount: 30, reason: "group bonus"} → 200
    group_award_result = award_xp(admin_token, group_id=group_id, amount=30, reason="group bonus")
    
    if not group_award_result["success"]:
        log_test("D5: Award XP to group", False, f"Failed: {group_award_result.get('error')}")
        return
    
    response_data = group_award_result["data"]
    members_credited = response_data.get("members", 0)
    skipped = response_data.get("skipped", 0)
    
    if members_credited == 2 and skipped == 1:
        log_test("D5: Award XP to group → members: 2, skipped: 1", True, f"Response: members={members_credited}, skipped={skipped}")
    else:
        log_test("D5: Award XP to group → members: 2, skipped: 1", False, f"Expected members=2, skipped=1, got members={members_credited}, skipped={skipped}")
    
    # D5: Verify GET /api/me/xp for student-A and student-B each show +30
    time.sleep(1)
    student_a_xp_after = get_my_xp(student_token)
    student_b_xp_after = get_my_xp(student_b_token)
    teacher_xp_after = get_my_xp(teacher_token)
    
    if student_a_xp_after["success"]:
        student_a_xp_after_val = student_a_xp_after["data"]["xp"]
        student_a_xp_gained = student_a_xp_after_val - student_a_xp_before_val
        
        if student_a_xp_gained >= 30:
            log_test("D6: Student-A XP increased by +30", True, f"XP gained: {student_a_xp_gained}")
        else:
            log_test("D6: Student-A XP increased by +30", False, f"Expected +30, got +{student_a_xp_gained}")
    else:
        log_test("D6: Student-A XP increased by +30", False, f"Failed: {student_a_xp_after.get('error')}")
    
    if student_b_xp_after["success"]:
        student_b_xp_after_val = student_b_xp_after["data"]["xp"]
        student_b_xp_gained = student_b_xp_after_val - student_b_xp_before_val
        
        if student_b_xp_gained >= 30:
            log_test("D7: Student-B XP increased by +30", True, f"XP gained: {student_b_xp_gained}")
        else:
            log_test("D7: Student-B XP increased by +30", False, f"Expected +30, got +{student_b_xp_gained}")
    else:
        log_test("D7: Student-B XP increased by +30", False, f"Failed: {student_b_xp_after.get('error')}")
    
    # Teacher's XP should still be 0
    if teacher_xp_after["success"]:
        teacher_xp_after_val = teacher_xp_after["data"]["xp"]
        teacher_xp_gained = teacher_xp_after_val - teacher_xp_before_val
        
        if teacher_xp_gained == 0:
            log_test("D8: Teacher XP unchanged (still 0)", True, f"Teacher XP: {teacher_xp_after_val}")
        else:
            log_test("D8: Teacher XP unchanged (still 0)", False, f"Expected 0 gain, got +{teacher_xp_gained}")
    else:
        log_test("D8: Teacher XP unchanged (still 0)", False, f"Failed: {teacher_xp_after.get('error')}")

def test_teacher_can_update_video_status(test_data, admin_token):
    """Test E: Teacher can update video status"""
    print("\n" + "="*80)
    print("TEST E: Teacher can update video status")
    print("="*80)
    
    teacher_token = test_data.get("teacher_token")
    student_token = test_data.get("student_token")
    student_video_id = test_data.get("student_video_id")
    
    if not all([teacher_token, student_token, student_video_id]):
        log_test("E0: Prerequisites", False, "Missing required tokens/IDs")
        return
    
    # E1: Login as teacher, PATCH /api/admin/videos/{student-A-video-id}/status with {status: "approved"} → expect 200
    update_result = update_video_status(teacher_token, student_video_id, "approved")
    
    if not update_result["success"]:
        log_test("E1: Teacher update video status → 200", False, f"Failed: {update_result.get('error')}")
        return
    
    log_test("E1: Teacher update video status → 200", True, "Status updated successfully")
    
    # E2: Login as student-A, PATCH /api/admin/videos/{some-video-id}/status → expect 403
    update_student_result = update_video_status(student_token, student_video_id, "rejected")
    
    if not update_student_result["success"] and update_student_result.get("status") == 403:
        log_test("E2: Student update video status → 403", True, "Correctly rejected")
    else:
        log_test("E2: Student update video status → 403", False, f"Expected 403, got: {update_student_result.get('status')}")
    
    # E3: GET on the video doc (via /api/admin/videos as super admin) — confirm reviewedBy fields are set
    admin_videos_result = get_admin_videos(admin_token)
    
    if not admin_videos_result["success"]:
        log_test("E3: Verify reviewedBy fields set", False, f"Failed: {admin_videos_result.get('error')}")
        return
    
    videos = admin_videos_result["data"]["items"]
    student_video = next((v for v in videos if v["id"] == student_video_id), None)
    
    if not student_video:
        log_test("E3: Verify reviewedBy fields set", False, "Video not found")
        return
    
    has_reviewed_by = student_video.get("reviewedBy") is not None
    has_reviewed_by_name = student_video.get("reviewedByName") is not None
    has_reviewed_at = student_video.get("reviewedAt") is not None
    
    if has_reviewed_by and has_reviewed_by_name and has_reviewed_at:
        log_test("E3: Verify reviewedBy fields set", True, f"reviewedBy={student_video.get('reviewedBy')}, reviewedByName={student_video.get('reviewedByName')}")
    else:
        log_test("E3: Verify reviewedBy fields set", False, f"reviewedBy={has_reviewed_by}, reviewedByName={has_reviewed_by_name}, reviewedAt={has_reviewed_at}")

def test_teachers_can_see_student_submissions(test_data, admin_token):
    """Test F: Teachers can see student submissions"""
    print("\n" + "="*80)
    print("TEST F: Teachers can see student submissions")
    print("="*80)
    
    teacher_token = test_data.get("teacher_token")
    student_token = test_data.get("student_token")
    student_id = test_data.get("student_id")
    teacher_id = test_data.get("teacher_id")
    student_video_id = test_data.get("student_video_id")
    teacher_video_id = test_data.get("teacher_video_id")
    
    if not all([teacher_token, student_token, student_id, teacher_id]):
        log_test("F0: Prerequisites", False, "Missing required tokens/IDs")
        return
    
    timestamp = int(time.time())
    
    # Create student-B and upload a video
    student_b_email = f"phase7-student-F-{timestamp}@example.com"
    student_b_result = signup_user("Phase 7 Student F", student_b_email, "Test1234")
    
    if not student_b_result["success"]:
        log_test("F0: Create student-B", False, f"Signup failed: {student_b_result.get('error')}")
        return
    
    student_b_token = student_b_result["token"]
    student_b_id = student_b_result["user"]["id"]
    
    video_bytes_b = create_test_video_bytes(size_kb=1, unique_marker=f"student-b-video-{timestamp}")
    upload_b_result = upload_video(student_b_token, video_bytes_b, "Student B Video", "Test", "workshop")
    
    if not upload_b_result["success"]:
        log_test("F0: Student-B upload video", False, f"Upload failed: {upload_b_result.get('error')}")
        return
    
    student_b_video_id = upload_b_result["data"]["video"]["id"]
    
    # F1: Login as teacher, GET /api/videos → result must include videos uploaded by student-A AND student-B AND teacher's own upload
    teacher_videos_result = get_videos(teacher_token)
    
    if not teacher_videos_result["success"]:
        log_test("F1: Teacher GET /api/videos", False, f"Failed: {teacher_videos_result.get('error')}")
        return
    
    teacher_videos = teacher_videos_result["data"]["items"]
    teacher_video_ids = [v["id"] for v in teacher_videos]
    
    has_student_a_video = student_video_id in teacher_video_ids
    has_student_b_video = student_b_video_id in teacher_video_ids
    has_teacher_video = teacher_video_id in teacher_video_ids
    
    if has_student_a_video and has_student_b_video and has_teacher_video:
        log_test("F1: Teacher sees student-A, student-B, and own videos", True, f"Found {len(teacher_videos)} videos")
    else:
        log_test("F1: Teacher sees student-A, student-B, and own videos", False, 
                f"student-A: {has_student_a_video}, student-B: {has_student_b_video}, teacher: {has_teacher_video}")
    
    # F2: Login as student-A, GET /api/videos → must include ONLY student-A's own uploads
    student_videos_result = get_videos(student_token)
    
    if not student_videos_result["success"]:
        log_test("F2: Student-A GET /api/videos", False, f"Failed: {student_videos_result.get('error')}")
        return
    
    student_videos = student_videos_result["data"]["items"]
    student_video_ids = [v["id"] for v in student_videos]
    
    has_own_video = student_video_id in student_video_ids
    has_student_b_video_in_list = student_b_video_id in student_video_ids
    has_teacher_video_in_list = teacher_video_id in student_video_ids
    
    if has_own_video and not has_student_b_video_in_list and not has_teacher_video_in_list:
        log_test("F2: Student-A sees only own videos", True, f"Found {len(student_videos)} video(s)")
    else:
        log_test("F2: Student-A sees only own videos", False, 
                f"own: {has_own_video}, student-B: {has_student_b_video_in_list}, teacher: {has_teacher_video_in_list}")
    
    # F3: Login as super admin, GET /api/videos → must include all videos
    admin_videos_result = get_videos(admin_token)
    
    if not admin_videos_result["success"]:
        log_test("F3: Super admin GET /api/videos", False, f"Failed: {admin_videos_result.get('error')}")
        return
    
    admin_videos = admin_videos_result["data"]["items"]
    admin_video_ids = [v["id"] for v in admin_videos]
    
    has_all_videos = all(vid in admin_video_ids for vid in [student_video_id, student_b_video_id, teacher_video_id])
    
    if has_all_videos:
        log_test("F3: Super admin sees all videos", True, f"Found {len(admin_videos)} videos")
    else:
        log_test("F3: Super admin sees all videos", False, "Not all videos found")

def test_regression(admin_token):
    """Test G: Regression"""
    print("\n" + "="*80)
    print("TEST G: Regression")
    print("="*80)
    
    timestamp = int(time.time())
    
    # G1: POST /api/admin/users/role still updates roles correctly
    student_email = f"phase7-regression-{timestamp}@example.com"
    student_result = signup_user("Phase 7 Regression", student_email, "Test1234")
    
    if not student_result["success"]:
        log_test("G1: Create student for role change", False, f"Signup failed: {student_result.get('error')}")
        return
    
    student_id = student_result["user"]["id"]
    
    # Change role to teacher
    role_change_result = change_user_role(admin_token, student_id, "teacher")
    
    if not role_change_result["success"]:
        log_test("G1: POST /api/admin/users/role (student→teacher)", False, f"Failed: {role_change_result.get('error')}")
    else:
        log_test("G1: POST /api/admin/users/role (student→teacher)", True, "Role changed successfully")
    
    # Verify role changed
    admin_users_result = get_admin_users(admin_token)
    
    if admin_users_result["success"]:
        users = admin_users_result["data"]["items"]
        user = next((u for u in users if u["id"] == student_id), None)
        
        if user and user.get("role") == "teacher":
            log_test("G2: Verify role changed to teacher", True, f"Role: {user.get('role')}")
        else:
            log_test("G2: Verify role changed to teacher", False, f"Role: {user.get('role') if user else 'user not found'}")
    else:
        log_test("G2: Verify role changed to teacher", False, f"Failed: {admin_users_result.get('error')}")
    
    # G2: Existing GET /api/admin/users still returns users with their current role
    if admin_users_result["success"]:
        users = admin_users_result["data"]["items"]
        if len(users) > 0:
            log_test("G3: GET /api/admin/users returns users", True, f"Found {len(users)} users")
        else:
            log_test("G3: GET /api/admin/users returns users", False, "No users found")
    else:
        log_test("G3: GET /api/admin/users returns users", False, f"Failed: {admin_users_result.get('error')}")
    
    # G3: Existing private chat endpoints still work (one quick send/read)
    # Create two students for chat test
    student_chat_1_email = f"phase7-chat-1-{timestamp}@example.com"
    student_chat_1_result = signup_user("Phase 7 Chat 1", student_chat_1_email, "Test1234")
    
    if not student_chat_1_result["success"]:
        log_test("G4: Create student for chat test", False, f"Signup failed: {student_chat_1_result.get('error')}")
        return
    
    student_chat_1_token = student_chat_1_result["token"]
    student_chat_1_id = student_chat_1_result["user"]["id"]
    
    # Create teacher for chat
    teacher_chat_email = f"phase7-chat-teacher-{timestamp}@example.com"
    teacher_chat_result = create_user_admin(admin_token, "Phase 7 Chat Teacher", teacher_chat_email, "Test1234", "teacher")
    
    if not teacher_chat_result["success"]:
        log_test("G4: Create teacher for chat test", False, f"Failed: {teacher_chat_result.get('error')}")
        return
    
    teacher_chat_id = teacher_chat_result["data"]["user"]["id"]
    
    # Login teacher
    teacher_chat_login = login_user(teacher_chat_email, "Test1234")
    
    if not teacher_chat_login["success"]:
        log_test("G4: Login teacher for chat test", False, f"Login failed: {teacher_chat_login.get('error')}")
        return
    
    teacher_chat_token = teacher_chat_login["token"]
    
    # Send message from student to teacher
    send_result = send_message(student_chat_1_token, teacher_chat_id, "Hello teacher from regression test")
    
    if not send_result["success"]:
        log_test("G4: Send message (student→teacher)", False, f"Failed: {send_result.get('error')}")
    else:
        log_test("G4: Send message (student→teacher)", True, "Message sent successfully")
    
    # Read message as teacher
    time.sleep(1)
    read_result = get_thread(teacher_chat_token, student_chat_1_id)
    
    if not read_result["success"]:
        log_test("G5: Read message (teacher)", False, f"Failed: {read_result.get('error')}")
    else:
        messages = read_result["data"]["messages"]
        has_message = any("Hello teacher from regression test" in m.get("text", "") for m in messages)
        
        if has_message:
            log_test("G5: Read message (teacher)", True, f"Found {len(messages)} message(s)")
        else:
            log_test("G5: Read message (teacher)", False, "Message not found")

# ============================================================================
# MAIN
# ============================================================================

def main():
    print("\n" + "="*80)
    print("PHASE 7 BACKEND TESTING - MØMÉ PLATFORM")
    print("="*80)
    print(f"Base URL: {BASE_URL}")
    print(f"Super Admin: {SUPER_ADMIN_EMAIL}")
    print("="*80)
    
    # Login as super admin
    print("\nLogging in as super admin...")
    admin_login = login_user(SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD)
    
    if not admin_login["success"]:
        print(f"❌ FATAL: Super admin login failed: {admin_login.get('error')}")
        return
    
    admin_token = admin_login["token"]
    print(f"✅ Super admin logged in")
    
    # Run test suites
    test_data = test_students_only_login_bonus(admin_token)
    video_data = test_students_only_video_submission_xp(test_data, admin_token)
    test_data.update(video_data)
    test_xp_award_gated_to_students(test_data, admin_token)
    test_group_xp_only_credits_students(test_data, admin_token)
    test_teacher_can_update_video_status(test_data, admin_token)
    test_teachers_can_see_student_submissions(test_data, admin_token)
    test_regression(admin_token)
    
    # Print summary
    print("\n" + "="*80)
    print("TEST SUMMARY")
    print("="*80)
    print(f"Total Tests: {test_results['passed'] + test_results['failed']}")
    print(f"✅ Passed: {test_results['passed']}")
    print(f"❌ Failed: {test_results['failed']}")
    
    if test_results['failed'] > 0:
        print("\nFailed Tests:")
        for test in test_results['tests']:
            if not test['passed']:
                print(f"  - {test['name']}")
                if test['details']:
                    print(f"    {test['details']}")
    
    print("="*80)
    
    # Exit with appropriate code
    exit(0 if test_results['failed'] == 0 else 1)

if __name__ == "__main__":
    main()
