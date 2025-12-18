"""
Audio Extractor Module
Extracts audio from video files using FFmpeg for Whisper transcription.
Optimized for educational video content.
"""

import subprocess
import os
from pathlib import Path
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# FFmpeg path - update this if FFmpeg is installed in a different location
FFMPEG_PATH = r"C:\Users\kaif6\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-8.0.1-full_build\bin\ffmpeg.exe"
FFPROBE_PATH = r"C:\Users\kaif6\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-8.0.1-full_build\bin\ffprobe.exe"

# Check if FFmpeg exists at the specified path, otherwise try system PATH
if not os.path.exists(FFMPEG_PATH):
    FFMPEG_PATH = "ffmpeg"
    FFPROBE_PATH = "ffprobe"


def extract_audio(video_path: str, output_path: str = None) -> str:
    """
    Extract audio from video file using FFmpeg.
    
    Args:
        video_path: Path to the input video file
        output_path: Optional path for output audio file
        
    Returns:
        Path to the extracted audio file (WAV format, 16kHz mono - optimal for Whisper)
    """
    video_path = Path(video_path)
    
    if not video_path.exists():
        raise FileNotFoundError(f"Video file not found: {video_path}")
    
    # Generate output path if not provided
    if output_path is None:
        output_path = video_path.with_suffix('.wav')
    else:
        output_path = Path(output_path)
    
    # Ensure output directory exists
    output_path.parent.mkdir(parents=True, exist_ok=True)
    
    logger.info(f"Extracting audio from: {video_path}")
    logger.info(f"Output audio file: {output_path}")
    
    try:
        # FFmpeg command optimized for Whisper:
        # - 16kHz sample rate (Whisper's native rate)
        # - Mono channel (reduces processing time)
        # - WAV format (uncompressed, best quality for transcription)
        # - Normalize audio levels for better recognition
        command = [
            FFMPEG_PATH,
            '-i', str(video_path),           # Input video
            '-vn',                             # No video output
            '-acodec', 'pcm_s16le',           # PCM 16-bit encoding
            '-ar', '16000',                    # 16kHz sample rate (optimal for Whisper)
            '-ac', '1',                        # Mono channel
            '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11',  # Normalize audio levels
            '-y',                              # Overwrite output file
            str(output_path)
        ]
        
        # Run FFmpeg
        result = subprocess.run(
            command,
            capture_output=True,
            text=True,
            check=True
        )
        
        logger.info(f"Audio extraction successful: {output_path}")
        return str(output_path)
        
    except subprocess.CalledProcessError as e:
        logger.error(f"FFmpeg error: {e.stderr}")
        raise RuntimeError(f"Failed to extract audio: {e.stderr}")
    except FileNotFoundError:
        logger.error("FFmpeg not found. Please install FFmpeg.")
        raise RuntimeError("FFmpeg not installed. Please install FFmpeg first.")


def get_video_duration(video_path: str) -> float:
    """
    Get the duration of a video file in seconds.
    
    Args:
        video_path: Path to the video file
        
    Returns:
        Duration in seconds
    """
    try:
        command = [
            FFPROBE_PATH,
            '-v', 'error',
            '-show_entries', 'format=duration',
            '-of', 'default=noprint_wrappers=1:nokey=1',
            str(video_path)
        ]
        
        result = subprocess.run(command, capture_output=True, text=True, check=True)
        return float(result.stdout.strip())
        
    except Exception as e:
        logger.error(f"Failed to get video duration: {e}")
        return 0.0


def cleanup_audio(audio_path: str) -> None:
    """
    Remove temporary audio file after transcription.
    
    Args:
        audio_path: Path to the audio file to remove
    """
    try:
        if os.path.exists(audio_path):
            os.remove(audio_path)
            logger.info(f"Cleaned up temporary audio: {audio_path}")
    except Exception as e:
        logger.warning(f"Failed to cleanup audio file: {e}")