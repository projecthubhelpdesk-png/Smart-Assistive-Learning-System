"""
Subtitle Generator Module
Generates SRT and VTT subtitle files from transcription segments.
Optimized for accessibility and readability.
"""

import os
from pathlib import Path
from typing import List
from whisper_transcriber import TranscriptionSegment
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def format_timestamp_srt(seconds: float) -> str:
    """
    Format seconds to SRT timestamp format: HH:MM:SS,mmm
    
    Args:
        seconds: Time in seconds
        
    Returns:
        Formatted timestamp string
    """
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    milliseconds = int((seconds % 1) * 1000)
    
    return f"{hours:02d}:{minutes:02d}:{secs:02d},{milliseconds:03d}"


def format_timestamp_vtt(seconds: float) -> str:
    """
    Format seconds to VTT timestamp format: HH:MM:SS.mmm
    
    Args:
        seconds: Time in seconds
        
    Returns:
        Formatted timestamp string
    """
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    milliseconds = int((seconds % 1) * 1000)
    
    return f"{hours:02d}:{minutes:02d}:{secs:02d}.{milliseconds:03d}"


def split_long_text(text: str, max_chars: int = 42) -> List[str]:
    """
    Split long text into multiple lines for better readability.
    Subtitles should have max 2 lines, ~42 chars per line.
    
    Args:
        text: Text to split
        max_chars: Maximum characters per line
        
    Returns:
        List of text lines
    """
    words = text.split()
    lines = []
    current_line = []
    current_length = 0
    
    for word in words:
        word_length = len(word) + (1 if current_line else 0)
        
        if current_length + word_length <= max_chars:
            current_line.append(word)
            current_length += word_length
        else:
            if current_line:
                lines.append(' '.join(current_line))
            current_line = [word]
            current_length = len(word)
    
    if current_line:
        lines.append(' '.join(current_line))
    
    # Limit to 2 lines max for accessibility
    if len(lines) > 2:
        # Combine into 2 lines
        mid = len(lines) // 2
        lines = [
            ' '.join(lines[:mid]),
            ' '.join(lines[mid:])
        ]
    
    return lines


def generate_srt(
    segments: List[TranscriptionSegment],
    output_path: str
) -> str:
    """
    Generate SRT subtitle file from transcription segments.
    
    SRT Format:
    1
    00:00:00,000 --> 00:00:02,500
    Subtitle text here
    
    Args:
        segments: List of transcription segments
        output_path: Path for output SRT file
        
    Returns:
        Path to generated SRT file
    """
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    
    logger.info(f"Generating SRT file: {output_path}")
    
    srt_content = []
    
    for segment in segments:
        # Segment number
        srt_content.append(str(segment.id))
        
        # Timestamps
        start_time = format_timestamp_srt(segment.start)
        end_time = format_timestamp_srt(segment.end)
        srt_content.append(f"{start_time} --> {end_time}")
        
        # Text (split into readable lines)
        lines = split_long_text(segment.text)
        srt_content.append('\n'.join(lines))
        
        # Empty line between segments
        srt_content.append('')
    
    # Write to file
    with open(output_path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(srt_content))
    
    logger.info(f"SRT file generated: {output_path}")
    return str(output_path)


def generate_vtt(
    segments: List[TranscriptionSegment],
    output_path: str,
    include_styling: bool = True
) -> str:
    """
    Generate WebVTT subtitle file from transcription segments.
    VTT supports styling and is preferred for web video players.
    
    Args:
        segments: List of transcription segments
        output_path: Path for output VTT file
        include_styling: Whether to include accessibility styling
        
    Returns:
        Path to generated VTT file
    """
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    
    logger.info(f"Generating VTT file: {output_path}")
    
    vtt_content = ["WEBVTT", ""]
    
    # Add accessibility-focused styling
    if include_styling:
        vtt_content.extend([
            "STYLE",
            "::cue {",
            "  background-color: rgba(0, 0, 0, 0.8);",
            "  color: #ffffff;",
            "  font-family: Arial, sans-serif;",
            "  font-size: 1.2em;",
            "  line-height: 1.4;",
            "  padding: 0.5em;",
            "  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.5);",
            "}",
            ""
        ])
    
    for segment in segments:
        # Timestamps
        start_time = format_timestamp_vtt(segment.start)
        end_time = format_timestamp_vtt(segment.end)
        vtt_content.append(f"{start_time} --> {end_time}")
        
        # Text (split into readable lines)
        lines = split_long_text(segment.text)
        vtt_content.append('\n'.join(lines))
        
        # Empty line between segments
        vtt_content.append('')
    
    # Write to file
    with open(output_path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(vtt_content))
    
    logger.info(f"VTT file generated: {output_path}")
    return str(output_path)


def generate_subtitles(
    segments: List[TranscriptionSegment],
    base_output_path: str
) -> dict:
    """
    Generate both SRT and VTT subtitle files.
    
    Args:
        segments: List of transcription segments
        base_output_path: Base path for output files (without extension)
        
    Returns:
        Dictionary with paths to generated files
    """
    base_path = Path(base_output_path)
    
    srt_path = generate_srt(segments, base_path.with_suffix('.srt'))
    vtt_path = generate_vtt(segments, base_path.with_suffix('.vtt'))
    
    return {
        "srt": srt_path,
        "vtt": vtt_path,
        "segment_count": len(segments)
    }


def segments_to_json(segments: List[TranscriptionSegment]) -> List[dict]:
    """
    Convert segments to JSON-serializable format for API response.
    
    Args:
        segments: List of transcription segments
        
    Returns:
        List of dictionaries
    """
    return [
        {
            "id": seg.id,
            "start": seg.start,
            "end": seg.end,
            "text": seg.text,
            "speaker": seg.speaker
        }
        for seg in segments
    ]