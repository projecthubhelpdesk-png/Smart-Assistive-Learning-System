"""
Translation Module for Multi-language Subtitle Support
Uses free translation APIs to translate subtitles to multiple languages.
"""

import logging
from typing import List, Dict, Optional
from dataclasses import dataclass
import json
import urllib.request
import urllib.parse

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Supported languages for translation
SUPPORTED_LANGUAGES = {
    'en': 'English',
    'hi': 'Hindi',
    'ta': 'Tamil',
    'te': 'Telugu',
    'kn': 'Kannada',
    'ml': 'Malayalam',
    'mr': 'Marathi',
    'bn': 'Bengali',
    'gu': 'Gujarati',
    'pa': 'Punjabi',
    'ur': 'Urdu',
    'es': 'Spanish',
    'fr': 'French',
    'de': 'German',
    'zh': 'Chinese',
    'ja': 'Japanese',
    'ko': 'Korean',
    'ar': 'Arabic',
    'pt': 'Portuguese',
    'ru': 'Russian'
}


@dataclass
class TranslatedSegment:
    """Represents a translated subtitle segment."""
    id: int
    start: float
    end: float
    text: str
    original_text: str
    language: str


def translate_text_google(text: str, target_lang: str, source_lang: str = 'en') -> str:
    """
    Translate text using Google Translate (free, unofficial API).
    
    Args:
        text: Text to translate
        target_lang: Target language code
        source_lang: Source language code
        
    Returns:
        Translated text
    """
    if not text.strip():
        return text
    
    if target_lang == source_lang:
        return text
    
    try:
        # Use Google Translate unofficial API
        url = "https://translate.googleapis.com/translate_a/single"
        params = {
            'client': 'gtx',
            'sl': source_lang,
            'tl': target_lang,
            'dt': 't',
            'q': text
        }
        
        full_url = f"{url}?{urllib.parse.urlencode(params)}"
        
        req = urllib.request.Request(full_url)
        req.add_header('User-Agent', 'Mozilla/5.0')
        
        with urllib.request.urlopen(req, timeout=10) as response:
            result = json.loads(response.read().decode('utf-8'))
            
            # Extract translated text from response
            if result and result[0]:
                translated = ''.join([part[0] for part in result[0] if part[0]])
                return translated
            
        return text
        
    except Exception as e:
        logger.warning(f"Translation failed for '{text[:50]}...': {e}")
        return text


def translate_segments(
    segments: List,
    target_lang: str,
    source_lang: str = 'en',
    batch_size: int = 10
) -> List[TranslatedSegment]:
    """
    Translate all subtitle segments to target language.
    
    Args:
        segments: List of TranscriptionSegment objects
        target_lang: Target language code
        source_lang: Source language code
        batch_size: Number of segments to translate at once
        
    Returns:
        List of TranslatedSegment objects
    """
    if target_lang == source_lang:
        # No translation needed, return as-is
        return [
            TranslatedSegment(
                id=seg.id,
                start=seg.start,
                end=seg.end,
                text=seg.text,
                original_text=seg.text,
                language=source_lang
            )
            for seg in segments
        ]
    
    logger.info(f"Translating {len(segments)} segments from {source_lang} to {target_lang}")
    
    translated_segments = []
    
    for i, seg in enumerate(segments):
        try:
            translated_text = translate_text_google(seg.text, target_lang, source_lang)
            
            translated_segments.append(TranslatedSegment(
                id=seg.id,
                start=seg.start,
                end=seg.end,
                text=translated_text,
                original_text=seg.text,
                language=target_lang
            ))
            
            if (i + 1) % 10 == 0:
                logger.info(f"Translated {i + 1}/{len(segments)} segments")
                
        except Exception as e:
            logger.error(f"Failed to translate segment {seg.id}: {e}")
            # Keep original text on failure
            translated_segments.append(TranslatedSegment(
                id=seg.id,
                start=seg.start,
                end=seg.end,
                text=seg.text,
                original_text=seg.text,
                language=target_lang
            ))
    
    logger.info(f"Translation complete: {len(translated_segments)} segments")
    return translated_segments


def get_supported_languages() -> Dict[str, str]:
    """Get dictionary of supported language codes and names."""
    return SUPPORTED_LANGUAGES.copy()


def is_language_supported(lang_code: str) -> bool:
    """Check if a language code is supported."""
    return lang_code.lower() in SUPPORTED_LANGUAGES
