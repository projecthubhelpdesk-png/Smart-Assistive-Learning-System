import React, { useState, useCallback, useEffect, useRef } from 'react'
import AITutorAvatar from './AITutorAvatar'
import useSpeechRecognition from './useSpeechRecognition'
import useTextToSpeech from './useTextToSpeech'
import useAIChat from './useAIChat'
import './AITutor.css'

// Avatar options
const AVATARS = {
  boy: {
    name: 'Alex (Male)',
    url: 'https://models.readyplayer.me/693f992914ff705000205541.glb',
    voiceGender: 'male'
  },
  girl: {
    name: 'Sarah (Female)',
    url: 'https://models.readyplayer.me/693f9cbfbe5264ca224034ad.glb',
    voiceGender: 'female'
  }
}

/**
 * AI Tutor Component with avatar selection
 * Supports wake word activation via defaultAvatar and initialCommand props
 */
export default function AITutor({
  apiKey = null,
  autismFriendly = true,
  onClose,
  defaultAvatar = 'boy',
  initialCommand = null,
  activatedByWakeWord = false
}) {
  const [inputText, setInputText] = useState('')
  const [isExpanded, setIsExpanded] = useState(false)
  const [currentViseme, setCurrentViseme] = useState('X')
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [selectedAvatar, setSelectedAvatar] = useState(defaultAvatar) // 'boy' or 'girl'
  const [showAvatarPicker, setShowAvatarPicker] = useState(false)
  const [hasProcessedInitialCommand, setHasProcessedInitialCommand] = useState(false)
  const [hasGreeted, setHasGreeted] = useState(false)
  const chatContainerRef = useRef(null)

  // Get current avatar config
  const currentAvatar = AVATARS[selectedAvatar]

  // API Key state
  const [groqApiKey, setGroqApiKey] = useState('')

  // AI Chat hook
  const {
    messages,
    isLoading,
    error,
    emotion,
    sendMessage,
    clearHistory,
    setApiKey,
    hasApiKey
  } = useAIChat({
    apiKey: groqApiKey,
    systemPrompt: autismFriendly 
      ? `You are a friendly, patient AI tutor named ${currentAvatar.name.split(' ')[0]}. 
         Use clear, simple language. Break down complex topics into small steps.
         Be encouraging and positive. Avoid sudden changes in tone.
         Use predictable response patterns. Be calm and reassuring.
         Keep responses concise - aim for 2-3 sentences when possible.
         When asked math questions, always calculate and give the exact answer.`
      : `You are a helpful AI tutor named ${currentAvatar.name.split(' ')[0]}. Explain concepts clearly and be encouraging. Always answer math questions with calculations.`
  })

  // Text-to-Speech hook with gender-specific voice
  const {
    speak,
    stop: stopSpeaking,
    isSupported: ttsSupported,
    availableVoices,
    setVoiceByGender
  } = useTextToSpeech({
    onVisemeChange: setCurrentViseme,
    onSpeakingChange: setIsSpeaking,
    rate: autismFriendly ? 0.85 : 0.95,
    voiceGender: currentAvatar.voiceGender
  })

  // Update voice when avatar changes
  useEffect(() => {
    if (setVoiceByGender) {
      setVoiceByGender(currentAvatar.voiceGender)
    }
  }, [selectedAvatar, setVoiceByGender, currentAvatar.voiceGender])

  // Ref to hold the latest handleSendMessage
  const handleSendMessageRef = useRef(null)

  // Voice command handlers ref
  const voiceCommandHandlersRef = useRef(null)

  // Speech Recognition hook - onResult uses ref to avoid re-initialization
  const {
    isListening,
    isSupported: sttSupported,
    transcript,
    interimTranscript,
    startListening,
    stopListening
  } = useSpeechRecognition({
    onResult: useCallback((text) => {
      const lowerText = text.toLowerCase().trim()
      
      // Check for stop/close commands
      const stopCommands = [
        'alex stop', 'sarah stop', 'stop', 'please stop',
        'alex please stop', 'sarah please stop',
        'close', 'alex close', 'sarah close',
        'goodbye', 'bye', 'alex goodbye', 'sarah goodbye',
        'shut up', 'be quiet', 'quiet',
        'cancel', 'nevermind', 'never mind'
      ]
      
      const isStopCommand = stopCommands.some(cmd => lowerText.includes(cmd))
      
      if (isStopCommand) {
        console.log('🛑 Stop command detected:', text)
        // Call stop handlers via ref
        if (voiceCommandHandlersRef.current) {
          voiceCommandHandlersRef.current.handleStop()
        }
        return
      }
      
      // Normal message - send to AI
      setInputText(text)
      if (handleSendMessageRef.current) {
        handleSendMessageRef.current(text)
      }
    }, [])
  })

  // Auto-scroll chat to bottom
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight
    }
  }, [messages])

  // Handle sending message
  const handleSendMessage = useCallback(async (text = inputText) => {
    if (!text.trim() || isLoading) return

    setInputText('')
    const result = await sendMessage(text)
    
    if (result && voiceEnabled) {
      speak(result.response)
    }
  }, [inputText, isLoading, sendMessage, speak, voiceEnabled])

  // Keep ref updated for speech recognition callback
  useEffect(() => {
    handleSendMessageRef.current = handleSendMessage
  }, [handleSendMessage])

  // Handle initial command from wake word activation
  useEffect(() => {
    if (initialCommand && !hasProcessedInitialCommand && handleSendMessageRef.current) {
      console.log('🎯 Processing wake word command:', initialCommand)
      setHasProcessedInitialCommand(true)
      setHasGreeted(true)
      // Small delay to let the component fully mount
      setTimeout(() => {
        handleSendMessageRef.current(initialCommand)
      }, 500)
    }
  }, [initialCommand, hasProcessedInitialCommand])

  // Update avatar when defaultAvatar prop changes (from wake word)
  useEffect(() => {
    if (defaultAvatar) {
      setSelectedAvatar(defaultAvatar)
    }
  }, [defaultAvatar])

  // Auto-greet and start listening when activated by wake word (without command)
  useEffect(() => {
    if (activatedByWakeWord && !hasGreeted && !initialCommand) {
      setHasGreeted(true)
      const avatarName = AVATARS[defaultAvatar]?.name.split(' ')[0] || 'Alex'
      const greeting = `Hi! I'm ${avatarName}. How can I help you today?`
      
      console.log('🎯 Wake word activation - greeting and starting to listen')
      
      // Speak greeting then start listening
      setTimeout(() => {
        speak(greeting)
      }, 300)
    }
  }, [activatedByWakeWord, hasGreeted, initialCommand, defaultAvatar, speak])

  // Track if we've auto-started listening after wake word greeting
  const hasAutoStartedListening = useRef(false)
  // Track if conversation mode is active (for continuous listening)
  const [conversationMode, setConversationMode] = useState(false)

  // Enable conversation mode when activated by wake word
  useEffect(() => {
    if (activatedByWakeWord) {
      setConversationMode(true)
    }
  }, [activatedByWakeWord])

  // Start listening after greeting finishes (only once, only for wake word activation)
  useEffect(() => {
    // Only auto-start if activated by wake word AND greeting has finished speaking
    if (
      activatedByWakeWord && 
      hasGreeted && 
      !initialCommand && 
      !isSpeaking && 
      sttSupported &&
      !hasAutoStartedListening.current
    ) {
      hasAutoStartedListening.current = true
      // Start listening after speech ends
      const timer = setTimeout(() => {
        console.log('🎤 Auto-starting voice input after greeting')
        startListening()
      }, 1000) // Longer delay to ensure TTS is done
      return () => clearTimeout(timer)
    }
  }, [activatedByWakeWord, hasGreeted, initialCommand, isSpeaking, sttSupported, startListening])

  // Continue listening after AI finishes speaking (conversation mode)
  const wasSpeakingRef = useRef(false)
  
  useEffect(() => {
    // Detect transition from speaking to not speaking
    if (wasSpeakingRef.current && !isSpeaking) {
      console.log('🔊 AI finished speaking!')
      
      if (conversationMode && !isListening && !isLoading && sttSupported) {
        console.log('🎤 Will start listening in 1 second...')
        const timer = setTimeout(() => {
          if (!isSpeaking && !isListening && !isLoading && conversationMode) {
            console.log('🎤 Starting to listen for next input')
            startListening()
          }
        }, 1000)
        wasSpeakingRef.current = false
        return () => clearTimeout(timer)
      }
    }
    
    wasSpeakingRef.current = isSpeaking
  }, [isSpeaking, conversationMode, isListening, isLoading, sttSupported, startListening, hasGreeted])

  // Handle stop voice command
  const handleStopCommand = useCallback(() => {
    console.log('🛑 Executing stop command')
    // Stop speaking
    stopSpeaking()
    // Stop listening
    stopListening()
    // Disable conversation mode
    setConversationMode(false)
    // Announce
    speak('Okay, stopping.')
    // Close after announcement
    setTimeout(() => {
      if (onClose) {
        onClose()
      }
    }, 1500)
  }, [stopSpeaking, stopListening, speak, onClose])

  // Update voice command handlers ref
  useEffect(() => {
    voiceCommandHandlersRef.current = {
      handleStop: handleStopCommand
    }
  }, [handleStopCommand])

  // Handle key press
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  // Toggle voice input
  const toggleVoiceInput = useCallback(() => {
    if (isListening) {
      stopListening()
    } else {
      if (isSpeaking) stopSpeaking()
      // Small delay to ensure previous recognition is fully stopped
      setTimeout(() => {
        startListening()
      }, 100)
    }
  }, [isListening, isSpeaking, stopListening, stopSpeaking, startListening])

  return (
    <div className={`ai-tutor ${isExpanded ? 'expanded' : ''}`} role="dialog" aria-label="AI Tutor">
      {/* Header */}
      <div className="ai-tutor-header">
        <h2>AI Tutor <span className="powered-by">🦙 LLaMA 3</span></h2>
        <div className="header-actions">
          <button 
            onClick={() => setShowAvatarPicker(!showAvatarPicker)}
            className="icon-btn"
            aria-label="Choose Avatar"
            title="Choose Avatar"
          >
            👤
          </button>
          <button 
            onClick={() => setShowSettings(!showSettings)}
            className="icon-btn"
            aria-label="Settings"
          >
            ⚙️
          </button>
          <button 
            onClick={() => setIsExpanded(!isExpanded)}
            className="icon-btn"
            aria-label={isExpanded ? 'Minimize' : 'Expand'}
          >
            {isExpanded ? '🗕' : '🗖'}
          </button>
          {onClose && (
            <button onClick={onClose} className="icon-btn" aria-label="Close">
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Avatar Picker */}
      {showAvatarPicker && (
        <div className="avatar-picker">
          <p className="picker-title">Choose your tutor:</p>
          <div className="avatar-options">
            <button 
              className={`avatar-option ${selectedAvatar === 'boy' ? 'selected' : ''}`}
              onClick={() => { setSelectedAvatar('boy'); setShowAvatarPicker(false); }}
            >
              <span className="avatar-icon">👨‍🏫</span>
              <span className="avatar-name">Alex</span>
              <span className="avatar-voice">Male Voice</span>
            </button>
            <button 
              className={`avatar-option ${selectedAvatar === 'girl' ? 'selected' : ''}`}
              onClick={() => { setSelectedAvatar('girl'); setShowAvatarPicker(false); }}
            >
              <span className="avatar-icon">👩‍🏫</span>
              <span className="avatar-name">Sarah</span>
              <span className="avatar-voice">Female Voice</span>
            </button>
          </div>
        </div>
      )}

      {/* Settings Panel */}
      {showSettings && (
        <div className="settings-panel">
          <label className="setting-item">
            <input
              type="checkbox"
              checked={voiceEnabled}
              onChange={(e) => setVoiceEnabled(e.target.checked)}
            />
            <span>Voice responses</span>
          </label>
          
          <label className="setting-item">
            <input
              type="checkbox"
              checked={conversationMode}
              onChange={(e) => setConversationMode(e.target.checked)}
            />
            <span>🎤 Hands-free conversation</span>
          </label>
          
          <div className="api-key-section">
            <label className="api-label">
              Groq API Key {hasApiKey ? '✅' : '(optional)'}
            </label>
            <input
              type="password"
              placeholder="gsk_..."
              value={groqApiKey}
              onChange={(e) => {
                setGroqApiKey(e.target.value)
                setApiKey(e.target.value)
              }}
              className="api-input"
            />
            <small className="api-hint">
              Get free key at <a href="https://console.groq.com" target="_blank" rel="noopener noreferrer">console.groq.com</a>
            </small>
          </div>
          
          <button onClick={clearHistory} className="clear-btn">
            Clear conversation
          </button>
        </div>
      )}

      {/* Avatar Section */}
      <div className="avatar-section">
        <AITutorAvatar
          isSpeaking={isSpeaking}
          emotion={emotion}
          viseme={currentViseme}
          avatarUrl={currentAvatar.url}
          size={isExpanded ? 280 : 200}
        />
        <div className="status-indicator">
          {isLoading && <span className="status thinking">🤔 Thinking...</span>}
          {isSpeaking && <span className="status speaking">🗣️ Speaking...</span>}
          {isListening && <span className="status listening">🎤 Listening...</span>}
          {!isLoading && !isSpeaking && !isListening && conversationMode && (
            <span className="status ready">🎙️ Conversation mode active</span>
          )}
          {!isLoading && !isSpeaking && !isListening && !conversationMode && (
            <span className="status ready">Ready to help!</span>
          )}
        </div>
      </div>

      {/* Chat Messages */}
      <div className="chat-container" ref={chatContainerRef}>
        {messages.length === 0 && (
          <div className="welcome-message">
            <p>👋 Hi! I'm {currentAvatar.name.split(' ')[0]}, your AI tutor.</p>
            <p>Ask me anything or click the microphone to speak!</p>
            {autismFriendly && (
              <p className="autism-note">
                I'll explain things calmly and clearly, step by step.
              </p>
            )}
          </div>
        )}
        
        {messages.map((msg, index) => (
          <div 
            key={index} 
            className={`message ${msg.role}`}
            role="article"
            aria-label={`${msg.role === 'user' ? 'You' : currentAvatar.name.split(' ')[0]} said`}
          >
            <div className="message-avatar">
              {msg.role === 'user' ? '👤' : (selectedAvatar === 'boy' ? '👨‍🏫' : '👩‍🏫')}
            </div>
            <div className="message-content">
              {msg.content}
            </div>
            {msg.role === 'assistant' && voiceEnabled && (
              <button 
                className="replay-btn"
                onClick={() => speak(msg.content)}
                aria-label="Replay this message"
              >
                🔊
              </button>
            )}
          </div>
        ))}
        
        {isLoading && (
          <div className="message assistant loading">
            <div className="message-avatar">{selectedAvatar === 'boy' ? '👨‍🏫' : '👩‍🏫'}</div>
            <div className="message-content">
              <span className="typing-indicator">
                <span></span><span></span><span></span>
              </span>
            </div>
          </div>
        )}
        
        {interimTranscript && (
          <div className="interim-transcript">
            <em>"{interimTranscript}"</em>
          </div>
        )}
      </div>

      {/* Input Section */}
      <div className="input-section">
        <div className="input-wrapper">
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask me anything..."
            rows={1}
            disabled={isLoading}
            aria-label="Type your question"
          />
          
          <div className="input-actions">
            <button
              onClick={sttSupported ? toggleVoiceInput : () => alert('Speech recognition not supported. Try Chrome or Edge.')}
              className={`voice-btn ${isListening ? 'listening' : ''} ${!sttSupported ? 'unsupported' : ''}`}
              aria-label={isListening ? 'Stop listening' : 'Start voice input'}
              disabled={isLoading}
              title={sttSupported ? (isListening ? 'Click to stop' : 'Click to speak') : 'Speech not supported'}
            >
              {isListening ? '⏹' : '🎙️'}
            </button>
            
            {isSpeaking && (
              <button
                onClick={stopSpeaking}
                className="stop-btn"
                aria-label="Stop speaking"
                title="Stop speaking"
              >
                ⏸
              </button>
            )}
            
            <button
              onClick={() => handleSendMessage()}
              className="send-btn"
              disabled={!inputText.trim() || isLoading}
              aria-label="Send message"
              title="Send message"
            >
              ➤
            </button>
          </div>
        </div>
        
        {error && (
          <div className="error-message" role="alert">
            ⚠️ {error}
          </div>
        )}
      </div>

    </div>
  )
}
