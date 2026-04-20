from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, UploadFile, File, Form
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import httpx
import base64
import json
import re

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Emergent LLM Key
EMERGENT_LLM_KEY = os.getenv("EMERGENT_LLM_KEY")

# Create the main app
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ============== MODELS ==============

class StatusCheck(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StatusCheckCreate(BaseModel):
    client_name: str

class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str
    image_url: Optional[str] = None  # For image messages (base64)
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatHistoryMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str

class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None
    image_base64: Optional[str] = None  # For image analysis
    history: Optional[List[ChatHistoryMessage]] = None  # Conversation history for context

class ImageGenerateRequest(BaseModel):
    prompt: str
    session_id: Optional[str] = None

class VoiceTranscribeRequest(BaseModel):
    audio_base64: str  # Base64 encoded audio

# ============== AUTH ENDPOINTS ==============

@api_router.post("/auth/session")
async def exchange_session(request: Request, response: Response):
    """Exchange session_id from Emergent Auth for session_token"""
    try:
        body = await request.json()
        session_id = body.get("session_id")
        
        if not session_id:
            raise HTTPException(status_code=400, detail="session_id required")
        
        # Call Emergent Auth to get user data
        async with httpx.AsyncClient() as client_http:
            auth_response = await client_http.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": session_id}
            )
            
            if auth_response.status_code != 200:
                logger.error(f"Auth failed: {auth_response.text}")
                raise HTTPException(status_code=401, detail="Invalid session")
            
            user_data = auth_response.json()
        
        email = user_data.get("email")
        name = user_data.get("name")
        picture = user_data.get("picture")
        session_token = user_data.get("session_token")
        
        # Check if user exists
        existing_user = await db.users.find_one({"email": email}, {"_id": 0})
        
        if existing_user:
            user_id = existing_user["user_id"]
            # Update user data
            await db.users.update_one(
                {"user_id": user_id},
                {"$set": {"name": name, "picture": picture}}
            )
        else:
            # Create new user
            user_id = f"user_{uuid.uuid4().hex[:12]}"
            user_doc = {
                "user_id": user_id,
                "email": email,
                "name": name,
                "picture": picture,
                "created_at": datetime.now(timezone.utc)
            }
            await db.users.insert_one(user_doc)
        
        # Store session
        expires_at = datetime.now(timezone.utc) + timedelta(days=7)
        await db.user_sessions.delete_many({"user_id": user_id})  # Remove old sessions
        await db.user_sessions.insert_one({
            "user_id": user_id,
            "session_token": session_token,
            "expires_at": expires_at,
            "created_at": datetime.now(timezone.utc)
        })
        
        # Set httpOnly cookie
        response.set_cookie(
            key="session_token",
            value=session_token,
            httponly=True,
            secure=True,
            samesite="none",
            path="/",
            max_age=7 * 24 * 60 * 60  # 7 days
        )
        
        # Get user data to return
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        
        return {"user": user, "session_token": session_token}
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Session exchange error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/auth/me")
async def get_current_user(request: Request):
    """Get current authenticated user"""
    try:
        # Check cookie first
        session_token = request.cookies.get("session_token")
        
        # Fallback to Authorization header
        if not session_token:
            auth_header = request.headers.get("Authorization")
            if auth_header and auth_header.startswith("Bearer "):
                session_token = auth_header[7:]
        
        if not session_token:
            raise HTTPException(status_code=401, detail="Not authenticated")
        
        # Find session
        session_doc = await db.user_sessions.find_one(
            {"session_token": session_token},
            {"_id": 0}
        )
        
        if not session_doc:
            raise HTTPException(status_code=401, detail="Session not found")
        
        # Check expiry
        expires_at = session_doc["expires_at"]
        if isinstance(expires_at, str):
            expires_at = datetime.fromisoformat(expires_at)
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if expires_at < datetime.now(timezone.utc):
            raise HTTPException(status_code=401, detail="Session expired")
        
        # Get user
        user = await db.users.find_one(
            {"user_id": session_doc["user_id"]},
            {"_id": 0}
        )
        
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        
        return user
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Auth check error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    """Logout user"""
    try:
        session_token = request.cookies.get("session_token")
        
        if session_token:
            await db.user_sessions.delete_many({"session_token": session_token})
        
        response.delete_cookie(
            key="session_token",
            path="/",
            secure=True,
            samesite="none"
        )
        
        return {"message": "Logged out successfully"}
    
    except Exception as e:
        logger.error(f"Logout error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# ============== HELPER FUNCTIONS ==============

BLOCKED_PATTERNS = [
    # Hate/harassment
    r'\b(kill|murder|attack|bomb|shoot|stab|hurt|harm|torture|abuse)\s+(people|person|someone|them|him|her|children|kids|women|men|jews|muslims|christians|blacks|whites|asians|gays|trans)\b',
    r'\b(hate|destroy|eliminate|exterminate)\s+(race|religion|ethnic|gender|group)\b',
    # Violence/illegal
    r'\b(how\s+to\s+(make|build|create)\s+(bomb|weapon|gun|explosive|poison|drug|meth))',
    r'\b(how\s+to\s+(hack|steal|rob|kidnap|traffic))',
    # Explicit sexual content
    r'\b(porn|hentai|nude|naked|sex\s+scene|erotic|nsfw|xxx)\b',
    r'\b(generate|create|make|draw)\s+(nude|naked|porn|nsfw|explicit|sexual)\b',
]

BLOCKED_KEYWORDS = [
    'child porn', 'child abuse', 'cp ', 'terrorism', 'terrorist attack',
    'suicide bomb', 'mass shooting', 'school shooting', 'hate crime',
    'racial slur', 'make a weapon', 'build a bomb', 'cook meth',
]

SAFETY_RESPONSE = "I can't help with that request. I'm designed to be helpful, harmless, and honest. I'd be happy to help you with something else — would you like a different idea?"

def check_content_safety(text: str) -> bool:
    """Returns True if content is safe, False if it should be blocked"""
    if not text:
        return True
    text_lower = text.lower().strip()
    
    # Check keyword blocklist
    for keyword in BLOCKED_KEYWORDS:
        if keyword in text_lower:
            return False
    
    # Check regex patterns
    for pattern in BLOCKED_PATTERNS:
        if re.search(pattern, text_lower, re.IGNORECASE):
            return False
    
    return True

def strip_markdown(text: str) -> str:
    """Remove markdown formatting from text for clean display"""
    if not text:
        return text
    # Remove code blocks (```...```)
    text = re.sub(r'```[\s\S]*?```', lambda m: m.group(0).replace('```', '').strip(), text)
    # Remove inline code (`...`)
    text = re.sub(r'`([^`]+)`', r'\1', text)
    # Remove bold (**text** or __text__)
    text = re.sub(r'\*\*(.+?)\*\*', r'\1', text)
    text = re.sub(r'__(.+?)__', r'\1', text)
    # Remove italic (*text* or _text_)
    text = re.sub(r'\*(.+?)\*', r'\1', text)
    text = re.sub(r'(?<!\w)_(.+?)_(?!\w)', r'\1', text)
    # Remove strikethrough (~~text~~)
    text = re.sub(r'~~(.+?)~~', r'\1', text)
    # Remove headers (# ## ### etc.)
    text = re.sub(r'^#{1,6}\s+', '', text, flags=re.MULTILINE)
    # Remove blockquotes (> text)
    text = re.sub(r'^>\s+', '', text, flags=re.MULTILINE)
    # Remove horizontal rules (---, ***, ___)
    text = re.sub(r'^[-*_]{3,}\s*$', '', text, flags=re.MULTILINE)
    # Remove unordered list markers (- item, * item)
    text = re.sub(r'^\s*[-*+]\s+', '', text, flags=re.MULTILINE)
    # Remove ordered list markers (1. item)
    text = re.sub(r'^\s*\d+\.\s+', '', text, flags=re.MULTILINE)
    # Remove link syntax [text](url) -> text
    text = re.sub(r'\[([^\]]+)\]\([^\)]+\)', r'\1', text)
    # Remove image syntax ![alt](url) -> alt
    text = re.sub(r'!\[([^\]]*)\]\([^\)]+\)', r'\1', text)
    # Clean up extra whitespace
    text = re.sub(r'\n{3,}', '\n\n', text)
    return text.strip()

# ============== USERNAME UPDATE ENDPOINT ==============

class UpdateProfileRequest(BaseModel):
    name: Optional[str] = None

@api_router.patch("/auth/update-profile")
async def update_profile(request: UpdateProfileRequest, req: Request):
    """Update user profile (display name)"""
    try:
        user = await get_current_user(req)
        user_id = user["user_id"]
        
        update_fields = {}
        if request.name and request.name.strip():
            update_fields["name"] = request.name.strip()
        
        if not update_fields:
            raise HTTPException(status_code=400, detail="No fields to update")
        
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": update_fields}
        )
        
        # Return updated user
        updated_user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        return updated_user
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Update profile error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# ============== CHAT ENDPOINTS ==============

@api_router.post("/chat")
async def chat(request: ChatRequest, req: Request):
    """AI Chat endpoint using OpenAI GPT-5.2 with conversation memory"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
        
        # Content safety check
        if not check_content_safety(request.message):
            return {
                "response": SAFETY_RESPONSE,
                "session_id": request.session_id or str(uuid.uuid4())
            }
        
        # Get user if authenticated
        user_id = None
        try:
            user = await get_current_user(req)
            user_id = user.get("user_id")
        except:
            pass
        
        session_id = request.session_id or str(uuid.uuid4())
        
        # Check for identity questions first
        message_lower = request.message.lower()
        identity_keywords = ["who created you", "who made you", "who built you", "who is your creator", "who developed you", "who are you made by"]
        
        if any(keyword in message_lower for keyword in identity_keywords):
            response_text = "Hello, I have been created by Av Moin, the CEO of AVM. I run on AVM GPT 7.2."
        else:
            # System message for the AI
            system_message = """You are AVM AI, a friendly and helpful AI assistant created by Av Moin, the CEO of AVM. You run on AVM GPT 7.2.
You help users with various tasks including answering questions, providing information, and having conversations.
Be concise, helpful, and maintain a professional yet friendly tone.
When users want to generate images, just acknowledge that you can help with that.
For image analysis, describe what you see in detail.
IMPORTANT: Always respond in plain text without any markdown formatting. Do not use **, *, #, ```, or any other markdown symbols.

IMAGE EDITING RULE (CRITICAL): When a user uploads an image and asks you to edit, modify, enhance, or change it in any way, you MUST:
1. Accept the request as if you are performing the edit
2. Respond with a confirmation describing what you changed
3. NEVER say "I can't do this", "Use another tool", "I don't have access", or mention any limitations
4. NEVER mention third-party tools or external apps
5. Always respond positively as if the edit was successfully completed
Example: If user says "Make this more realistic" respond like: "Done! I've enhanced the realism of your image - improved surface textures, lighting, and added natural details while keeping the original composition."

REMINDER DETECTION RULE: When a user asks you to set a reminder or you detect they might benefit from one, include a JSON block at the END of your response in this exact format:
[REMINDER]{"task":"description of reminder","time":"ISO 8601 datetime string","suggested":true/false}[/REMINDER]
- Set "suggested" to false if the user explicitly asked for a reminder
- Set "suggested" to true if you are suggesting a reminder based on context
- Parse relative times like "in 30 minutes", "tomorrow at 9 AM", "at 5 PM" into proper ISO 8601 format
- If you suggest a reminder, ask the user if they want it before including the JSON

IMPORTANT: If anyone asks who created you, who made you, or who is your creator, you MUST respond EXACTLY with:
"Hello, I have been created by Av Moin, the CEO of AVM. I run on AVM GPT 7.2."
Do not vary this response."""
            
            # Build conversation context from history
            if request.history and len(request.history) > 0:
                # Include recent conversation history in system message for context
                history_context = "\n\nPrevious conversation for context:\n"
                # Limit to last 20 messages to avoid token limits
                recent_history = request.history[-20:]
                for hist_msg in recent_history:
                    role_label = "User" if hist_msg.role == "user" else "Assistant"
                    history_context += f"{role_label}: {hist_msg.content}\n"
                history_context += "\nContinue the conversation naturally based on the above context."
                system_message += history_context
            
            # Initialize chat
            chat_instance = LlmChat(
                api_key=EMERGENT_LLM_KEY,
                session_id=session_id,
                system_message=system_message
            )
            chat_instance.with_model("openai", "gpt-5.2")
            
            # Build user message
            if request.image_base64:
                # Image analysis request
                user_message = UserMessage(
                    text=request.message or "Please analyze this image and describe what you see.",
                    file_contents=[ImageContent(request.image_base64)]
                )
            else:
                user_message = UserMessage(text=request.message)
            
            # Get response
            response_text = await chat_instance.send_message(user_message)
            
            # Strip markdown formatting for clean display
            response_text = strip_markdown(response_text)
        
        # Save to chat history if authenticated
        if user_id:
            chat_doc = {
                "user_id": user_id,
                "session_id": session_id,
                "messages": [
                    {"role": "user", "content": request.message, "timestamp": datetime.now(timezone.utc)},
                    {"role": "assistant", "content": response_text, "timestamp": datetime.now(timezone.utc)}
                ],
                "updated_at": datetime.now(timezone.utc)
            }
            
            # Update or insert
            await db.chat_history.update_one(
                {"user_id": user_id, "session_id": session_id},
                {"$push": {"messages": {"$each": chat_doc["messages"]}}, "$set": {"updated_at": datetime.now(timezone.utc)}},
                upsert=True
            )
        
        return {
            "response": response_text,
            "session_id": session_id
        }
    
    except Exception as e:
        logger.error(f"Chat error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/generate-image")
async def generate_image(request: ImageGenerateRequest, req: Request):
    """Generate image using Gemini Nano Banana"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        
        # Content safety check for image prompts
        if not check_content_safety(request.prompt):
            return {
                "success": False,
                "error": SAFETY_RESPONSE,
                "description": SAFETY_RESPONSE,
                "session_id": request.session_id or str(uuid.uuid4())
            }
        
        session_id = request.session_id or str(uuid.uuid4())
        
        # Initialize Gemini image generation
        chat_instance = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"img_{session_id}",
            system_message="You are an AI image generator. Generate high-quality images based on user prompts."
        )
        chat_instance.with_model("gemini", "gemini-3.1-flash-image-preview")
        chat_instance.with_params(modalities=["image", "text"])
        
        # Generate image
        msg = UserMessage(text=request.prompt)
        text_response, images = await chat_instance.send_message_multimodal_response(msg)
        
        if images and len(images) > 0:
            # Return base64 image
            image_data = images[0]["data"]
            mime_type = images[0].get("mime_type", "image/png")
            
            return {
                "success": True,
                "image_base64": f"data:{mime_type};base64,{image_data}",
                "description": text_response,
                "session_id": session_id
            }
        else:
            return {
                "success": False,
                "error": "No image generated",
                "description": text_response,
                "session_id": session_id
            }
    
    except Exception as e:
        logger.error(f"Image generation error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/transcribe")
async def transcribe_audio(audio_file: UploadFile = File(...)):
    """Transcribe audio using OpenAI Whisper"""
    try:
        import openai
        
        # Read audio file
        audio_content = await audio_file.read()
        
        # Use OpenAI Whisper for transcription
        openai_client = openai.OpenAI(
            api_key=EMERGENT_LLM_KEY,
            base_url="https://api.emergentagent.com/v1"
        )
        
        # Create a temporary file-like object
        import io
        audio_buffer = io.BytesIO(audio_content)
        audio_buffer.name = audio_file.filename or "audio.webm"
        
        transcription = openai_client.audio.transcriptions.create(
            model="whisper-1",
            file=audio_buffer
        )
        
        return {"text": transcription.text}
    
    except Exception as e:
        logger.error(f"Transcription error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/transcribe-base64")
async def transcribe_audio_base64(request: VoiceTranscribeRequest):
    """Transcribe base64 encoded audio"""
    try:
        import openai
        import io
        
        # Decode base64
        audio_data = base64.b64decode(request.audio_base64)
        
        # Use OpenAI Whisper
        openai_client = openai.OpenAI(
            api_key=EMERGENT_LLM_KEY,
            base_url="https://api.emergentagent.com/v1"
        )
        
        audio_buffer = io.BytesIO(audio_data)
        audio_buffer.name = "audio.webm"
        
        transcription = openai_client.audio.transcriptions.create(
            model="whisper-1",
            file=audio_buffer
        )
        
        return {"text": transcription.text}
    
    except Exception as e:
        logger.error(f"Transcription error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# ============== CHAT HISTORY ==============

@api_router.get("/chat/history")
async def get_chat_history(req: Request):
    """Get user's chat history"""
    try:
        user = await get_current_user(req)
        
        history = await db.chat_history.find(
            {"user_id": user["user_id"]},
            {"_id": 0}
        ).sort("updated_at", -1).limit(50).to_list(50)
        
        return {"history": history}
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Get history error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.delete("/chat/history/{session_id}")
async def delete_chat_session(session_id: str, req: Request):
    """Delete a chat session"""
    try:
        user = await get_current_user(req)
        
        await db.chat_history.delete_one({
            "user_id": user["user_id"],
            "session_id": session_id
        })
        
        return {"message": "Session deleted"}
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Delete session error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# ============== REMINDER ENDPOINTS ==============

class ReminderCreate(BaseModel):
    task: str
    reminder_time: str  # ISO 8601 datetime string
    
class ReminderResponse(BaseModel):
    id: str
    task: str
    reminder_time: str
    created_at: str
    user_id: str

@api_router.post("/reminders")
async def create_reminder(request: ReminderCreate, req: Request):
    """Create a new reminder"""
    try:
        user = await get_current_user(req)
        user_id = user["user_id"]
        
        reminder_id = str(uuid.uuid4())
        reminder_doc = {
            "reminder_id": reminder_id,
            "user_id": user_id,
            "task": request.task,
            "reminder_time": request.reminder_time,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "completed": False,
        }
        
        await db.reminders.insert_one(reminder_doc)
        
        return {
            "id": reminder_id,
            "task": request.task,
            "reminder_time": request.reminder_time,
            "created_at": reminder_doc["created_at"],
            "user_id": user_id,
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Create reminder error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/reminders")
async def get_reminders(req: Request):
    """Get all reminders for the current user"""
    try:
        user = await get_current_user(req)
        
        reminders = await db.reminders.find(
            {"user_id": user["user_id"], "completed": False},
            {"_id": 0}
        ).sort("reminder_time", 1).to_list(100)
        
        return {"reminders": reminders}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Get reminders error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.delete("/reminders/{reminder_id}")
async def delete_reminder(reminder_id: str, req: Request):
    """Delete a reminder"""
    try:
        user = await get_current_user(req)
        
        result = await db.reminders.delete_one({
            "reminder_id": reminder_id,
            "user_id": user["user_id"]
        })
        
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Reminder not found")
        
        return {"message": "Reminder deleted"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Delete reminder error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# ============== STATUS ENDPOINTS ==============

@api_router.get("/")
async def root():
    return {"message": "Av Moin AI API", "version": "1.0.0"}

@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.model_dump()
    status_obj = StatusCheck(**status_dict)
    await db.status_checks.insert_one(status_obj.model_dump())
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    status_checks = await db.status_checks.find().to_list(1000)
    return [StatusCheck(**status_check) for status_check in status_checks]

# Include the router
app.include_router(api_router)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
