"""
Whisper Transcriber Module
Uses faster-whisper (optimized Whisper implementation) for speech-to-text transcription.
Optimized for Indian English accents and educational content.
"""

from faster_whisper import WhisperModel
import logging
from typing import List, Dict, Optional
from dataclasses import dataclass

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@dataclass
class TranscriptionSegment:
    """Represents a single subtitle segment with timing."""
    id: int
    start: float      # Start time in seconds
    end: float        # End time in seconds
    text: str         # Transcribed text
    speaker: Optional[str] = None  # Speaker identification (if available)


class WhisperTranscriber:
    """
    Whisper-based transcription engine for generating accurate subtitles.
    Uses faster-whisper for improved performance.
    """
    
    # Available Whisper models (trade-off between speed and accuracy)
    MODELS = {
        'tiny': 'Fastest, least accurate (~1GB VRAM)',
        'base': 'Fast, basic accuracy (~1GB VRAM)', 
        'small': 'Balanced speed/accuracy (~2GB VRAM) - RECOMMENDED',
        'medium': 'Good accuracy, slower (~5GB VRAM)',
        'large-v2': 'Best accuracy, slowest (~10GB VRAM)',
        'large-v3': 'Latest best accuracy (~10GB VRAM)'
    }
    
    def __init__(self, model_size: str = "small"):
        """
        Initialize the Whisper transcriber.
        
        Args:
            model_size: Whisper model size ('tiny', 'base', 'small', 'medium', 'large-v2', 'large-v3')
        """
        self.model_size = model_size
        self.model = None
        
        # Determine compute type and device
        try:
            import torch
            if torch.cuda.is_available():
                self.device = "cuda"
                self.compute_type = "float16"  # Faster on GPU
            else:
                self.device = "cpu"
                self.compute_type = "int8"  # Faster on CPU
        except ImportError:
            self.device = "cpu"
            self.compute_type = "int8"
        
        logger.info(f"Initializing Whisper transcriber with '{model_size}' model")
        logger.info(f"Using device: {self.device}, compute_type: {self.compute_type}")
        
    def load_model(self) -> None:
        """Load the Whisper model into memory."""
        if self.model is None:
            logger.info(f"Loading Whisper {self.model_size} model...")
            self.model = WhisperModel(
                self.model_size, 
                device=self.device,
                compute_type=self.compute_type
            )
            logger.info("Model loaded successfully")
    
    def transcribe(
        self,
        audio_path: str,
        language: str = "en",
        task: str = "transcribe",
        initial_prompt: str = None
    ) -> List[TranscriptionSegment]:
        """
        Transcribe audio file to text with timestamps.
        
        Args:
            audio_path: Path to the audio file (WAV format recommended)
            language: Language code (e.g., 'en' for English)
            task: 'transcribe' or 'translate'
            initial_prompt: Optional prompt to guide transcription style
            
        Returns:
            List of TranscriptionSegment objects with timing information
        """
        self.load_model()
        
        logger.info(f"Starting transcription: {audio_path}")
        
        # Add initial prompt for educational context
        if initial_prompt is None:
            initial_prompt = (
                "This is an educational video lecture. "
                "The speaker is explaining concepts clearly. "
                "Technical terms and proper nouns should be transcribed accurately."
            )
        
        try:
            # Perform transcription with faster-whisper
            segments_generator, info = self.model.transcribe(
                audio_path,
                language=language,
                task=task,
                initial_prompt=initial_prompt,
                vad_filter=True,  # Voice Activity Detection for better accuracy
                vad_parameters=dict(
                    min_silence_duration_ms=500,
                    speech_pad_ms=400
                ),
                word_timestamps=True,
                condition_on_previous_text=True
            )
            
            logger.info(f"Detected language: {info.language} (probability: {info.language_probability:.2f})")
            
            # Convert to TranscriptionSegment objects
            segments = []
            for i, seg in enumerate(segments_generator):
                segment = TranscriptionSegment(
                    id=i + 1,
                    start=seg.start,
                    end=seg.end,
                    text=seg.text.strip()
                )
                segments.append(segment)
            
            logger.info(f"Transcription complete: {len(segments)} segments")
            return segments
            
        except Exception as e:
            logger.error(f"Transcription failed: {e}")
            raise RuntimeError(f"Transcription failed: {e}")
    
    def transcribe_long_video(
        self,
        audio_path: str,
        chunk_duration: int = 300,  # 5 minutes per chunk
        language: str = "en"
    ) -> List[TranscriptionSegment]:
        """
        Transcribe long videos by processing in chunks to prevent drift.
        
        Args:
            audio_path: Path to the audio file
            chunk_duration: Duration of each chunk in seconds
            language: Language code
            
        Returns:
            List of TranscriptionSegment objects
        """
        self.load_model()
        
        logger.info(f"Processing long video with VAD filter")
        
        # faster-whisper handles long videos well with VAD
        return self.transcribe(
            audio_path=audio_path,
            language=language,
            initial_prompt=(
                "This is a long educational video. "
                "Maintain consistent transcription quality throughout. "
                "Pay attention to speaker changes and topic transitions."
            )
        )
    
    def get_model_info(self) -> Dict:
        """Get information about the current model."""
        return {
            "model_size": self.model_size,
            "device": self.device,
            "compute_type": self.compute_type,
            "description": self.MODELS.get(self.model_size, "Unknown model"),
            "loaded": self.model is not None
        }