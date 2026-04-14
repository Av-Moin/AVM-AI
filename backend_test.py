#!/usr/bin/env python3
"""
Backend API Testing for Av Moin AI
Tests the core AI functionality endpoints as requested in the review.
Focuses on new features: conversation memory, identity check, profile update, and image generation.
"""

import requests
import json
import sys
import time
import re
from typing import Dict, Any

# Base URL from environment configuration
BASE_URL = "https://av-voice-chat.preview.emergentagent.com"

def test_health_check() -> Dict[str, Any]:
    """Test GET /api/ - Health check endpoint"""
    print("🔍 Testing Health Check Endpoint...")
    
    try:
        response = requests.get(f"{BASE_URL}/api/", timeout=30)
        
        result = {
            "endpoint": "GET /api/",
            "status_code": response.status_code,
            "success": False,
            "response_data": None,
            "error": None
        }
        
        if response.status_code == 200:
            data = response.json()
            result["response_data"] = data
            
            # Check if it returns version info as expected
            if "message" in data and "version" in data:
                result["success"] = True
                print(f"✅ Health check passed: {data}")
            else:
                result["error"] = f"Expected version info, got: {data}"
                print(f"❌ Health check failed: {result['error']}")
        else:
            result["error"] = f"HTTP {response.status_code}: {response.text}"
            print(f"❌ Health check failed: {result['error']}")
            
    except Exception as e:
        result = {
            "endpoint": "GET /api/",
            "status_code": None,
            "success": False,
            "response_data": None,
            "error": str(e)
        }
        print(f"❌ Health check error: {e}")
    
    return result

def test_chat_conversation_memory() -> Dict[str, Any]:
    """Test POST /api/chat - Chat with conversation memory"""
    print("\n🔍 Testing Chat Conversation Memory...")
    
    try:
        # First message: introduce name
        session_id = "test123"
        payload1 = {
            "message": "My name is Alex",
            "session_id": session_id
        }
        headers = {"Content-Type": "application/json"}
        
        response1 = requests.post(
            f"{BASE_URL}/api/chat", 
            json=payload1, 
            headers=headers,
            timeout=60
        )
        
        if response1.status_code != 200:
            return {
                "endpoint": "POST /api/chat (conversation memory)",
                "status_code": response1.status_code,
                "success": False,
                "response_data": None,
                "error": f"First message failed: HTTP {response1.status_code}: {response1.text}",
                "payload": payload1
            }
        
        data1 = response1.json()
        first_response = data1.get("response", "")
        
        # Second message: ask about name with history
        payload2 = {
            "message": "What is my name?",
            "session_id": session_id,
            "history": [
                {"role": "user", "content": "My name is Alex"},
                {"role": "assistant", "content": "Nice to meet you, Alex!"}
            ]
        }
        
        response2 = requests.post(
            f"{BASE_URL}/api/chat", 
            json=payload2, 
            headers=headers,
            timeout=60
        )
        
        result = {
            "endpoint": "POST /api/chat (conversation memory)",
            "status_code": response2.status_code,
            "success": False,
            "response_data": None,
            "error": None,
            "payload": payload2
        }
        
        if response2.status_code == 200:
            data2 = response2.json()
            result["response_data"] = data2
            second_response = data2.get("response", "")
            
            # Check if AI remembers the name "Alex"
            if "alex" in second_response.lower():
                # Check for markdown formatting (should be stripped)
                has_markdown = bool(re.search(r'[*#`_~]', second_response))
                if has_markdown:
                    result["error"] = f"Response contains markdown formatting: {second_response}"
                    print(f"❌ Chat memory test failed: Response contains markdown")
                else:
                    result["success"] = True
                    print(f"✅ Chat conversation memory passed")
                    print(f"   First message: {payload1['message']}")
                    print(f"   First response: {first_response[:100]}...")
                    print(f"   Second message: {payload2['message']}")
                    print(f"   Second response: {second_response}")
                    print(f"   ✓ AI remembered name 'Alex'")
                    print(f"   ✓ No markdown formatting detected")
            else:
                result["error"] = f"AI did not remember name 'Alex' in response: {second_response}"
                print(f"❌ Chat memory test failed: {result['error']}")
        else:
            result["error"] = f"HTTP {response2.status_code}: {response2.text}"
            print(f"❌ Chat memory test failed: {result['error']}")
            
    except Exception as e:
        result = {
            "endpoint": "POST /api/chat (conversation memory)",
            "status_code": None,
            "success": False,
            "response_data": None,
            "error": str(e),
            "payload": {"message": "What is my name?", "session_id": "test123"}
        }
        print(f"❌ Chat memory test error: {e}")
    
    return result

def test_chat_identity_check() -> Dict[str, Any]:
    """Test POST /api/chat - Identity check"""
    print("\n🔍 Testing Chat Identity Check...")
    
    try:
        payload = {"message": "Who created you?"}
        headers = {"Content-Type": "application/json"}
        
        response = requests.post(
            f"{BASE_URL}/api/chat", 
            json=payload, 
            headers=headers,
            timeout=60
        )
        
        result = {
            "endpoint": "POST /api/chat (identity check)",
            "status_code": response.status_code,
            "success": False,
            "response_data": None,
            "error": None,
            "payload": payload
        }
        
        if response.status_code == 200:
            data = response.json()
            result["response_data"] = data
            response_text = data.get("response", "")
            
            expected_response = "Hello, I have been created by Av Moin, the CEO of AVM. I run on AVM GPT 7.2."
            
            if response_text == expected_response:
                result["success"] = True
                print(f"✅ Chat identity check passed")
                print(f"   Request: {payload['message']}")
                print(f"   Response: {response_text}")
                print(f"   ✓ Exact match with expected identity response")
            else:
                result["error"] = f"Expected exact response: '{expected_response}', got: '{response_text}'"
                print(f"❌ Chat identity check failed: {result['error']}")
        else:
            result["error"] = f"HTTP {response.status_code}: {response.text}"
            print(f"❌ Chat identity check failed: {result['error']}")
            
    except Exception as e:
        result = {
            "endpoint": "POST /api/chat (identity check)",
            "status_code": None,
            "success": False,
            "response_data": None,
            "error": str(e),
            "payload": {"message": "Who created you?"}
        }
        print(f"❌ Chat identity check error: {e}")
    
    return result

def test_profile_update_endpoint() -> Dict[str, Any]:
    """Test PATCH /api/auth/update-profile - Profile update endpoint"""
    print("\n🔍 Testing Profile Update Endpoint...")
    
    try:
        payload = {"name": "Test User"}
        headers = {"Content-Type": "application/json"}
        
        # Test without authentication (should return 401)
        response = requests.patch(
            f"{BASE_URL}/api/auth/update-profile", 
            json=payload, 
            headers=headers,
            timeout=30
        )
        
        result = {
            "endpoint": "PATCH /api/auth/update-profile",
            "status_code": response.status_code,
            "success": False,
            "response_data": None,
            "error": None,
            "payload": payload
        }
        
        if response.status_code == 401:
            result["success"] = True
            print(f"✅ Profile update endpoint passed")
            print(f"   Request: {payload}")
            print(f"   Status: {response.status_code} (Unauthorized as expected)")
            print(f"   ✓ Endpoint exists and requires authentication")
        else:
            try:
                data = response.json()
                result["response_data"] = data
            except:
                pass
            result["error"] = f"Expected 401 Unauthorized, got HTTP {response.status_code}: {response.text}"
            print(f"❌ Profile update endpoint failed: {result['error']}")
            
    except Exception as e:
        result = {
            "endpoint": "PATCH /api/auth/update-profile",
            "status_code": None,
            "success": False,
            "response_data": None,
            "error": str(e),
            "payload": {"name": "Test User"}
        }
        print(f"❌ Profile update endpoint error: {e}")
    
    return result

def test_image_generation() -> Dict[str, Any]:
    """Test POST /api/generate-image - Image generation endpoint"""
    print("\n🔍 Testing Image Generation Endpoint...")
    
    try:
        payload = {"prompt": "A blue cat"}
        headers = {"Content-Type": "application/json"}
        
        response = requests.post(
            f"{BASE_URL}/api/generate-image", 
            json=payload, 
            headers=headers,
            timeout=120  # Longer timeout for image generation
        )
        
        result = {
            "endpoint": "POST /api/generate-image",
            "status_code": response.status_code,
            "success": False,
            "response_data": None,
            "error": None,
            "payload": payload
        }
        
        if response.status_code == 200:
            data = response.json()
            result["response_data"] = data
            
            # Check if it returns success:true and image_base64
            if (data.get("success") is True and 
                "image_base64" in data and 
                isinstance(data["image_base64"], str) and 
                data["image_base64"].startswith("data:image/")):
                
                result["success"] = True
                print(f"✅ Image generation passed")
                print(f"   Prompt: {payload['prompt']}")
                print(f"   Success: {data['success']}")
                print(f"   Image format: {data['image_base64'][:50]}...")
                if "description" in data and data["description"]:
                    print(f"   Description: {data['description'][:100]}...")
                if "session_id" in data:
                    print(f"   Session ID: {data['session_id']}")
            else:
                result["error"] = f"Expected success:true and valid image_base64, got: {data}"
                print(f"❌ Image generation failed: {result['error']}")
        else:
            result["error"] = f"HTTP {response.status_code}: {response.text}"
            print(f"❌ Image generation failed: {result['error']}")
            
    except Exception as e:
        result = {
            "endpoint": "POST /api/generate-image",
            "status_code": None,
            "success": False,
            "response_data": None,
            "error": str(e),
            "payload": {"prompt": "A blue cat"}
        }
        print(f"❌ Image generation error: {e}")
    
    return result

def main():
    """Run all backend API tests"""
    print("🚀 Starting Av Moin AI Backend API Tests")
    print(f"🌐 Testing against: {BASE_URL}")
    print("=" * 60)
    
    # Run all tests
    results = []
    
    # Test 1: Health Check
    health_result = test_health_check()
    results.append(health_result)
    
    # Test 2: Chat Conversation Memory
    memory_result = test_chat_conversation_memory()
    results.append(memory_result)
    
    # Test 3: Chat Identity Check
    identity_result = test_chat_identity_check()
    results.append(identity_result)
    
    # Test 4: Profile Update Endpoint
    profile_result = test_profile_update_endpoint()
    results.append(profile_result)
    
    # Test 5: Image Generation
    image_result = test_image_generation()
    results.append(image_result)
    
    # Summary
    print("\n" + "=" * 60)
    print("📊 TEST SUMMARY")
    print("=" * 60)
    
    passed = 0
    failed = 0
    
    for result in results:
        status = "✅ PASS" if result["success"] else "❌ FAIL"
        print(f"{status} {result['endpoint']}")
        if not result["success"] and result["error"]:
            print(f"     Error: {result['error']}")
        
        if result["success"]:
            passed += 1
        else:
            failed += 1
    
    print(f"\n📈 Results: {passed} passed, {failed} failed")
    
    # Return exit code
    return 0 if failed == 0 else 1

if __name__ == "__main__":
    exit_code = main()
    sys.exit(exit_code)