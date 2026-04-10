#!/usr/bin/env python3
"""
Backend API Testing for Av Moin AI
Tests the core AI functionality endpoints as requested in the review.
"""

import requests
import json
import sys
import time
from typing import Dict, Any

# Base URL from the review request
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

def test_chat_endpoint() -> Dict[str, Any]:
    """Test POST /api/chat - AI Chat endpoint"""
    print("\n🔍 Testing Chat Endpoint...")
    
    try:
        payload = {"message": "Hello! What is your name?"}
        headers = {"Content-Type": "application/json"}
        
        response = requests.post(
            f"{BASE_URL}/api/chat", 
            json=payload, 
            headers=headers,
            timeout=60  # Longer timeout for AI response
        )
        
        result = {
            "endpoint": "POST /api/chat",
            "status_code": response.status_code,
            "success": False,
            "response_data": None,
            "error": None,
            "payload": payload
        }
        
        if response.status_code == 200:
            data = response.json()
            result["response_data"] = data
            
            # Check if it returns AI response
            if "response" in data and isinstance(data["response"], str) and len(data["response"]) > 0:
                result["success"] = True
                print(f"✅ Chat endpoint passed")
                print(f"   Request: {payload['message']}")
                print(f"   AI Response: {data['response'][:200]}...")
                if "session_id" in data:
                    print(f"   Session ID: {data['session_id']}")
            else:
                result["error"] = f"Expected AI response, got: {data}"
                print(f"❌ Chat endpoint failed: {result['error']}")
        else:
            result["error"] = f"HTTP {response.status_code}: {response.text}"
            print(f"❌ Chat endpoint failed: {result['error']}")
            
    except Exception as e:
        result = {
            "endpoint": "POST /api/chat",
            "status_code": None,
            "success": False,
            "response_data": None,
            "error": str(e),
            "payload": {"message": "Hello! What is your name?"}
        }
        print(f"❌ Chat endpoint error: {e}")
    
    return result

def test_image_generation() -> Dict[str, Any]:
    """Test POST /api/generate-image - Image generation endpoint"""
    print("\n🔍 Testing Image Generation Endpoint...")
    
    try:
        payload = {"prompt": "A cute dog playing"}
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
            "payload": {"prompt": "A cute dog playing"}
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
    
    # Test 2: Chat Endpoint
    chat_result = test_chat_endpoint()
    results.append(chat_result)
    
    # Test 3: Image Generation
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