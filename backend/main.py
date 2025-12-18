"""
FastAPI Backend for Automatic Subtitle Generation
Provides API endpoints for video upload, transcription, and subtitle generation.
Designed for hearing support accessibility features.
"""

from fastapi import FastAPI, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
import os
import uuid
import shutil
from pathlib import Path
from typing import Optional
import logging
import asyncio

from audio_extractor import extract_audio, get_video_duration, cleanup_audio
from whisper_transcriber import WhisperTranscriber
from subtitle_generator import generate_subtitles, segments_to_json, generate_vtt, generate_srt
from translator import translate_segments, get_supported_languages, TranslatedSegment

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="Subtitle Generation API",
    description="Automatic subtitle generation for hearing support using OpenAI Whisper",
    version="1.0.0"
)

# CORS configuration for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Directory configuration
UPLOAD_DIR = Path("uploads")
SUBTITLE_DIR = UPLOAD_DIR / "subtitles"
AUDIO_DIR = UPLOAD_DIR / "audio"

# Create directories
UPLOAD_DIR.mkdir(exist_ok=True)
SUBTITLE_DIR.mkdir(exist_ok=True)
AUDIO_DIR.mkdir(exist_ok=True)

# Serve static files (subtitles)
app.mount("/subtitles", StaticFiles(directory=str(SUBTITLE_DIR)), name="subtitles")
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

# Initialize Whisper transcriber (lazy loading)
transcriber: Optional[WhisperTranscriber] = None

def get_transcriber(model_size: str = "base") -> WhisperTranscriber:
    """Get or create the Whisper transcriber instance."""
    global transcriber
    if transcriber is None:
        # Model options (speed vs accuracy):
        # - 'tiny': Fastest (~10x realtime), basic accuracy
        # - 'base': Fast (~7x realtime), good accuracy - RECOMMENDED
        # - 'small': Balanced (~4x realtime), better accuracy
        # - 'medium': Slower (~2x realtime), high accuracy
        transcriber = WhisperTranscriber(model_size=model_size)
    return transcriber


# Store processing status
processing_status = {}


@app.get("/")
async def root():
    """API health check endpoint."""
    return {
        "status": "healthy",
        "service": "Subtitle Generation API",
        "version": "1.0.0"
    }


@app.get("/api/health")
async def health_check():
    """Health check endpoint for frontend auto-generation feature."""
    return {
        "status": "healthy",
        "ready": True,
        "service": "Subtitle Generation API"
    }


@app.get("/api/model-info")
async def get_model_info():
    """Get information about the Whisper model."""
    try:
        trans = get_transcriber()
        return trans.get_model_info()
    except Exception as e:
        return {"error": str(e), "loaded": False}


@app.post("/api/generate-subtitles")
async def generate_subtitles_endpoint(
    background_tasks: BackgroundTasks,
    video: UploadFile = File(...),
    language: str = "en",
    model_size: str = "base"  # Changed to 'base' for faster processing
):
    """
    Upload a video and generate subtitles.
    
    Args:
        video: Video file (MP4, WebM, AVI, MOV)
        language: Language code (default: 'en' for English)
        model_size: Whisper model size (tiny, base, small, medium, large)
        
    Returns:
        Job ID for tracking progress and subtitle file paths
    """
    # Validate file type
    allowed_types = ['video/mp4', 'video/webm', 'video/avi', 'video/quicktime', 'video/x-msvideo']
    if video.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file type. Allowed: MP4, WebM, AVI, MOV"
        )
    
    # Generate unique job ID
    job_id = str(uuid.uuid4())
    
    # Save uploaded video
    video_filename = f"{job_id}_{video.filename}"
    video_path = UPLOAD_DIR / video_filename
    
    try:
        with open(video_path, "wb") as buffer:
            shutil.copyfileobj(video.file, buffer)
        logger.info(f"Video saved: {video_path}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save video: {e}")
    
    # Initialize processing status
    processing_status[job_id] = {
        "status": "queued",
        "progress": 0,
        "message": "Video uploaded, starting processing...",
        "video_path": str(video_path),
        "subtitles": None
    }
    
    # Start background processing
    background_tasks.add_task(
        process_video_subtitles,
        job_id,
        str(video_path),
        language,
        model_size
    )
    
    return {
        "job_id": job_id,
        "status": "processing",
        "message": "Video uploaded successfully. Subtitle generation started."
    }


async def process_video_subtitles(
    job_id: str,
    video_path: str,
    language: str,
    model_size: str
):
    """
    Background task to process video and generate subtitles.
    """
    try:
        # Update status: Extracting audio
        processing_status[job_id].update({
            "status": "extracting_audio",
            "progress": 10,
            "message": "Extracting audio from video..."
        })
        
        # Extract audio
        audio_path = str(AUDIO_DIR / f"{job_id}.wav")
        extract_audio(video_path, audio_path)
        
        # Update status: Transcribing
        processing_status[job_id].update({
            "status": "transcribing",
            "progress": 30,
            "message": "Transcribing audio with Whisper AI..."
        })
        
        # Get video duration for progress estimation
        duration = get_video_duration(video_path)
        
        # Initialize transcriber with specified model
        trans = WhisperTranscriber(model_size=model_size)
        
        # Transcribe audio
        if duration > 600:  # More than 10 minutes
            segments = trans.transcribe_long_video(audio_path, language=language)
        else:
            segments = trans.transcribe(audio_path, language=language)
        
        # Update status: Generating subtitles
        processing_status[job_id].update({
            "status": "generating_subtitles",
            "progress": 80,
            "message": "Generating subtitle files..."
        })
        
        # Generate subtitle files
        base_subtitle_path = SUBTITLE_DIR / job_id
        subtitle_result = generate_subtitles(segments, str(base_subtitle_path))
        
        # Cleanup temporary audio file
        cleanup_audio(audio_path)
        
        # Update status: Complete
        processing_status[job_id].update({
            "status": "complete",
            "progress": 100,
            "message": "Subtitles generated successfully!",
            "subtitles": {
                "srt": f"/subtitles/{job_id}.srt",
                "vtt": f"/subtitles/{job_id}.vtt",
                "segment_count": subtitle_result["segment_count"]
            },
            "segments": segments_to_json(segments)
        })
        
        logger.info(f"Job {job_id} completed successfully")
        
    except Exception as e:
        logger.error(f"Job {job_id} failed: {e}")
        processing_status[job_id].update({
            "status": "error",
            "progress": 0,
            "message": f"Error: {str(e)}",
            "error": str(e)
        })


@app.get("/api/status/{job_id}")
async def get_job_status(job_id: str):
    """
    Get the status of a subtitle generation job.
    
    Args:
        job_id: The job ID returned from generate-subtitles endpoint
        
    Returns:
        Current status, progress, and results if complete
    """
    if job_id not in processing_status:
        raise HTTPException(status_code=404, detail="Job not found")
    
    return processing_status[job_id]


@app.get("/api/subtitles/{job_id}/{format}")
async def get_subtitle_file(job_id: str, format: str):
    """
    Download generated subtitle file.
    
    Args:
        job_id: The job ID
        format: 'srt' or 'vtt'
        
    Returns:
        Subtitle file download
    """
    if format not in ['srt', 'vtt']:
        raise HTTPException(status_code=400, detail="Format must be 'srt' or 'vtt'")
    
    file_path = SUBTITLE_DIR / f"{job_id}.{format}"
    
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Subtitle file not found")
    
    return FileResponse(
        path=str(file_path),
        filename=f"subtitles.{format}",
        media_type="text/plain"
    )


@app.post("/api/transcribe-existing")
async def transcribe_existing_video(
    video_url: str,
    language: str = "en"
):
    """
    Generate subtitles for an existing video URL.
    Useful for videos already uploaded to the platform.
    """
    # This endpoint can be extended to handle videos from URLs
    # For now, return a placeholder
    return {
        "message": "This endpoint is for transcribing existing videos",
        "video_url": video_url,
        "language": language
    }


@app.delete("/api/cleanup/{job_id}")
async def cleanup_job(job_id: str):
    """
    Clean up files associated with a job.
    """
    try:
        # Remove video file
        for file in UPLOAD_DIR.glob(f"{job_id}*"):
            file.unlink()
        
        # Remove subtitle files
        for file in SUBTITLE_DIR.glob(f"{job_id}*"):
            file.unlink()
        
        # Remove audio file
        for file in AUDIO_DIR.glob(f"{job_id}*"):
            file.unlink()
        
        # Remove from status
        if job_id in processing_status:
            del processing_status[job_id]
        
        return {"message": "Cleanup successful"}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Cleanup failed: {e}")


# ============== MULTI-LANGUAGE SUBTITLE SUPPORT ==============

@app.get("/api/languages")
async def get_available_languages():
    """
    Get list of supported languages for subtitle translation.
    
    Returns:
        Dictionary of language codes and names
    """
    return {
        "languages": get_supported_languages(),
        "default": "en"
    }


@app.post("/api/translate-subtitles/{job_id}")
async def translate_subtitles_endpoint(
    job_id: str,
    target_language: str,
    background_tasks: BackgroundTasks
):
    """
    Translate existing subtitles to a new language.
    
    Args:
        job_id: The original job ID with English subtitles
        target_language: Target language code (e.g., 'hi' for Hindi)
        
    Returns:
        Translation job status
    """
    # Check if original job exists and is complete
    if job_id not in processing_status:
        raise HTTPException(status_code=404, detail="Original subtitle job not found")
    
    original_status = processing_status[job_id]
    if original_status.get("status") != "complete":
        raise HTTPException(status_code=400, detail="Original subtitles not ready yet")
    
    if not original_status.get("segments"):
        raise HTTPException(status_code=400, detail="No segments found for translation")
    
    # Validate target language
    supported = get_supported_languages()
    if target_language not in supported:
        raise HTTPException(
            status_code=400, 
            detail=f"Language '{target_language}' not supported. Supported: {list(supported.keys())}"
        )
    
    # Create translation job ID
    translation_job_id = f"{job_id}_{target_language}"
    
    # Initialize translation status
    processing_status[translation_job_id] = {
        "status": "translating",
        "progress": 0,
        "message": f"Translating to {supported[target_language]}...",
        "source_job": job_id,
        "target_language": target_language
    }
    
    # Start background translation
    background_tasks.add_task(
        process_translation,
        job_id,
        translation_job_id,
        target_language,
        original_status["segments"]
    )
    
    return {
        "translation_job_id": translation_job_id,
        "status": "translating",
        "target_language": target_language,
        "language_name": supported[target_language]
    }


async def process_translation(
    original_job_id: str,
    translation_job_id: str,
    target_language: str,
    segments_data: list
):
    """
    Background task to translate subtitles.
    """
    try:
        from whisper_transcriber import TranscriptionSegment
        
        # Convert segment dicts back to objects
        segments = [
            TranscriptionSegment(
                id=s["id"],
                start=s["start"],
                end=s["end"],
                text=s["text"],
                speaker=s.get("speaker")
            )
            for s in segments_data
        ]
        
        # Update progress
        processing_status[translation_job_id].update({
            "progress": 20,
            "message": f"Translating {len(segments)} segments..."
        })
        
        # Translate segments
        translated = translate_segments(segments, target_language, source_lang='en')
        
        # Update progress
        processing_status[translation_job_id].update({
            "progress": 80,
            "message": "Generating translated subtitle files..."
        })
        
        # Generate translated subtitle files
        base_path = SUBTITLE_DIR / f"{original_job_id}_{target_language}"
        
        # Convert TranslatedSegment to format expected by generators
        translated_for_gen = [
            TranscriptionSegment(
                id=t.id,
                start=t.start,
                end=t.end,
                text=t.text
            )
            for t in translated
        ]
        
        srt_path = generate_srt(translated_for_gen, str(base_path.with_suffix('.srt')))
        vtt_path = generate_vtt(translated_for_gen, str(base_path.with_suffix('.vtt')))
        
        # Update status: Complete
        processing_status[translation_job_id].update({
            "status": "complete",
            "progress": 100,
            "message": f"Translation to {get_supported_languages()[target_language]} complete!",
            "subtitles": {
                "srt": f"/subtitles/{original_job_id}_{target_language}.srt",
                "vtt": f"/subtitles/{original_job_id}_{target_language}.vtt",
                "language": target_language,
                "segment_count": len(translated)
            }
        })
        
        logger.info(f"Translation job {translation_job_id} completed")
        
    except Exception as e:
        logger.error(f"Translation job {translation_job_id} failed: {e}")
        processing_status[translation_job_id].update({
            "status": "error",
            "progress": 0,
            "message": f"Translation error: {str(e)}",
            "error": str(e)
        })


@app.get("/api/subtitles/{job_id}/{language}/{format}")
async def get_translated_subtitle_file(job_id: str, language: str, format: str):
    """
    Download translated subtitle file.
    
    Args:
        job_id: The original job ID
        language: Language code (e.g., 'en', 'hi', 'ta')
        format: 'srt' or 'vtt'
        
    Returns:
        Subtitle file download
    """
    if format not in ['srt', 'vtt']:
        raise HTTPException(status_code=400, detail="Format must be 'srt' or 'vtt'")
    
    # For English, use original file
    if language == 'en':
        file_path = SUBTITLE_DIR / f"{job_id}.{format}"
    else:
        file_path = SUBTITLE_DIR / f"{job_id}_{language}.{format}"
    
    if not file_path.exists():
        raise HTTPException(
            status_code=404, 
            detail=f"Subtitle file not found for language '{language}'. Generate translation first."
        )
    
    lang_name = get_supported_languages().get(language, language)
    
    return FileResponse(
        path=str(file_path),
        filename=f"subtitles_{language}.{format}",
        media_type="text/plain",
        headers={"X-Language": lang_name}
    )


@app.get("/api/available-subtitles/{job_id}")
async def get_available_subtitle_languages(job_id: str):
    """
    Get list of available subtitle languages for a video.
    
    Args:
        job_id: The job ID
        
    Returns:
        List of available languages with their subtitle URLs
    """
    available = []
    supported = get_supported_languages()
    
    # Check English (original)
    en_path = SUBTITLE_DIR / f"{job_id}.vtt"
    if en_path.exists():
        available.append({
            "code": "en",
            "name": "English",
            "vtt": f"/subtitles/{job_id}.vtt",
            "srt": f"/subtitles/{job_id}.srt",
            "is_original": True
        })
    
    # Check translated versions
    for lang_code, lang_name in supported.items():
        if lang_code == 'en':
            continue
        
        vtt_path = SUBTITLE_DIR / f"{job_id}_{lang_code}.vtt"
        if vtt_path.exists():
            available.append({
                "code": lang_code,
                "name": lang_name,
                "vtt": f"/subtitles/{job_id}_{lang_code}.vtt",
                "srt": f"/subtitles/{job_id}_{lang_code}.srt",
                "is_original": False
            })
    
    return {
        "job_id": job_id,
        "available_languages": available,
        "total": len(available)
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)