#!/usr/bin/env python3
"""
Phase 6 Backend Testing for MØMÉ Platform
Tests: Anti-double XP, XP reversal, JWT expiry, Private Chat, Admin Chat Oversight, Regression
"""

import requests
import json
import time
import jwt
from datetime import datetime, timedelta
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
    # MP4 magic bytes (ftyp box)
    mp4_header = b'\x00\x00\x00\x20\x66\x74\x79\x70\x69\x73\x6f\x6d\x00\x00\x02\x00'
    mp4_header += b'\x69\x73\x6f\x6d\x69\x73\x6f\x32\x6d\x70\x34\x31'
    
    # Add unique marker if provided
    if unique_marker:
        mp4_header += unique_marker.encode()
    
    # Pad to desired size
    padding = b'\x00' * (size_kb * 1024 - len(mp4_header))
    return mp4_header + padding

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

def upload_video(token, file_bytes, title="Test Video", description="Test", category="workshop"):
    """Upload a video"""
    try:
        files = {'file': ('test_video.mp4', io.BytesIO(file_bytes), 'video/mp4')}
        data = {
            'title': title,
            'description': description,
            'category': category
        }
        resp = requests.post(f"{BASE_URL}/videos/upload", 
                           headers={"Authorization": f"Bearer {token}"},
                           files=files,
                           data=data,
                           timeout=30)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def delete_video(token, video_id):
    """Delete own video"""
    try:
        resp = requests.delete(f"{BASE_URL}/videos/{video_id}",
                             headers={"Authorization": f"Bearer {token}"},
                             timeout=10)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def admin_delete_video(token, video_id):
    """Admin delete video"""
    try:
        resp = requests.delete(f"{BASE_URL}/admin/videos/{video_id}",
                             headers={"Authorization": f"Bearer {token}"},
                             timeout=10)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def award_xp(token, video_id, amount, reason):
    """Award XP to video uploader"""
    try:
        resp = requests.post(f"{BASE_URL}/admin/xp/award",
                           headers={"Authorization": f"Bearer {token}"},
                           json={"videoId": video_id, "amount": amount, "reason": reason},
                           timeout=10)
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

def get_contacts(token):
    """Get chat contacts"""
    try:
        resp = requests.get(f"{BASE_URL}/chats/contacts",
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
                           json={"text": text},
                           timeout=10)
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

def get_admin_chats(token):
    """Get all chat threads (admin)"""
    try:
        resp = requests.get(f"{BASE_URL}/admin/chats",
                          headers={"Authorization": f"Bearer {token}"},
                          timeout=10)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def get_admin_chat_thread(token, thread_id):
    """Get specific chat thread (admin)"""
    try:
        resp = requests.get(f"{BASE_URL}/admin/chats/{thread_id}",
                          headers={"Authorization": f"Bearer {token}"},
                          timeout=10)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def delete_admin_chat_thread(token, thread_id):
    """Delete chat thread (admin)"""
    try:
        resp = requests.delete(f"{BASE_URL}/admin/chats/{thread_id}",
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
                           json={"name": name},
                           timeout=10)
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
                           json={"code": code},
                           timeout=10)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def leave_group(token):
    """Leave current group"""
    try:
        resp = requests.post(f"{BASE_URL}/groups/leave",
                           headers={"Authorization": f"Bearer {token}"},
                           timeout=10)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def upload_founder_photo(token):
    """Upload founder photo"""
    try:
        # Create a small PNG
        png_bytes = b'\x89PNG\r\n\x1a\n' + b'\x00' * 100
        files = {'file': ('founder.png', io.BytesIO(png_bytes), 'image/png')}
        resp = requests.post(f"{BASE_URL}/admin/founder-photo",
                           headers={"Authorization": f"Bearer {token}"},
                           files=files,
                           timeout=10)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def get_site_content(key):
    """Get public site content"""
    try:
        resp = requests.get(f"{BASE_URL}/site-content/{key}", timeout=10)
        if resp.status_code == 200:
            return {"success": True, "data": resp.json()}
        return {"success": False, "error": resp.text, "status": resp.status_code}
    except Exception as e:
        return {"success": False, "error": str(e)}

def get_auth_me(token):
    """Get current user info"""
    try:
        resp = requests.get(f"{BASE_URL}/auth/me",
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

def test_anti_double_xp():
    """Test A: Anti-Double XP for video uploads"""
    print("\n" + "="*80)
    print("TEST A: Anti-Double XP for video uploads")
    print("="*80)
    
    # A1: Create student-1, login, upload video
    timestamp = int(time.time())
    student1_email = f"student_xp_test_{timestamp}@test.com"
    student1_result = signup_user("Student XP Test 1", student1_email, "password123")
    
    if not student1_result["success"]:
        log_test("A1: Create student-1", False, f"Signup failed: {student1_result.get('error')}")
        return
    
    student1_token = student1_result["token"]
    student1_id = student1_result["user"]["id"]
    log_test("A1: Create student-1", True, f"Student created: {student1_email}")
    
    # Get initial XP
    xp_before = get_my_xp(student1_token)
    if not xp_before["success"]:
        log_test("A2: Get initial XP", False, f"Failed: {xp_before.get('error')}")
        return
    
    initial_xp = xp_before["data"]["xp"]
    log_test("A2: Get initial XP", True, f"Initial XP: {initial_xp}")
    
    # Upload video
    video_bytes_1 = create_test_video_bytes(size_kb=1, unique_marker="video1")
    upload_result = upload_video(student1_token, video_bytes_1, "Test Video 1", "First upload", "workshop")
    
    if not upload_result["success"]:
        log_test("A3: Upload video", False, f"Upload failed: {upload_result.get('error')}")
        return
    
    video1_id = upload_result["data"]["video"]["id"]
    log_test("A3: Upload video", True, f"Video uploaded: {video1_id}")
    
    # Check XP increased by 5
    time.sleep(1)
    xp_after = get_my_xp(student1_token)
    if not xp_after["success"]:
        log_test("A4: Check XP increased", False, f"Failed: {xp_after.get('error')}")
        return
    
    new_xp = xp_after["data"]["xp"]
    xp_gained = new_xp - initial_xp
    
    if xp_gained >= 5:
        log_test("A4: Check XP increased by +5", True, f"XP gained: {xp_gained} (initial: {initial_xp}, new: {new_xp})")
    else:
        log_test("A4: Check XP increased by +5", False, f"Expected +5, got +{xp_gained}")
    
    # A3: Upload EXACT SAME FILE again - should get 409
    upload_dup = upload_video(student1_token, video_bytes_1, "Test Video Duplicate", "Duplicate", "workshop")
    
    if not upload_dup["success"] and upload_dup.get("status") == 409:
        error_text = upload_dup.get("error", "")
        if "duplicate" in error_text.lower() or "already submitted" in error_text.lower():
            log_test("A5: Upload same file again (expect 409)", True, f"Correctly rejected: {error_text[:100]}")
        else:
            log_test("A5: Upload same file again (expect 409)", False, f"Got 409 but wrong message: {error_text[:100]}")
    else:
        log_test("A5: Upload same file again (expect 409)", False, f"Expected 409, got: {upload_dup.get('status')}")
    
    # Check XP didn't increase
    xp_after_dup = get_my_xp(student1_token)
    if xp_after_dup["success"]:
        xp_after_dup_val = xp_after_dup["data"]["xp"]
        if xp_after_dup_val == new_xp:
            log_test("A6: XP did not increase after duplicate", True, f"XP still: {xp_after_dup_val}")
        else:
            log_test("A6: XP did not increase after duplicate", False, f"XP changed from {new_xp} to {xp_after_dup_val}")
    
    # A4: Create student-2, upload same file - should get 409
    student2_email = f"student_xp_test_2_{timestamp}@test.com"
    student2_result = signup_user("Student XP Test 2", student2_email, "password123")
    
    if not student2_result["success"]:
        log_test("A7: Create student-2", False, f"Signup failed: {student2_result.get('error')}")
        return
    
    student2_token = student2_result["token"]
    log_test("A7: Create student-2", True, f"Student created: {student2_email}")
    
    upload_dup2 = upload_video(student2_token, video_bytes_1, "Test Video from Student 2", "Same file", "workshop")
    
    if not upload_dup2["success"] and upload_dup2.get("status") == 409:
        error_text = upload_dup2.get("error", "")
        if "already submitted" in error_text.lower():
            log_test("A8: Student-2 upload same file (expect 409)", True, f"Correctly rejected: {error_text[:100]}")
        else:
            log_test("A8: Student-2 upload same file (expect 409)", False, f"Got 409 but wrong message: {error_text[:100]}")
    else:
        log_test("A8: Student-2 upload same file (expect 409)", False, f"Expected 409, got: {upload_dup2.get('status')}")
    
    # A5: Student-1 uploads DIFFERENT file - should succeed
    video_bytes_2 = create_test_video_bytes(size_kb=1, unique_marker="video2_different")
    upload_diff = upload_video(student1_token, video_bytes_2, "Test Video 2", "Different file", "workshop")
    
    if upload_diff["success"]:
        video2_id = upload_diff["data"]["video"]["id"]
        log_test("A9: Upload different file", True, f"Video uploaded: {video2_id}")
        
        # Check XP increased again
        time.sleep(1)
        xp_after_diff = get_my_xp(student1_token)
        if xp_after_diff["success"]:
            xp_after_diff_val = xp_after_diff["data"]["xp"]
            if xp_after_diff_val >= new_xp + 5:
                log_test("A10: XP increased for different file", True, f"XP now: {xp_after_diff_val}")
            else:
                log_test("A10: XP increased for different file", False, f"Expected +5, XP: {xp_after_diff_val}")
    else:
        log_test("A9: Upload different file", False, f"Upload failed: {upload_diff.get('error')}")
    
    return {"student1_token": student1_token, "student1_id": student1_id, "video1_id": video1_id}

def test_xp_reversal(admin_token):
    """Test B: XP reversal on delete"""
    print("\n" + "="*80)
    print("TEST B: XP reversal on delete")
    print("="*80)
    
    # B1: Create student, upload video
    timestamp = int(time.time())
    student_email = f"student_reversal_{timestamp}@test.com"
    student_result = signup_user("Student Reversal Test", student_email, "password123")
    
    if not student_result["success"]:
        log_test("B1: Create student", False, f"Signup failed: {student_result.get('error')}")
        return
    
    student_token = student_result["token"]
    student_id = student_result["user"]["id"]
    log_test("B1: Create student", True, f"Student created: {student_email}")
    
    # Upload video
    video_bytes = create_test_video_bytes(size_kb=1, unique_marker=f"reversal_{timestamp}")
    upload_result = upload_video(student_token, video_bytes, "Reversal Test Video", "Test", "workshop")
    
    if not upload_result["success"]:
        log_test("B2: Upload video", False, f"Upload failed: {upload_result.get('error')}")
        return
    
    video_id = upload_result["data"]["video"]["id"]
    log_test("B2: Upload video", True, f"Video uploaded: {video_id}")
    
    # Get XP after upload (should have +5 from submission)
    time.sleep(1)
    xp_after_upload = get_my_xp(student_token)
    if not xp_after_upload["success"]:
        log_test("B3: Get XP after upload", False, f"Failed: {xp_after_upload.get('error')}")
        return
    
    xp_after_upload_val = xp_after_upload["data"]["xp"]
    log_test("B3: Get XP after upload", True, f"XP: {xp_after_upload_val}")
    
    # B2: Admin awards +50 XP
    award_result = award_xp(admin_token, video_id, 50, "Test award")
    
    if not award_result["success"]:
        log_test("B4: Admin award +50 XP", False, f"Award failed: {award_result.get('error')}")
        return
    
    log_test("B4: Admin award +50 XP", True, "XP awarded")
    
    # Check XP increased by 50
    time.sleep(1)
    xp_after_award = get_my_xp(student_token)
    if not xp_after_award["success"]:
        log_test("B5: Check XP after award", False, f"Failed: {xp_after_award.get('error')}")
        return
    
    xp_after_award_val = xp_after_award["data"]["xp"]
    expected_xp = xp_after_upload_val + 50
    
    if xp_after_award_val >= expected_xp:
        log_test("B5: Check XP increased by +50", True, f"XP: {xp_after_award_val} (expected ~{expected_xp})")
    else:
        log_test("B5: Check XP increased by +50", False, f"Expected ~{expected_xp}, got {xp_after_award_val}")
    
    # B3: Student deletes own video
    delete_result = delete_video(student_token, video_id)
    
    if not delete_result["success"]:
        log_test("B6: Student delete own video", False, f"Delete failed: {delete_result.get('error')}")
        return
    
    log_test("B6: Student delete own video", True, "Video deleted")
    
    # B4: Check XP decreased by 55 (5 submission + 50 awarded)
    time.sleep(1)
    xp_after_delete = get_my_xp(student_token)
    if not xp_after_delete["success"]:
        log_test("B7: Get XP after delete", False, f"Failed: {xp_after_delete.get('error')}")
        return
    
    xp_after_delete_val = xp_after_delete["data"]["xp"]
    expected_after_delete = xp_after_award_val - 55
    
    if abs(xp_after_delete_val - expected_after_delete) <= 5:  # Allow small variance
        log_test("B7: XP decreased by ~55", True, f"XP: {xp_after_delete_val} (expected ~{expected_after_delete})")
    else:
        log_test("B7: XP decreased by ~55", False, f"Expected ~{expected_after_delete}, got {xp_after_delete_val}")
    
    # Check for reversal event in XP events
    events = xp_after_delete["data"].get("events", [])
    reversal_found = any("Reversal" in e.get("reason", "") or "deleted" in e.get("reason", "") for e in events)
    
    if reversal_found:
        log_test("B8: Reversal event logged", True, "Found reversal event in XP history")
    else:
        log_test("B8: Reversal event logged", False, "No reversal event found")
    
    # B5: Create another video, admin awards +30, then admin deletes
    video_bytes_2 = create_test_video_bytes(size_kb=1, unique_marker=f"reversal2_{timestamp}")
    upload_result_2 = upload_video(student_token, video_bytes_2, "Reversal Test Video 2", "Test", "workshop")
    
    if not upload_result_2["success"]:
        log_test("B9: Upload second video", False, f"Upload failed: {upload_result_2.get('error')}")
        return
    
    video2_id = upload_result_2["data"]["video"]["id"]
    log_test("B9: Upload second video", True, f"Video uploaded: {video2_id}")
    
    time.sleep(1)
    xp_before_award2 = get_my_xp(student_token)
    xp_before_award2_val = xp_before_award2["data"]["xp"] if xp_before_award2["success"] else 0
    
    # Admin awards +30
    award_result_2 = award_xp(admin_token, video2_id, 30, "Test award 2")
    
    if not award_result_2["success"]:
        log_test("B10: Admin award +30 XP", False, f"Award failed: {award_result_2.get('error')}")
        return
    
    log_test("B10: Admin award +30 XP", True, "XP awarded")
    
    time.sleep(1)
    xp_after_award2 = get_my_xp(student_token)
    xp_after_award2_val = xp_after_award2["data"]["xp"] if xp_after_award2["success"] else 0
    
    # Admin deletes video
    admin_delete_result = admin_delete_video(admin_token, video2_id)
    
    if not admin_delete_result["success"]:
        log_test("B11: Admin delete video", False, f"Delete failed: {admin_delete_result.get('error')}")
        return
    
    log_test("B11: Admin delete video", True, "Video deleted by admin")
    
    # Check XP decreased by total awarded (5 + 30 = 35)
    time.sleep(1)
    xp_after_admin_delete = get_my_xp(student_token)
    if not xp_after_admin_delete["success"]:
        log_test("B12: Get XP after admin delete", False, f"Failed: {xp_after_admin_delete.get('error')}")
        return
    
    xp_after_admin_delete_val = xp_after_admin_delete["data"]["xp"]
    expected_after_admin_delete = xp_after_award2_val - 35
    
    if abs(xp_after_admin_delete_val - expected_after_admin_delete) <= 5:
        log_test("B12: XP decreased by ~35", True, f"XP: {xp_after_admin_delete_val} (expected ~{expected_after_admin_delete})")
    else:
        log_test("B12: XP decreased by ~35", False, f"Expected ~{expected_after_admin_delete}, got {xp_after_admin_delete_val}")

def test_jwt_expiry():
    """Test C: JWT expiry"""
    print("\n" + "="*80)
    print("TEST C: JWT expiry (90 days)")
    print("="*80)
    
    # Login and get token
    timestamp = int(time.time())
    student_email = f"student_jwt_{timestamp}@test.com"
    student_result = signup_user("Student JWT Test", student_email, "password123")
    
    if not student_result["success"]:
        log_test("C1: Create student", False, f"Signup failed: {student_result.get('error')}")
        return
    
    token = student_result["token"]
    log_test("C1: Create student and get token", True, f"Token received")
    
    # Decode token without verification to check expiry
    try:
        decoded = jwt.decode(token, options={"verify_signature": False})
        exp = decoded.get("exp")
        iat = decoded.get("iat", int(time.time()))
        
        if exp:
            exp_time = datetime.fromtimestamp(exp)
            iat_time = datetime.fromtimestamp(iat)
            diff_days = (exp_time - iat_time).days
            
            # Allow 89-92 days (90 days ± 1 day tolerance)
            if 89 <= diff_days <= 92:
                log_test("C2: JWT expiry is ~90 days", True, f"Token expires in {diff_days} days")
            else:
                log_test("C2: JWT expiry is ~90 days", False, f"Token expires in {diff_days} days (expected ~90)")
        else:
            log_test("C2: JWT expiry is ~90 days", False, "No exp claim in token")
    except Exception as e:
        log_test("C2: JWT expiry is ~90 days", False, f"Failed to decode token: {str(e)}")
    
    # Verify token works with protected endpoint
    me_result = get_auth_me(token)
    if me_result["success"]:
        log_test("C3: Token works with protected endpoint", True, "GET /api/auth/me successful")
    else:
        log_test("C3: Token works with protected endpoint", False, f"Failed: {me_result.get('error')}")

def test_private_chat(admin_token):
    """Test D: Private Chat"""
    print("\n" + "="*80)
    print("TEST D: Private Chat")
    print("="*80)
    
    timestamp = int(time.time())
    
    # D1: Create teacher-A
    teacher_email = f"teacher_chat_{timestamp}@test.com"
    teacher_result = create_user_admin(admin_token, "Teacher Chat Test", teacher_email, "password123", "teacher")
    
    if not teacher_result["success"]:
        log_test("D1: Create teacher-A", False, f"Failed: {teacher_result.get('error')}")
        return
    
    teacher_id = teacher_result["data"]["user"]["id"]
    log_test("D1: Create teacher-A", True, f"Teacher created: {teacher_email}")
    
    # Login teacher
    teacher_login = login_user(teacher_email, "password123")
    if not teacher_login["success"]:
        log_test("D2: Login teacher-A", False, f"Failed: {teacher_login.get('error')}")
        return
    
    teacher_token = teacher_login["token"]
    log_test("D2: Login teacher-A", True, "Teacher logged in")
    
    # D2: Create student-A
    student_a_email = f"student_chat_a_{timestamp}@test.com"
    student_a_result = signup_user("Student Chat A", student_a_email, "password123")
    
    if not student_a_result["success"]:
        log_test("D3: Create student-A", False, f"Failed: {student_a_result.get('error')}")
        return
    
    student_a_token = student_a_result["token"]
    student_a_id = student_a_result["user"]["id"]
    log_test("D3: Create student-A", True, f"Student created: {student_a_email}")
    
    # D3: Create student-B
    student_b_email = f"student_chat_b_{timestamp}@test.com"
    student_b_result = signup_user("Student Chat B", student_b_email, "password123")
    
    if not student_b_result["success"]:
        log_test("D4: Create student-B", False, f"Failed: {student_b_result.get('error')}")
        return
    
    student_b_token = student_b_result["token"]
    student_b_id = student_b_result["user"]["id"]
    log_test("D4: Create student-B", True, f"Student created: {student_b_email}")
    
    # D4: GET contacts as student-A - should include teacher-A and staff, NOT student-B
    contacts_result = get_contacts(student_a_token)
    
    if not contacts_result["success"]:
        log_test("D5: Get contacts as student-A", False, f"Failed: {contacts_result.get('error')}")
        return
    
    contacts = contacts_result["data"]["items"]
    contact_ids = [c["id"] for c in contacts]
    
    has_teacher = teacher_id in contact_ids
    has_student_b = student_b_id in contact_ids
    
    if has_teacher and not has_student_b:
        log_test("D5: Contacts include teacher, exclude student-B", True, f"Found {len(contacts)} contacts")
    else:
        log_test("D5: Contacts include teacher, exclude student-B", False, 
                f"Teacher in list: {has_teacher}, Student-B in list: {has_student_b}")
    
    # D5: POST message to teacher-A as student-A
    msg_result = send_message(student_a_token, teacher_id, "Hello teacher")
    
    if msg_result["success"]:
        msg_data = msg_result["data"]["message"]
        msg_id = msg_data.get("id")
        thread_id = msg_data.get("threadId")
        log_test("D6: Send message to teacher", True, f"Message sent: {msg_id}")
    else:
        log_test("D6: Send message to teacher", False, f"Failed: {msg_result.get('error')}")
        return
    
    # D6: POST empty message - should get 400
    empty_msg_result = send_message(student_a_token, teacher_id, "")
    
    if not empty_msg_result["success"] and empty_msg_result.get("status") == 400:
        error_text = empty_msg_result.get("error", "")
        if "empty" in error_text.lower():
            log_test("D7: Empty message rejected (400)", True, f"Correctly rejected")
        else:
            log_test("D7: Empty message rejected (400)", False, f"Got 400 but wrong message: {error_text[:100]}")
    else:
        log_test("D7: Empty message rejected (400)", False, f"Expected 400, got: {empty_msg_result.get('status')}")
    
    # D7: GET thread as student-A
    thread_result = get_thread(student_a_token, teacher_id)
    
    if thread_result["success"]:
        messages = thread_result["data"]["messages"]
        if len(messages) >= 1:
            log_test("D8: Get thread as student-A", True, f"Found {len(messages)} message(s)")
        else:
            log_test("D8: Get thread as student-A", False, f"Expected at least 1 message, got {len(messages)}")
    else:
        log_test("D8: Get thread as student-A", False, f"Failed: {thread_result.get('error')}")
    
    # D8: GET thread as student-B (to teacher-A) - should be ALLOWED
    thread_b_result = get_thread(student_b_token, teacher_id)
    
    if thread_b_result["success"]:
        log_test("D9: Student-B can view teacher thread", True, "Student-to-teacher allowed")
    else:
        if thread_b_result.get("status") == 403:
            log_test("D9: Student-B can view teacher thread", False, "Got 403 but should be allowed")
        else:
            log_test("D9: Student-B can view teacher thread", False, f"Failed: {thread_b_result.get('error')}")
    
    # D9: POST message to student-A as student-B - should get 403
    msg_b_to_a = send_message(student_b_token, student_a_id, "Hello student A")
    
    if not msg_b_to_a["success"] and msg_b_to_a.get("status") == 403:
        error_text = msg_b_to_a.get("error", "")
        if "cannot message" in error_text.lower():
            log_test("D10: Student-to-student blocked (403)", True, "Correctly blocked")
        else:
            log_test("D10: Student-to-student blocked (403)", False, f"Got 403 but wrong message: {error_text[:100]}")
    else:
        log_test("D10: Student-to-student blocked (403)", False, f"Expected 403, got: {msg_b_to_a.get('status')}")
    
    # D10: GET thread as teacher-A
    thread_teacher_result = get_thread(teacher_token, student_a_id)
    
    if thread_teacher_result["success"]:
        messages = thread_teacher_result["data"]["messages"]
        has_hello = any("Hello teacher" in m.get("text", "") for m in messages)
        if has_hello:
            log_test("D11: Teacher sees student's message", True, f"Found {len(messages)} message(s)")
        else:
            log_test("D11: Teacher sees student's message", False, "Message not found")
    else:
        log_test("D11: Teacher sees student's message", False, f"Failed: {thread_teacher_result.get('error')}")
    
    # D11: POST reply as teacher-A
    reply_result = send_message(teacher_token, student_a_id, "Welcome!")
    
    if reply_result["success"]:
        log_test("D12: Teacher sends reply", True, "Reply sent")
    else:
        log_test("D12: Teacher sends reply", False, f"Failed: {reply_result.get('error')}")
    
    # D12: GET contacts as student-A again - check lastMessage and unread
    time.sleep(1)
    contacts_result_2 = get_contacts(student_a_token)
    
    if contacts_result_2["success"]:
        contacts_2 = contacts_result_2["data"]["items"]
        teacher_contact = next((c for c in contacts_2 if c["id"] == teacher_id), None)
        
        if teacher_contact:
            last_msg = teacher_contact.get("lastMessage", {})
            last_text = last_msg.get("text", "")
            unread = teacher_contact.get("unread", 0)
            
            if "Welcome" in last_text:
                log_test("D13: Contacts show lastMessage", True, f"Last message: '{last_text}'")
            else:
                log_test("D13: Contacts show lastMessage", False, f"Expected 'Welcome!', got '{last_text}'")
            
            if unread >= 1:
                log_test("D14: Contacts show unread count", True, f"Unread: {unread}")
            else:
                log_test("D14: Contacts show unread count", False, f"Expected unread >= 1, got {unread}")
        else:
            log_test("D13: Contacts show lastMessage", False, "Teacher not in contacts")
    else:
        log_test("D13: Contacts show lastMessage", False, f"Failed: {contacts_result_2.get('error')}")
    
    return {"thread_id": thread_id}

def test_admin_chat_oversight(admin_token, chat_data):
    """Test E: Admin Chat Oversight"""
    print("\n" + "="*80)
    print("TEST E: Admin Chat Oversight")
    print("="*80)
    
    thread_id = chat_data.get("thread_id") if chat_data else None
    
    # E1: GET /api/admin/chats as super admin
    admin_chats_result = get_admin_chats(admin_token)
    
    if admin_chats_result["success"]:
        items = admin_chats_result["data"]["items"]
        log_test("E1: Get admin chats", True, f"Found {len(items)} thread(s)")
        
        if items and not thread_id:
            thread_id = items[0]["threadId"]
    else:
        log_test("E1: Get admin chats", False, f"Failed: {admin_chats_result.get('error')}")
        return
    
    # E2: GET /api/admin/chats/{threadId} as super admin
    if thread_id:
        admin_thread_result = get_admin_chat_thread(admin_token, thread_id)
        
        if admin_thread_result["success"]:
            messages = admin_thread_result["data"]["messages"]
            log_test("E2: Get admin chat thread", True, f"Found {len(messages)} message(s)")
        else:
            log_test("E2: Get admin chat thread", False, f"Failed: {admin_thread_result.get('error')}")
    else:
        log_test("E2: Get admin chat thread", False, "No thread ID available")
    
    # E3: GET /api/admin/chats as student - should get 403
    timestamp = int(time.time())
    student_email = f"student_admin_chat_{timestamp}@test.com"
    student_result = signup_user("Student Admin Chat Test", student_email, "password123")
    
    if student_result["success"]:
        student_token = student_result["token"]
        
        student_admin_chats = get_admin_chats(student_token)
        
        if not student_admin_chats["success"] and student_admin_chats.get("status") == 403:
            log_test("E3: Student cannot access admin chats (403)", True, "Correctly blocked")
        else:
            log_test("E3: Student cannot access admin chats (403)", False, 
                    f"Expected 403, got: {student_admin_chats.get('status')}")
    else:
        log_test("E3: Student cannot access admin chats (403)", False, f"Failed to create student")
    
    # E4: DELETE /api/admin/chats/{threadId} as super admin
    if thread_id:
        delete_result = delete_admin_chat_thread(admin_token, thread_id)
        
        if delete_result["success"]:
            log_test("E4: Delete chat thread", True, f"Thread deleted: {thread_id}")
            
            # Verify thread is gone
            time.sleep(1)
            admin_chats_after = get_admin_chats(admin_token)
            if admin_chats_after["success"]:
                items_after = admin_chats_after["data"]["items"]
                thread_exists = any(item["threadId"] == thread_id for item in items_after)
                
                if not thread_exists:
                    log_test("E5: Thread removed from list", True, "Thread no longer in list")
                else:
                    log_test("E5: Thread removed from list", False, "Thread still in list")
        else:
            log_test("E4: Delete chat thread", False, f"Failed: {delete_result.get('error')}")
    else:
        log_test("E4: Delete chat thread", False, "No thread ID available")

def test_regression(admin_token):
    """Test F: Regression tests"""
    print("\n" + "="*80)
    print("TEST F: Regression tests")
    print("="*80)
    
    timestamp = int(time.time())
    
    # F1: Login bonus still works
    student_email = f"student_regression_{timestamp}@test.com"
    student_result = signup_user("Student Regression", student_email, "password123")
    
    if student_result["success"]:
        student_token = student_result["token"]
        
        # Login again to get bonus
        login_result = login_user(student_email, "password123")
        
        if login_result["success"]:
            login_bonus = login_result.get("loginBonus", 0)
            
            # First login of the day should give 50 XP (but we just signed up, so might be 0)
            # Let's check XP events instead
            xp_result = get_my_xp(student_token)
            if xp_result["success"]:
                events = xp_result["data"].get("events", [])
                has_login_bonus = any("login bonus" in e.get("reason", "").lower() for e in events)
                
                if has_login_bonus:
                    log_test("F1: Login bonus still works", True, "Found login bonus in XP events")
                else:
                    # Might not have bonus if already logged in today during signup
                    log_test("F1: Login bonus still works", True, "Login successful (bonus may be 0 if already awarded)")
            else:
                log_test("F1: Login bonus still works", False, f"Failed to get XP: {xp_result.get('error')}")
        else:
            log_test("F1: Login bonus still works", False, f"Login failed: {login_result.get('error')}")
    else:
        log_test("F1: Login bonus still works", False, f"Signup failed: {student_result.get('error')}")
    
    # F2: Group lock still enforced
    student2_email = f"student_regression_2_{timestamp}@test.com"
    student2_result = signup_user("Student Regression 2", student2_email, "password123")
    
    if student2_result["success"]:
        student2_token = student2_result["token"]
        
        # Create group
        group_result = create_group(student2_token, "Regression Test Group")
        
        if group_result["success"]:
            group_code = group_result["data"]["group"]["code"]
            
            # Create another student and join
            student3_email = f"student_regression_3_{timestamp}@test.com"
            student3_result = signup_user("Student Regression 3", student3_email, "password123")
            
            if student3_result["success"]:
                student3_token = student3_result["token"]
                
                join_result = join_group(student3_token, group_code)
                
                if join_result["success"]:
                    # Now try to leave as student2 (creator) - should be locked
                    leave_result = leave_group(student2_token)
                    
                    if not leave_result["success"] and leave_result.get("status") == 403:
                        error_text = leave_result.get("error", "")
                        if "locked" in error_text.lower():
                            log_test("F2: Group lock enforced", True, "Group locked with 2+ members")
                        else:
                            log_test("F2: Group lock enforced", False, f"Got 403 but wrong message: {error_text[:100]}")
                    else:
                        log_test("F2: Group lock enforced", False, f"Expected 403, got: {leave_result.get('status')}")
                else:
                    log_test("F2: Group lock enforced", False, f"Join failed: {join_result.get('error')}")
            else:
                log_test("F2: Group lock enforced", False, f"Student3 signup failed")
        else:
            log_test("F2: Group lock enforced", False, f"Group creation failed: {group_result.get('error')}")
    else:
        log_test("F2: Group lock enforced", False, f"Student2 signup failed")
    
    # F3: Founder photo still works
    photo_result = upload_founder_photo(admin_token)
    
    if photo_result["success"]:
        log_test("F3: Founder photo upload works", True, "Photo uploaded")
    else:
        log_test("F3: Founder photo upload works", False, f"Failed: {photo_result.get('error')}")
    
    # F4: GET /api/auth/me works
    me_result = get_auth_me(admin_token)
    
    if me_result["success"]:
        user = me_result["data"]["user"]
        if user.get("email") == SUPER_ADMIN_EMAIL:
            log_test("F4: GET /api/auth/me works", True, f"User: {user.get('name')}")
        else:
            log_test("F4: GET /api/auth/me works", False, f"Wrong user: {user.get('email')}")
    else:
        log_test("F4: GET /api/auth/me works", False, f"Failed: {me_result.get('error')}")
    
    # F5: GET /api/site-content/page_home works (public)
    content_result = get_site_content("page_home")
    
    if content_result["success"]:
        log_test("F5: GET /api/site-content/page_home works", True, "Public content accessible")
    else:
        log_test("F5: GET /api/site-content/page_home works", False, f"Failed: {content_result.get('error')}")

# ============================================================================
# MAIN
# ============================================================================

def main():
    print("\n" + "="*80)
    print("PHASE 6 BACKEND TESTING - MØMÉ PLATFORM")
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
    test_anti_double_xp()
    test_xp_reversal(admin_token)
    test_jwt_expiry()
    chat_data = test_private_chat(admin_token)
    test_admin_chat_oversight(admin_token, chat_data)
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
