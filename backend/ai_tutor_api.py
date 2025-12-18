"""
AI Tutor Backend API
Provides Text-to-Speech with Coqui TTS and Lip Sync data generation
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel
import os
import json
import subprocess
import tempfile
import uuid
from pathlib import Path

# Try to import TTS (Coqui)
try:
    from TTS.api import TTS
    TTS_AVAILABLE = True
except ImportError:
    TTS_AVAILABLE = False
    print("Warning: Coqui TTS not installed. Using fallback.")

app = FastAPI(title="AI Tutor API", version="1.0.0")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Output directory for audio files
OUTPUT_DIR = Path("./tutor_audio")
OUTPUT_DIR.mkdir(exist_ok=True)

# Initialize TTS model (lazy loading)
tts_model = None

def get_tts_model():
    global tts_model
    if tts_model is None and TTS_AVAILABLE:
        try:
            # Use a natural-sounding model
            tts_model = TTS("tts_models/en/ljspeech/tacotron2-DDC")
        except Exception as e:
            print(f"Failed to load TTS model: {e}")
    return tts_model


class TTSRequest(BaseModel):
    text: str
    speed: float = 1.0
    generate_lipsync: bool = True


class LipSyncData(BaseModel):
    audio_url: str
    visemes: list
    duration: float


# Simple viseme generation (fallback when Rhubarb not available)
def generate_simple_visemes(text: str, duration: float) -> list:
    """Generate approximate viseme timing from text"""
    visemes = []
    char_duration = duration / max(len(text), 1)
    current_time = 0
    
    viseme_map = {
        'a': 'A', 'e': 'E', 'i': 'C', 'o': 'B', 'u': 'D',
        'b': 'B', 'm': 'B', 'p': 'B',
        'f': 'F', 'v': 'F',
        't': 'D', 'd': 'D', 'n': 'D', 'l': 'D', 's': 'D', 'z': 'D',
        'k': 'G', 'g': 'G',
        'j': 'C', 'y': 'C',
        'r': 'H',
        'w': 'B', 'q': 'B',
    }
    
    for char in text.lower():
        if char.isalpha():
            viseme = viseme_map.get(char, 'X')
            visemes.append({
                "time": round(current_time, 3),
                "viseme": viseme
            })
        elif char == ' ':
            visemes.append({
                "time": round(current_time, 3),
                "viseme": "X"
            })
        current_time += char_duration
    
    return visemes


def run_rhubarb(audio_path: str, output_path: str) -> list:
    """Run Rhubarb Lip Sync to generate viseme data"""
    try:
        # Check if Rhubarb is available
        result = subprocess.run(
            ["rhubarb", audio_path, "-o", output_path, "-f", "json"],
            capture_output=True,
            text=True,
            timeout=60
        )
        
        if result.returncode == 0 and os.path.exists(output_path):
            with open(output_path, 'r') as f:
                data = json.load(f)
            return data.get("mouthCues", [])
    except FileNotFoundError:
        print("Rhubarb not found, using simple viseme generation")
    except Exception as e:
        print(f"Rhubarb error: {e}")
    
    return None


@app.get("/")
async def root():
    return {
        "service": "AI Tutor API",
        "version": "1.0.0",
        "tts_available": TTS_AVAILABLE,
        "endpoints": ["/tts", "/health"]
    }


@app.get("/health")
async def health_check():
    return {"status": "healthy", "tts_available": TTS_AVAILABLE}


@app.post("/tts", response_model=LipSyncData)
async def text_to_speech(request: TTSRequest):
    """
    Convert text to speech and generate lip sync data
    """
    if not request.text.strip():
        raise HTTPException(status_code=400, detail="Text cannot be empty")
    
    # Generate unique filename
    file_id = str(uuid.uuid4())[:8]
    audio_filename = f"speech_{file_id}.wav"
    audio_path = OUTPUT_DIR / audio_filename
    
    try:
        # Generate speech
        model = get_tts_model()
        
        if model:
            # Use Coqui TTS
            model.tts_to_file(
                text=request.text,
                file_path=str(audio_path),
                speed=request.speed
            )
        else:
            # Fallback: Use system TTS or return error
            raise HTTPException(
                status_code=503, 
                detail="TTS not available. Install Coqui TTS: pip install TTS"
            )
        
        # Get audio duration (approximate)
        duration = len(request.text) * 0.08 / request.speed  # ~80ms per character
        
        # Generate lip sync data
        visemes = []
        if request.generate_lipsync:
            # Try Rhubarb first
            lipsync_path = OUTPUT_DIR / f"lipsync_{file_id}.json"
            rhubarb_visemes = run_rhubarb(str(audio_path), str(lipsync_path))
            
            if rhubarb_visemes:
                visemes = rhubarb_visemes
            else:
                # Fallback to simple generation
                visemes = generate_simple_visemes(request.text, duration)
        
        return LipSyncData(
            audio_url=f"/audio/{audio_filename}",
            visemes=visemes,
            duration=duration
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/audio/{filename}")
async def get_audio(filename: str):
    """Serve generated audio files"""
    audio_path = OUTPUT_DIR / filename
    
    if not audio_path.exists():
        raise HTTPException(status_code=404, detail="Audio file not found")
    
    return FileResponse(
        audio_path,
        media_type="audio/wav",
        headers={"Cache-Control": "public, max-age=3600"}
    )


@app.delete("/audio/{filename}")
async def delete_audio(filename: str):
    """Delete audio file after use"""
    audio_path = OUTPUT_DIR / filename
    
    if audio_path.exists():
        os.remove(audio_path)
        return {"status": "deleted"}
    
    return {"status": "not_found"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
