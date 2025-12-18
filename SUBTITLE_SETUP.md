# Automatic Subtitle Generation System

## Overview
This system automatically generates accurate subtitles for educational videos using OpenAI Whisper (open-source, local). Designed specifically for **Hearing Support** accessibility.

## Features
- ✅ Automatic speech-to-text transcription
- ✅ Time-synchronized subtitles (.SRT and .VTT formats)
- ✅ Optimized for Indian English accents
- ✅ Handles long videos without drift
- ✅ Adjustable subtitle styling (font size, color, background)
- ✅ High contrast accessibility options
- ✅ Segment replay functionality
- ✅ Works offline (no cloud APIs)

---

## Prerequisites

### 1. Python 3.8+
Download from: https://python.org

### 2. FFmpeg
FFmpeg is required for audio extraction.

**Windows:**
```bash
# Using Chocolatey
choco install ffmpeg

# Or download manually from https://ffmpeg.org/download.html
# Add to PATH after installation
```

**Linux:**
```bash
sudo apt update
sudo apt install ffmpeg
```

**Mac:**
```bash
brew install ffmpeg
```

### 3. GPU (Optional but Recommended)
- NVIDIA GPU with CUDA support significantly speeds up transcription
- Without GPU, transcription uses CPU (slower but works)

---

## Installation

### Step 1: Navigate to Backend Directory
```bash
cd backend
```

### Step 2: Run Setup Script (Windows)
```bash
setup.bat
```

### Or Manual Setup
```bash
# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### Step 3: Start the Server
```bash
# Windows:
start.bat

# Or manually:
python main.py
```

Server runs at: **http://localhost:8000**
API Docs: **http://localhost:8000/docs**

---

## API Endpoints

### Generate Subtitles
```http
POST /api/generate-subtitles
Content-Type: multipart/form-data

Parameters:
- video: Video file (MP4, WebM, AVI, MOV)
- language: Language code (default: "en")
- model_size: Whisper model (tiny, base, small, medium, large)

Response:
{
  "job_id": "uuid",
  "status": "processing",
  "message": "Video uploaded successfully"
}
```

### Check Status
```http
GET /api/status/{job_id}

Response:
{
  "status": "complete",
  "progress": 100,
  "subtitles": {
    "srt": "/subtitles/{job_id}.srt",
    "vtt": "/subtitles/{job_id}.vtt"
  },
  "segments": [...]
}
```

### Download Subtitles
```http
GET /api/subtitles/{job_id}/vtt
GET /api/subtitles/{job_id}/srt
```

---

## React Integration

### Using AccessibleVideoPlayer Component

```jsx
import AccessibleVideoPlayer from './components/AccessibleVideoPlayer'

function MyComponent() {
  return (
    <AccessibleVideoPlayer
      videoUrl="https://example.com/video.mp4"
      videoId="video-123"
      title="Educational Video"
      existingSubtitleUrl={null}  // Or URL to existing .vtt file
      onSubtitlesGenerated={(subtitles) => {
        console.log('Subtitles generated:', subtitles)
      }}
      userPreferences={{
        subtitleFontSize: 'large',
        subtitleColor: '#ffffff',
        subtitleBg: 'rgba(0, 0, 0, 0.8)'
      }}
    />
  )
}
```

### Features for Hearing Support
1. **Auto-enabled subtitles** - Subtitles ON by default
2. **Adjustable styling** - Font size, color, background
3. **High contrast** - Dark background with light text
4. **Segment replay** - Click to replay current subtitle
5. **Full transcript** - Clickable transcript for navigation
6. **Works when muted** - Subtitles visible regardless of audio

---

## Whisper Model Selection

| Model | Speed | Accuracy | VRAM | Best For |
|-------|-------|----------|------|----------|
| tiny | Fastest | Basic | ~1GB | Quick previews |
| base | Fast | Good | ~1GB | Short videos |
| **small** | Balanced | **Recommended** | ~2GB | Most videos |
| medium | Slow | Better | ~5GB | Complex audio |
| large | Slowest | Best | ~10GB | Professional |

**Recommendation:** Use `small` model for balance of speed and accuracy.

---

## Troubleshooting

### "FFmpeg not found"
- Ensure FFmpeg is installed and in PATH
- Restart terminal after installation

### "CUDA out of memory"
- Use smaller model (tiny or base)
- Or set `device="cpu"` in WhisperTranscriber

### Slow transcription
- Use GPU if available
- Use smaller model
- Process shorter video segments

### Subtitle drift in long videos
- System handles this automatically
- Uses chunked processing for videos > 10 minutes

---

## File Structure
```
backend/
├── main.py                 # FastAPI server
├── whisper_transcriber.py  # Whisper transcription
├── subtitle_generator.py   # SRT/VTT generation
├── audio_extractor.py      # FFmpeg audio extraction
├── requirements.txt        # Dependencies
├── setup.bat              # Windows setup script
├── start.bat              # Windows start script
└── uploads/               # Uploaded files
    ├── audio/             # Extracted audio
    └── subtitles/         # Generated subtitles

src/components/
└── AccessibleVideoPlayer.jsx  # React video player
```

---

## Accessibility Compliance

This system follows WCAG 2.1 guidelines:
- ✅ Captions for prerecorded audio (1.2.2)
- ✅ Captions customization (1.4.4)
- ✅ High contrast options (1.4.6)
- ✅ Keyboard accessible controls (2.1.1)
- ✅ Pause/replay functionality (2.2.2)

---

## Support
For issues or questions, check the API documentation at http://localhost:8000/docs