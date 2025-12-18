"""
AI Tutor Backend Server
- LLaMA 3 integration via Ollama or API
- Coqui TTS for natural voice
- Rhubarb lip sync data generation
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel
import os
import json
import subprocess
import uuid
import httpx
from pathlib import Path
from typing import Optional, List

# Try imports
try:
    from TTS.api import TTS
    TTS_AVAILABLE = True
except ImportError:
    TTS_AVAILABLE = False
    print("⚠️ Coqui TTS not installed. Run: pip install TTS")

try:
    import ollama
    OLLAMA_AVAILABLE = True
except ImportError:
    OLLAMA_AVAILABLE = False
    print("⚠️ Ollama not installed. Run: pip install ollama")

app = FastAPI(title="AI Tutor Server", version="2.0.0")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Directories
OUTPUT_DIR = Path("./tutor_output")
OUTPUT_DIR.mkdir(exist_ok=True)

# LLaMA API Config
LLAMA_API_KEY = "ef31ec55ba774c3f8629809b4d607095.G-NAQuks4yXd1Remt3d_17Zv"
LLAMA_API_URL = "https://api.llama-api.com/chat/completions"

# TTS Model (lazy load)
tts_model = None

def get_tts():
    global tts_model
    if tts_model is None and TTS_AVAILABLE:
        try:
            # Use a good English model
            tts_model = TTS("tts_models/en/ljspeech/tacotron2-DDC")
            print("✅ TTS model loaded")
        except Exception as e:
            print(f"❌ TTS load error: {e}")
    return tts_model


class ChatRequest(BaseModel):
    message: str
    history: List[dict] = []
    system_prompt: str = "You are a friendly AI tutor. Be helpful and encouraging."


class ChatResponse(BaseModel):
    response: str
    emotion: str


class TTSRequest(BaseModel):
    text: str
    voice: str = "default"  # 'male' or 'female' or 'default'


class TTSResponse(BaseModel):
    audio_url: str
    visemes: List[dict]
    duration: float


def detect_emotion(text: str) -> str:
    """Detect emotion from text for avatar expression"""
    text_lower = text.lower()
    
    happy_words = ['great', 'excellent', 'wonderful', 'fantastic', 'good job', 'well done', 'congratulations']
    thinking_words = ['think', 'consider', 'perhaps', 'maybe', 'interesting', 'hmm']
    concerned_words = ['sorry', 'unfortunately', 'difficult', 'challenge', 'mistake']
    
    if any(word in text_lower for word in happy_words):
        return 'happy'
    if any(word in text_lower for word in thinking_words):
        return 'thinking'
    if any(word in text_lower for word in concerned_words):
        return 'concerned'
    return 'neutral'


def generate_visemes(text: str, duration: float) -> List[dict]:
    """Generate lip sync viseme data from text"""
    visemes = []
    char_duration = duration / max(len(text), 1)
    current_time = 0
    
    viseme_map = {
        'a': 'A', 'e': 'E', 'i': 'I', 'o': 'O', 'u': 'U',
        'b': 'B', 'm': 'B', 'p': 'B',
        'f': 'F', 'v': 'F',
        't': 'D', 'd': 'D', 'n': 'D', 'l': 'D', 's': 'D',
        'k': 'G', 'g': 'G',
        'r': 'H', 'w': 'U', 'y': 'I'
    }
    
    for char in text.lower():
        if char.isalpha():
            viseme = viseme_map.get(char, 'X')
            visemes.append({"time": round(current_time, 3), "viseme": viseme})
        elif char == ' ':
            visemes.append({"time": round(current_time, 3), "viseme": "X"})
        current_time += char_duration
    
    return visemes


@app.get("/")
async def root():
    return {
        "service": "AI Tutor Server",
        "version": "2.0.0",
        "llama_available": True,
        "ollama_available": OLLAMA_AVAILABLE,
        "tts_available": TTS_AVAILABLE
    }


@app.get("/health")
async def health():
    return {"status": "healthy"}


@app.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """Chat with LLaMA 3"""
    
    # Try Ollama first (local), then API
    response_text = None
    
    if OLLAMA_AVAILABLE:
        try:
            # Use local Ollama
            messages = [{"role": "system", "content": request.system_prompt}]
            messages.extend(request.history[-10:])
            messages.append({"role": "user", "content": request.message})
            
            response = ollama.chat(model='llama3', messages=messages)
            response_text = response['message']['content']
            print("✅ Used Ollama (local)")
        except Exception as e:
            print(f"Ollama error: {e}")
    
    if not response_text:
        # Use LLaMA API
        try:
            async with httpx.AsyncClient() as client:
                messages = [{"role": "system", "content": request.system_prompt}]
                messages.extend(request.history[-10:])
                messages.append({"role": "user", "content": request.message})
                
                resp = await client.post(
                    LLAMA_API_URL,
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {LLAMA_API_KEY}"
                    },
                    json={
                        "model": "llama3.1-8b",
                        "messages": messages,
                        "max_tokens": 500,
                        "temperature": 0.7
                    },
                    timeout=30.0
                )
                
                if resp.status_code == 200:
                    data = resp.json()
                    response_text = data['choices'][0]['message']['content']
                    print("✅ Used LLaMA API")
                else:
                    raise Exception(f"API error: {resp.status_code}")
                    
        except Exception as e:
            print(f"LLaMA API error: {e}")
            response_text = "I'm here to help! What would you like to learn about today?"
    
    emotion = detect_emotion(response_text)
    
    return ChatResponse(response=response_text, emotion=emotion)


@app.post("/tts", response_model=TTSResponse)
async def text_to_speech(request: TTSRequest):
    """Convert text to speech with lip sync data"""
    
    if not request.text.strip():
        raise HTTPException(400, "Text cannot be empty")
    
    file_id = str(uuid.uuid4())[:8]
    audio_filename = f"speech_{file_id}.wav"
    audio_path = OUTPUT_DIR / audio_filename
    
    duration = len(request.text) * 0.06  # Approximate duration
    
    if TTS_AVAILABLE:
        try:
            tts = get_tts()
            if tts:
                tts.tts_to_file(text=request.text, file_path=str(audio_path))
                print(f"✅ Generated audio: {audio_filename}")
        except Exception as e:
            print(f"TTS error: {e}")
    
    # Generate viseme data
    visemes = generate_visemes(request.text, duration)
    
    # Try Rhubarb for better lip sync
    if audio_path.exists():
        try:
            lipsync_path = OUTPUT_DIR / f"lipsync_{file_id}.json"
            result = subprocess.run(
                ["rhubarb", str(audio_path), "-o", str(lipsync_path), "-f", "json"],
                capture_output=True, timeout=30
            )
            if result.returncode == 0 and lipsync_path.exists():
                with open(lipsync_path) as f:
                    rhubarb_data = json.load(f)
                visemes = rhubarb_data.get("mouthCues", visemes)
                print("✅ Used Rhubarb lip sync")
        except Exception as e:
            print(f"Rhubarb not available: {e}")
    
    return TTSResponse(
        audio_url=f"/audio/{audio_filename}",
        visemes=visemes,
        duration=duration
    )


@app.get("/audio/{filename}")
async def get_audio(filename: str):
    """Serve audio files"""
    audio_path = OUTPUT_DIR / filename
    if not audio_path.exists():
        raise HTTPException(404, "Audio not found")
    return FileResponse(audio_path, media_type="audio/wav")


if __name__ == "__main__":
    import uvicorn
    print("🚀 Starting AI Tutor Server...")
    print(f"   TTS: {'✅' if TTS_AVAILABLE else '❌'}")
    print(f"   Ollama: {'✅' if OLLAMA_AVAILABLE else '❌'}")
    uvicorn.run(app, host="0.0.0.0", port=8001)
