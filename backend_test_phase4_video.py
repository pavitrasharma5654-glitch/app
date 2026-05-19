#!/usr/bin/env python3
"""
Phase 4 Video Backend Testing for MØMÉ Platform
Tests all video upload, streaming, showcase, and management endpoints
"""

import requests
import json
import time
import subprocess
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

def create_test_video():
    """Create a small test video file"""
    try:
        # Create a small 100KB dummy video file
        subprocess.run(
            ["dd", "if=/dev/urandom", "of=/tmp/test.mp4", "bs=1024", "count=100"],
            capture_output=True,
            check=True
        )
        return "/tmp/test.mp4"
    except Exception as e:
        print(f"Error creating test video: {e}")
        return None

def test_phase4_video_endpoints():
    """Test all Phase 4 video endpoints"""
    
    print("\n" + "="*80)
    print("PHASE 4 VIDEO BACKEND TESTING - MØMÉ PLATFORM")
    print("="*80 + "\n")
    
    # ========== SETUP: Create test video file ==========
    print("\n[SETUP] Creating test video file")
    print("-" * 40)
    
    video_file_path = create_test_video()
    if not video_file_path:
        print("❌ Cannot proceed without test video file. Exiting.")
        return
    log_test("Create test video file", True, "100KB test.mp4 created")
    
    # ========== STEP 1: Super Admin Login ==========
    print("\n[1] Super Admin Login")
    print("-" * 40)
    
    admin_token = None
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
            log_test("Super admin login", True, f"Role: {admin_user.get('role')}, Token obtained")
            admin_headers = {"Authorization": f"Bearer {admin_token}"}
        else:
            log_test("Super admin login", False, f"Status {response.status_code}: {response.text}")
            print("\n❌ Cannot proceed without admin token. Exiting.")
            return
    except Exception as e:
        log_test("Super admin login", False, f"Exception: {str(e)}")
        print("\n❌ Cannot proceed without admin token. Exiting.")
        return
    
    # ========== STEP 2: Create/Login Test Student ==========
    print("\n[2] Create/Login Test Student")
    print("-" * 40)
    
    student_email = "videotest_student@example.com"
    student_password = "testpass123"
    student_token = None
    student_user_id = None
    
    try:
        # Try signup first
        response = requests.post(
            f"{BASE_URL}/auth/signup",
            json={"name": "Video Test Student", "email": student_email, "password": student_password},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            student_token = data.get("token")
            student_user = data.get("user", {})
            student_user_id = student_user.get("id")
            log_test("Create test student", True, f"Email: {student_email}")
        elif response.status_code == 400 and "already exists" in response.text.lower():
            # Student exists, login instead
            response = requests.post(
                f"{BASE_URL}/auth/login",
                json={"email": student_email, "password": student_password},
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                student_token = data.get("token")
                student_user = data.get("user", {})
                student_user_id = student_user.get("id")
                log_test("Login existing test student", True, f"Email: {student_email}")
            else:
                log_test("Login test student", False, f"Status {response.status_code}")
        else:
            log_test("Create test student", False, f"Status {response.status_code}: {response.text}")
        
        student_headers = {"Authorization": f"Bearer {student_token}"} if student_token else {}
    except Exception as e:
        log_test("Create/Login test student", False, f"Exception: {str(e)}")
        student_headers = {}
    
    # ========== STEP 3: Create/Login Test Teacher ==========
    print("\n[3] Create/Login Test Teacher")
    print("-" * 40)
    
    teacher_email = "videotest_teacher@example.com"
    teacher_password = "testpass123"
    teacher_token = None
    teacher_user_id = None
    
    try:
        # Try signup first
        response = requests.post(
            f"{BASE_URL}/auth/signup",
            json={"name": "Video Test Teacher", "email": teacher_email, "password": teacher_password},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            teacher_user_id = data.get("user", {}).get("id")
            log_test("Create test teacher account", True, f"Email: {teacher_email}")
            
            # Promote to teacher role
            response = requests.post(
                f"{BASE_URL}/admin/users/role",
                headers=admin_headers,
                json={"userId": teacher_user_id, "role": "teacher"},
                timeout=10
            )
            
            if response.status_code == 200:
                log_test("Promote to teacher role", True, "Role updated to teacher")
                
                # Login as teacher
                response = requests.post(
                    f"{BASE_URL}/auth/login",
                    json={"email": teacher_email, "password": teacher_password},
                    timeout=10
                )
                
                if response.status_code == 200:
                    data = response.json()
                    teacher_token = data.get("token")
                    log_test("Login as teacher", True, "Teacher token obtained")
                else:
                    log_test("Login as teacher", False, f"Status {response.status_code}")
            else:
                log_test("Promote to teacher role", False, f"Status {response.status_code}")
        elif response.status_code == 400 and "already exists" in response.text.lower():
            # Teacher exists, just login
            response = requests.post(
                f"{BASE_URL}/auth/login",
                json={"email": teacher_email, "password": teacher_password},
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                teacher_token = data.get("token")
                teacher_user = data.get("user", {})
                teacher_user_id = teacher_user.get("id")
                
                # Ensure teacher role
                if teacher_user.get("role") != "teacher":
                    response = requests.post(
                        f"{BASE_URL}/admin/users/role",
                        headers=admin_headers,
                        json={"userId": teacher_user_id, "role": "teacher"},
                        timeout=10
                    )
                    if response.status_code == 200:
                        # Re-login to get updated token
                        response = requests.post(
                            f"{BASE_URL}/auth/login",
                            json={"email": teacher_email, "password": teacher_password},
                            timeout=10
                        )
                        if response.status_code == 200:
                            teacher_token = response.json().get("token")
                
                log_test("Login existing test teacher", True, f"Email: {teacher_email}")
            else:
                log_test("Login test teacher", False, f"Status {response.status_code}")
        else:
            log_test("Create test teacher", False, f"Status {response.status_code}: {response.text}")
        
        teacher_headers = {"Authorization": f"Bearer {teacher_token}"} if teacher_token else {}
    except Exception as e:
        log_test("Create/Login test teacher", False, f"Exception: {str(e)}")
        teacher_headers = {}
    
    # ========== TEST 1: Upload as Student ==========
    print("\n[TEST 1] Upload video as student")
    print("-" * 40)
    
    student_video_id = None
    
    if student_token:
        try:
            with open(video_file_path, 'rb') as f:
                files = {'file': ('test.mp4', f, 'video/mp4')}
                data = {
                    'title': 'Student Test Video',
                    'description': 'testing',
                    'category': 'scholarship'
                }
                
                response = requests.post(
                    f"{BASE_URL}/videos/upload",
                    headers=student_headers,
                    files=files,
                    data=data,
                    timeout=30
                )
                
                if response.status_code == 200:
                    result = response.json()
                    if result.get("success") and result.get("video"):
                        student_video_id = result["video"].get("id")
                        log_test("Upload video as student", True, f"Video ID: {student_video_id}")
                    else:
                        log_test("Upload video as student", False, f"Unexpected response: {result}")
                else:
                    log_test("Upload video as student", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            log_test("Upload video as student", False, f"Exception: {str(e)}")
    else:
        log_test("Upload video as student", False, "No student token available")
    
    # ========== TEST 2: Upload as Teacher ==========
    print("\n[TEST 2] Upload video as teacher")
    print("-" * 40)
    
    teacher_video_id = None
    
    if teacher_token:
        try:
            with open(video_file_path, 'rb') as f:
                files = {'file': ('test.mp4', f, 'video/mp4')}
                data = {
                    'title': 'Teacher Test Video',
                    'description': 'teacher testing',
                    'category': 'workshop'
                }
                
                response = requests.post(
                    f"{BASE_URL}/videos/upload",
                    headers=teacher_headers,
                    files=files,
                    data=data,
                    timeout=30
                )
                
                if response.status_code == 200:
                    result = response.json()
                    if result.get("success") and result.get("video"):
                        teacher_video_id = result["video"].get("id")
                        log_test("Upload video as teacher", True, f"Video ID: {teacher_video_id}")
                    else:
                        log_test("Upload video as teacher", False, f"Unexpected response: {result}")
                else:
                    log_test("Upload video as teacher", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            log_test("Upload video as teacher", False, f"Exception: {str(e)}")
    else:
        log_test("Upload video as teacher", False, "No teacher token available")
    
    # ========== TEST 3: Upload as Super Admin (should be rejected) ==========
    print("\n[TEST 3] Upload video as super admin (should fail)")
    print("-" * 40)
    
    try:
        with open(video_file_path, 'rb') as f:
            files = {'file': ('test.mp4', f, 'video/mp4')}
            data = {
                'title': 'Admin Test Video',
                'description': 'admin testing',
                'category': 'workshop'
            }
            
            response = requests.post(
                f"{BASE_URL}/videos/upload",
                headers=admin_headers,
                files=files,
                data=data,
                timeout=30
            )
            
            if response.status_code == 403:
                result = response.json()
                if "only teachers and students" in result.get("error", "").lower():
                    log_test("Upload as super admin rejected", True, "Correctly returned 403")
                else:
                    log_test("Upload as super admin rejected", False, f"Wrong error: {result.get('error')}")
            else:
                log_test("Upload as super admin rejected", False, f"Expected 403, got {response.status_code}")
    except Exception as e:
        log_test("Upload as super admin rejected", False, f"Exception: {str(e)}")
    
    # ========== TEST 4: Upload without auth ==========
    print("\n[TEST 4] Upload video without auth (should fail)")
    print("-" * 40)
    
    try:
        with open(video_file_path, 'rb') as f:
            files = {'file': ('test.mp4', f, 'video/mp4')}
            data = {
                'title': 'Unauth Test Video',
                'description': 'unauth testing',
                'category': 'workshop'
            }
            
            response = requests.post(
                f"{BASE_URL}/videos/upload",
                files=files,
                data=data,
                timeout=30
            )
            
            if response.status_code == 401:
                log_test("Upload without auth rejected", True, "Correctly returned 401")
            else:
                log_test("Upload without auth rejected", False, f"Expected 401, got {response.status_code}")
    except Exception as e:
        log_test("Upload without auth rejected", False, f"Exception: {str(e)}")
    
    # ========== TEST 5: List videos as student ==========
    print("\n[TEST 5] List videos as student (should see only own)")
    print("-" * 40)
    
    if student_token:
        try:
            response = requests.get(
                f"{BASE_URL}/videos",
                headers=student_headers,
                timeout=10
            )
            
            if response.status_code == 200:
                result = response.json()
                items = result.get("items", [])
                # Should only see their own videos
                student_videos = [v for v in items if v.get("uploaderId") == student_user_id]
                other_videos = [v for v in items if v.get("uploaderId") != student_user_id]
                
                if len(other_videos) == 0:
                    log_test("List videos as student", True, f"Sees only own videos ({len(student_videos)} videos)")
                else:
                    log_test("List videos as student", False, f"Sees {len(other_videos)} videos from other users")
            else:
                log_test("List videos as student", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            log_test("List videos as student", False, f"Exception: {str(e)}")
    else:
        log_test("List videos as student", False, "No student token available")
    
    # ========== TEST 6: List videos as super admin ==========
    print("\n[TEST 6] List videos as super admin (should see all)")
    print("-" * 40)
    
    try:
        response = requests.get(
            f"{BASE_URL}/videos",
            headers=admin_headers,
            timeout=10
        )
        
        if response.status_code == 200:
            result = response.json()
            items = result.get("items", [])
            # Should see all videos
            has_student_video = any(v.get("id") == student_video_id for v in items)
            has_teacher_video = any(v.get("id") == teacher_video_id for v in items)
            
            if has_student_video and has_teacher_video:
                log_test("List videos as super admin", True, f"Sees all videos ({len(items)} total)")
            else:
                log_test("List videos as super admin", False, f"Missing videos. Student: {has_student_video}, Teacher: {has_teacher_video}")
        else:
            log_test("List videos as super admin", False, f"Status {response.status_code}: {response.text}")
    except Exception as e:
        log_test("List videos as super admin", False, f"Exception: {str(e)}")
    
    # ========== TEST 7: Stream private video with token query param ==========
    print("\n[TEST 7] Stream private video with token query param")
    print("-" * 40)
    
    if student_video_id and student_token:
        try:
            response = requests.get(
                f"{BASE_URL}/videos/{student_video_id}/stream?token={student_token}",
                timeout=10,
                stream=True
            )
            
            if response.status_code == 200:
                content_type = response.headers.get("Content-Type", "")
                accept_ranges = response.headers.get("Accept-Ranges", "")
                
                if "video" in content_type and accept_ranges == "bytes":
                    log_test("Stream private video with token", True, f"Content-Type: {content_type}, Accept-Ranges: {accept_ranges}")
                else:
                    log_test("Stream private video with token", False, f"Missing headers. Content-Type: {content_type}, Accept-Ranges: {accept_ranges}")
            else:
                log_test("Stream private video with token", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            log_test("Stream private video with token", False, f"Exception: {str(e)}")
    else:
        log_test("Stream private video with token", False, "No student video or token available")
    
    # ========== TEST 8: Stream private video with Range header ==========
    print("\n[TEST 8] Stream private video with Range header")
    print("-" * 40)
    
    if student_video_id and student_token:
        try:
            response = requests.get(
                f"{BASE_URL}/videos/{student_video_id}/stream?token={student_token}",
                headers={"Range": "bytes=0-1023"},
                timeout=10,
                stream=True
            )
            
            if response.status_code == 206:
                content_range = response.headers.get("Content-Range", "")
                
                if content_range and "bytes" in content_range:
                    log_test("Stream with Range header", True, f"206 Partial Content, Content-Range: {content_range}")
                else:
                    log_test("Stream with Range header", False, f"Missing Content-Range header")
            else:
                log_test("Stream with Range header", False, f"Expected 206, got {response.status_code}")
        except Exception as e:
            log_test("Stream with Range header", False, f"Exception: {str(e)}")
    else:
        log_test("Stream with Range header", False, "No student video or token available")
    
    # ========== TEST 9: Stream private video without auth ==========
    print("\n[TEST 9] Stream private video without auth (should fail)")
    print("-" * 40)
    
    if student_video_id:
        try:
            response = requests.get(
                f"{BASE_URL}/videos/{student_video_id}/stream",
                timeout=10
            )
            
            if response.status_code == 401:
                log_test("Stream without auth rejected", True, "Correctly returned 401")
            else:
                log_test("Stream without auth rejected", False, f"Expected 401, got {response.status_code}")
        except Exception as e:
            log_test("Stream without auth rejected", False, f"Exception: {str(e)}")
    else:
        log_test("Stream without auth rejected", False, "No student video available")
    
    # ========== TEST 10: Stream as different student (not owner) ==========
    print("\n[TEST 10] Stream as different student (should fail)")
    print("-" * 40)
    
    # Create a third random student
    random_student_email = f"randomstudent_{int(time.time())}@example.com"
    random_student_token = None
    
    try:
        response = requests.post(
            f"{BASE_URL}/auth/signup",
            json={"name": "Random Student", "email": random_student_email, "password": "random123"},
            timeout=10
        )
        
        if response.status_code == 200:
            random_student_token = response.json().get("token")
            
            # Try to stream student_video_id with random student token
            if student_video_id and random_student_token:
                response = requests.get(
                    f"{BASE_URL}/videos/{student_video_id}/stream?token={random_student_token}",
                    timeout=10
                )
                
                if response.status_code == 403:
                    log_test("Stream as different student rejected", True, "Correctly returned 403")
                else:
                    log_test("Stream as different student rejected", False, f"Expected 403, got {response.status_code}")
            else:
                log_test("Stream as different student rejected", False, "Missing video ID or token")
        else:
            log_test("Stream as different student rejected", False, f"Could not create random student: {response.status_code}")
    except Exception as e:
        log_test("Stream as different student rejected", False, f"Exception: {str(e)}")
    
    # ========== TEST 11: Toggle showcase as super admin ==========
    print("\n[TEST 11] Toggle showcase as super admin")
    print("-" * 40)
    
    if student_video_id:
        try:
            response = requests.patch(
                f"{BASE_URL}/admin/videos/{student_video_id}/showcase",
                headers=admin_headers,
                json={"isShowcase": True},
                timeout=10
            )
            
            if response.status_code == 200:
                result = response.json()
                if result.get("success"):
                    log_test("Toggle showcase as super admin", True, "Successfully set isShowcase=true")
                else:
                    log_test("Toggle showcase as super admin", False, f"Unexpected response: {result}")
            else:
                log_test("Toggle showcase as super admin", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            log_test("Toggle showcase as super admin", False, f"Exception: {str(e)}")
    else:
        log_test("Toggle showcase as super admin", False, "No student video available")
    
    # ========== TEST 12: Toggle showcase as non-admin (should fail) ==========
    print("\n[TEST 12] Toggle showcase as non-admin (should fail)")
    print("-" * 40)
    
    if teacher_video_id and student_token:
        try:
            response = requests.patch(
                f"{BASE_URL}/admin/videos/{teacher_video_id}/showcase",
                headers=student_headers,
                json={"isShowcase": True},
                timeout=10
            )
            
            if response.status_code == 403:
                log_test("Toggle showcase as non-admin rejected", True, "Correctly returned 403")
            else:
                log_test("Toggle showcase as non-admin rejected", False, f"Expected 403, got {response.status_code}")
        except Exception as e:
            log_test("Toggle showcase as non-admin rejected", False, f"Exception: {str(e)}")
    else:
        log_test("Toggle showcase as non-admin rejected", False, "Missing teacher video or student token")
    
    # ========== TEST 13: Public showcase list ==========
    print("\n[TEST 13] Public showcase list (no auth)")
    print("-" * 40)
    
    try:
        response = requests.get(
            f"{BASE_URL}/videos/showcase",
            timeout=10
        )
        
        if response.status_code == 200:
            result = response.json()
            items = result.get("items", [])
            
            # Should contain student_video_id with status approved
            student_showcase = next((v for v in items if v.get("id") == student_video_id), None)
            teacher_showcase = next((v for v in items if v.get("id") == teacher_video_id), None)
            
            if student_showcase and student_showcase.get("status") == "approved":
                if not teacher_showcase:
                    log_test("Public showcase list", True, f"Contains student video (approved), excludes teacher video. Total: {len(items)}")
                else:
                    log_test("Public showcase list", False, "Contains teacher video (should not be featured)")
            else:
                log_test("Public showcase list", False, f"Student video not found or not approved. Found: {student_showcase}")
        else:
            log_test("Public showcase list", False, f"Status {response.status_code}: {response.text}")
    except Exception as e:
        log_test("Public showcase list", False, f"Exception: {str(e)}")
    
    # ========== TEST 14: Public stream of showcase video ==========
    print("\n[TEST 14] Public stream of showcase video (no auth)")
    print("-" * 40)
    
    if student_video_id:
        try:
            response = requests.get(
                f"{BASE_URL}/videos/{student_video_id}/stream",
                timeout=10,
                stream=True
            )
            
            if response.status_code == 200:
                log_test("Public stream of showcase video", True, "Showcase video accessible without auth")
            else:
                log_test("Public stream of showcase video", False, f"Expected 200, got {response.status_code}")
        except Exception as e:
            log_test("Public stream of showcase video", False, f"Exception: {str(e)}")
    else:
        log_test("Public stream of showcase video", False, "No student video available")
    
    # ========== TEST 15: Update video status ==========
    print("\n[TEST 15] Update video status")
    print("-" * 40)
    
    if teacher_video_id:
        try:
            response = requests.patch(
                f"{BASE_URL}/admin/videos/{teacher_video_id}/status",
                headers=admin_headers,
                json={"status": "rejected"},
                timeout=10
            )
            
            if response.status_code == 200:
                result = response.json()
                if result.get("success"):
                    log_test("Update video status", True, "Successfully set status=rejected")
                else:
                    log_test("Update video status", False, f"Unexpected response: {result}")
            else:
                log_test("Update video status", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            log_test("Update video status", False, f"Exception: {str(e)}")
    else:
        log_test("Update video status", False, "No teacher video available")
    
    # ========== TEST 16: List admin videos ==========
    print("\n[TEST 16] List admin videos")
    print("-" * 40)
    
    try:
        response = requests.get(
            f"{BASE_URL}/admin/videos",
            headers=admin_headers,
            timeout=10
        )
        
        if response.status_code == 200:
            result = response.json()
            items = result.get("items", [])
            log_test("List admin videos", True, f"Retrieved {len(items)} videos")
        else:
            log_test("List admin videos", False, f"Status {response.status_code}: {response.text}")
    except Exception as e:
        log_test("List admin videos", False, f"Exception: {str(e)}")
    
    # ========== TEST 17: Delete own video as student ==========
    print("\n[TEST 17] Delete own video as student")
    print("-" * 40)
    
    if student_video_id and student_token:
        try:
            response = requests.delete(
                f"{BASE_URL}/videos/{student_video_id}",
                headers=student_headers,
                timeout=10
            )
            
            if response.status_code == 200:
                result = response.json()
                if result.get("success"):
                    log_test("Delete own video as student", True, "Successfully deleted own video")
                    student_video_id = None  # Mark as deleted
                else:
                    log_test("Delete own video as student", False, f"Unexpected response: {result}")
            else:
                log_test("Delete own video as student", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            log_test("Delete own video as student", False, f"Exception: {str(e)}")
    else:
        log_test("Delete own video as student", False, "No student video or token available")
    
    # ========== TEST 18: Delete other's video as student (should fail) ==========
    print("\n[TEST 18] Delete other's video as student (should fail)")
    print("-" * 40)
    
    if teacher_video_id and student_token:
        try:
            response = requests.delete(
                f"{BASE_URL}/videos/{teacher_video_id}",
                headers=student_headers,
                timeout=10
            )
            
            if response.status_code == 403:
                log_test("Delete other's video as student rejected", True, "Correctly returned 403")
            else:
                log_test("Delete other's video as student rejected", False, f"Expected 403, got {response.status_code}")
        except Exception as e:
            log_test("Delete other's video as student rejected", False, f"Exception: {str(e)}")
    else:
        log_test("Delete other's video as student rejected", False, "Missing teacher video or student token")
    
    # ========== TEST 19: Delete as super admin ==========
    print("\n[TEST 19] Delete video as super admin")
    print("-" * 40)
    
    if teacher_video_id:
        try:
            response = requests.delete(
                f"{BASE_URL}/admin/videos/{teacher_video_id}",
                headers=admin_headers,
                timeout=10
            )
            
            if response.status_code == 200:
                result = response.json()
                if result.get("success"):
                    log_test("Delete video as super admin", True, "Successfully deleted video")
                    teacher_video_id = None  # Mark as deleted
                else:
                    log_test("Delete video as super admin", False, f"Unexpected response: {result}")
            else:
                log_test("Delete video as super admin", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            log_test("Delete video as super admin", False, f"Exception: {str(e)}")
    else:
        log_test("Delete video as super admin", False, "No teacher video available")
    
    # ========== TEST 20: Regression - Existing endpoints still work ==========
    print("\n[TEST 20] Regression - Existing endpoints")
    print("-" * 40)
    
    # Test AI chat
    try:
        response = requests.post(
            f"{BASE_URL}/ai/chat",
            json={"messages": [{"role": "user", "content": "Tell me about FSME"}]},
            timeout=15
        )
        
        if response.status_code == 200:
            log_test("Regression: AI chat", True, "Working")
        else:
            log_test("Regression: AI chat", False, f"Status {response.status_code}")
    except Exception as e:
        log_test("Regression: AI chat", False, f"Exception: {str(e)}")
    
    # Test contact form
    try:
        response = requests.post(
            f"{BASE_URL}/forms/contact",
            json={"name": "Regression Test", "email": "regression@example.com", "message": "Test"},
            timeout=10
        )
        
        if response.status_code == 200:
            log_test("Regression: Contact form", True, "Working")
        else:
            log_test("Regression: Contact form", False, f"Status {response.status_code}")
    except Exception as e:
        log_test("Regression: Contact form", False, f"Exception: {str(e)}")
    
    # Test admin stats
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
    test_phase4_video_endpoints()
