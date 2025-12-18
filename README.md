# Inclusive Learning Platform

An AI-powered inclusive learning platform designed for students with visual impairments, hearing impairments, and autism. The platform provides accessible educational content with voice assistance, automatic subtitles, and AI tutoring support.

## Features

### Accessibility Support

- **Visual Impairment Support**
  - Voice-controlled navigation
  - Screen reader compatibility
  - Audio descriptions for videos
  - High contrast mode
  - Adjustable text sizes

- **Hearing Impairment Support**
  - Automatic subtitle generation using AI (Whisper)
  - Customizable subtitle styling (size, color, background)
  - Full transcript view
  - Visual indicators for audio content

- **Autism Support**
  - AI Tutor with friendly avatar
  - Structured learning modules
  - Calm, predictable interface
  - Progress tracking

### Core Features

- **Voice Assistant**: Hands-free navigation with voice commands
  - Say "voice on" to activate, "voice off" to deactivate
  - Control video playback: "play", "pause", "next section", "previous section"
  - Navigate pages: "go home", "open visual support"
  
- **Automatic Subtitle Generation**: AI-powered transcription using Whisper
- **Multi-language Audio Dubbing**: Text-to-speech in multiple languages
- **Dark/Light Mode**: Toggle between themes for comfort
- **Responsive Design**: Works on desktop and mobile devices

## Tech Stack

### Frontend
- React 18
- React Router DOM
- Vite (build tool)
- Three.js / React Three Fiber (3D avatars)
- Web Speech API (voice recognition & synthesis)

### Backend
- Python FastAPI
- Faster-Whisper (AI transcription)
- FFmpeg (audio processing)
- Uvicorn (ASGI server)

### Database
- PHP/MySQL (via XAMPP)

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v16 or higher) - [Download](https://nodejs.org/)
- **Python** (v3.9 or higher) - [Download](https://python.org/)
- **FFmpeg** - Required for audio processing
  - Windows: `choco install ffmpeg` or [download](https://ffmpeg.org/download.html)
  - Linux: `sudo apt install ffmpeg`
  - Mac: `brew install ffmpeg`
- **XAMPP** (for PHP/MySQL backend) - [Download](https://www.apachefriends.org/)

## Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd inclusive-learning-platform
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Install Backend Dependencies

```bash
cd backend
pip install -r requirements.txt
```

For GPU acceleration (optional, for faster subtitle generation):
```bash
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118
```

### 4. Setup Database (XAMPP)

1. Start XAMPP and enable Apache and MySQL
2. Open phpMyAdmin (http://localhost/phpmyadmin)
3. Create a new database named `blind_student`
4. Import the database schema or run the setup scripts in `/api/`

## Running the Application

### Quick Start (Both Servers)

Double-click `start-all.bat` or run:
```bash
start-all.bat
```

This starts both servers automatically:
- Frontend: http://localhost:3000
- Backend: http://localhost:8000

### Manual Start

**Terminal 1 - Backend Server:**
```bash
cd backend
python main.py
```

**Terminal 2 - Frontend Server:**
```bash
npm run dev
```

### Access the Application

- **User Interface**: http://localhost:3000
- **Admin Panel**: http://localhost:3000/admin
- **Subtitle API**: http://localhost:8000

## Project Structure

```
inclusive-learning-platform/
├── src/
│   ├── components/          # React components
│   │   ├── AccessibleVideoPlayer.jsx
│   │   ├── VoiceAssistant.jsx
│   │   ├── Header.jsx
│   │   ├── UserMenu.jsx
│   │   ├── AITutor/         # AI Tutor components
│   │   └── admin/           # Admin components
│   ├── pages/               # Page components
│   │   ├── HomePage.jsx
│   │   ├── LearningModule.jsx
│   │   ├── LoginPage.jsx
│   │   └── AITutorPage.jsx
│   ├── contexts/            # React contexts
│   │   └── AccessibilityContext.jsx
│   ├── App.jsx              # Main app component
│   └── main.jsx             # Entry point
├── backend/
│   ├── main.py              # FastAPI server
│   ├── whisper_transcriber.py
│   ├── subtitle_generator.py
│   └── requirements.txt
├── api/                     # PHP API endpoints
├── public/                  # Static assets
├── start-all.bat           # Start both servers
├── package.json
└── README.md
```

## Voice Commands Reference

### Activation
- "voice on" / "turn voice on" - Activate voice assistant
- "voice off" / "turn voice off" - Deactivate voice assistant

### Navigation
- "go home" / "home page" - Navigate to home
- "open visual support" - Open visual support module
- "open hearing support" - Open hearing support module
- "next section" / "previous section" - Navigate between sections

### Video Control
- "play" / "pause" / "stop" - Control video playback
- "mute" / "unmute" - Toggle audio
- "replay" - Replay current segment

### Help
- "help" / "what can you do" - List available commands
- "what can I do" - Describe current page options

## Configuration

### Environment Variables

Create a `.env` file in the root directory:

```env
VITE_API_URL=http://localhost
VITE_SUBTITLE_API=http://localhost:8000
```

### Subtitle Settings

The subtitle generator can be configured in `backend/main.py`:
- Model size: tiny, base, small, medium, large
- Language: auto-detect or specify

## User Types

1. **Visual Impairment** - Voice-enabled interface with audio descriptions
2. **Hearing Impairment** - Subtitle-focused with visual indicators
3. **Autism Support** - AI Tutor with structured learning
4. **Standard Learning** - Full-featured experience

## Admin Panel

Access the admin panel at http://localhost:3000/admin

Features:
- Video management (upload, edit, delete)
- Category management
- User analytics
- Subtitle management

## Troubleshooting

### Voice Assistant Not Working
- Ensure microphone permissions are granted
- Use Chrome or Edge browser (best Web Speech API support)
- Check if another app is using the microphone

### Subtitles Not Generating
- Verify backend server is running (http://localhost:8000)
- Check FFmpeg is installed: `ffmpeg -version`
- Ensure video file is accessible

### Database Connection Issues
- Verify XAMPP Apache and MySQL are running
- Check database credentials in `api/config.php`

## Browser Support

- Chrome (recommended) - Full support
- Edge - Full support
- Firefox - Limited voice recognition
- Safari - Limited voice recognition

## License

MIT License - See LICENSE file for details

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## Support

For issues and questions, please open a GitHub issue or contact the development team.
