# 🤖 AI Tutor - Setup & Usage Guide

A real-time AI tutor with a human-like face that listens, understands, and responds with natural voice and facial expressions.

## 🏗️ Architecture

```
User (Text / Voice)
        ↓
Speech-to-Text (Web Speech API)
        ↓
LLM (OpenAI API / Mock)
        ↓
Text Response
        ↓
Text-to-Speech (Web Speech / Coqui TTS)
        ↓
Avatar (Three.js + Lip Sync)
        ↓
User Sees & Hears Response
```

## 🚀 Quick Start

### Frontend Only (Works Immediately)

1. Start the development server:
```bash
npm run dev
```

2. Open `http://localhost:5173`

3. Click the **"🤖 AI Tutor"** button in the bottom-right corner

4. Start chatting! The tutor works with:
   - **Text input**: Type your questions
   - **Voice input**: Click 🎤 to speak
   - **Mock AI responses**: Works without API key

### With OpenAI API (Recommended)

1. Get an API key from [OpenAI](https://platform.openai.com/api-keys)

2. In the AI Tutor, click ⚙️ Settings

3. Enter your API key

4. Now you get real AI-powered responses!

## 📁 File Structure

```
src/components/AITutor/
├── AITutor.jsx           # Main tutor component
├── AITutor.css           # Styles
├── AITutorAvatar.jsx     # 3D avatar with Three.js
├── AITutorButton.jsx     # Floating button
├── AITutorButton.css     # Button styles
├── useAIChat.js          # AI chat hook (OpenAI)
├── useSpeechRecognition.js # Voice input hook
├── useTextToSpeech.js    # Voice output hook
├── useAdvancedTTS.js     # Backend TTS hook
└── index.js              # Exports

src/pages/
└── AITutorPage.jsx       # Full-page tutor experience
└── AITutorPage.css       # Page styles

backend/
├── ai_tutor_api.py       # Python backend for Coqui TTS
├── ai_tutor_requirements.txt
└── start_tutor.bat       # Windows startup script
```

## 🎭 Avatar Features

### Built-in Simple Avatar
- 3D face rendered with Three.js
- Blinking animation
- Lip sync based on visemes
- Emotion expressions (happy, thinking, concerned, neutral)

### Ready Player Me Integration (Optional)
1. Create avatar at [readyplayer.me](https://rai tutor agent is only for ai tutor features not any other categorieseadyplayer.me)
2. Export as GLB/GLTF
3. Pass URL to component:
```jsx
<AITutor avatarUrl="https://models.readyplayer.me/your-avatar.glb" />
```

## 🗣️ Voice Features

### Speech-to-Text (Input)
- Uses Web Speech API
- Real-time transcription
- Interim results shown while speaking

### Text-to-Speech (Output)
- **Default**: Web Speech API (works everywhere)
- **Advanced**: Coqui TTS backend (more natural)

## 🔧 Advanced Setup (Coqui TTS Backend)

For more natural-sounding voice:

### 1. Install Python Dependencies
```bash
cd backend
pip install -r ai_tutor_requirements.txt
```

### 2. Start Backend Server
```bash
python ai_tutor_api.py
# Or on Windows:
start_tutor.bat
```

### 3. Install Rhubarb Lip Sync (Optional)
For accurate lip sync:
1. Download from [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync/releases)
2. Add to PATH
3. Backend will automatically use it

## 🧩 Component Usage

### Floating Button (Recommended)
```jsx
import { AITutorButton } from './components/AITutor'

<AITutorButton 
  apiKey="sk-..." // Optional OpenAI key
  autismFriendly={true}
  position="bottom-right"
/>
```

### Full Component
```jsx
import { AITutor } from './components/AITutor'

<AITutor 
  apiKey="sk-..."
  avatarUrl={null}
  autismFriendly={true}
  onClose={() => setShowTutor(false)}
/>
```

### Individual Hooks
```jsx
import { 
  useAIChat, 
  useSpeechRecognition, 
  useTextToSpeech 
} from './components/AITutor'

// AI Chat
const { messages, sendMessage, isLoading } = useAIChat({ apiKey })

// Voice Input
const { isListening, startListening, transcript } = useSpeechRecognition({
  onResult: (text) => console.log(text)
})

// Voice Output
const { speak, isSpeaking } = useTextToSpeech({
  onVisemeChange: (v) => console.log(v)
})
```

## ♿ Autism-Friendly Features

When `autismFriendly={true}`:
- Slower, calmer speech rate (0.85x)
- Predictable response patterns
- Clear, simple language
- Encouraging tone
- Step-by-step explanations
- Quick action buttons for common requests

## 🎨 Customization

### Change Avatar Colors
Edit `AITutorAvatar.jsx`:
```jsx
<meshStandardMaterial color="#FFE4C4" /> // Skin color
<meshStandardMaterial color="#4A3728" /> // Hair/eye color
```

### Change Theme Colors
Edit `AITutor.css`:
```css
.ai-tutor {
  background: linear-gradient(145deg, #1a1a2e 0%, #16213e 100%);
}
```

### Modify AI Personality
Edit `useAIChat.js` system prompt:
```javascript
systemPrompt: 'You are a friendly AI tutor...'
```

## 🔌 API Reference

### Backend Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | API info |
| `/health` | GET | Health check |
| `/tts` | POST | Generate speech + lip sync |
| `/audio/{filename}` | GET | Get audio file |

### TTS Request
```json
POST /tts
{
  "text": "Hello, how can I help?",
  "speed": 1.0,
  "generate_lipsync": true
}
```

### TTS Response
```json
{
  "audio_url": "/audio/speech_abc123.wav",
  "visemes": [
    {"time": 0.0, "viseme": "X"},
    {"time": 0.1, "viseme": "A"},
    ...
  ],
  "duration": 2.5
}
```

## 🐛 Troubleshooting

### Voice not working?
- Check browser permissions for microphone
- Try Chrome/Edge (best Web Speech API support)

### Avatar not showing?
- Check browser console for Three.js errors
- Ensure WebGL is enabled

### API errors?
- Verify OpenAI API key is valid
- Check rate limits

### Backend TTS not working?
- Ensure Python 3.8+ installed
- Run `pip install TTS` separately if needed
- Check firewall allows port 8001

## 📚 Resources

- [Three.js Documentation](https://threejs.org/docs/)
- [React Three Fiber](https://docs.pmnd.rs/react-three-fiber)
- [OpenAI API](https://platform.openai.com/docs)
- [Coqui TTS](https://github.com/coqui-ai/TTS)
- [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync)
- [Ready Player Me](https://readyplayer.me)
