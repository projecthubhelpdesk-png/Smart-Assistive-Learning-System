import React, { useState, useCallback, useEffect, useRef } from 'react'
import AITutorAvatar from '../components/AITutor/AITutorAvatar'
import useSpeechRecognition from '../components/AITutor/useSpeechRecognition'
import useTextToSpeech from '../components/AITutor/useTextToSpeech'
import useAIChat from '../components/AITutor/useAIChat'
import './AITutorPage.css'

/**
 * Full-page AI Tutor experience
 * Optimized for focused learning sessions
 */
export default function AITutorPage() {
  const [inputText, setInputText] = useState('')
  const [currentViseme, setCurrentViseme] = useState('X')
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [apiKey, setApiKey] = useState('')
  const [showApiInput, setShowApiInput] = useState(false)
  const chatContainerRef = useRef(null)

  // AI Chat hook
  const {
    messages,
    isLoading,
    error,
    emotion,
    sendMessage,
    clearHistory
  } = useAIChat({
    apiKey: apiKey || null,
    systemPrompt: `You are a friendly, patient AI tutor designed to help students learn. 
      Use clear, simple language. Break down complex topics into small steps.
      Be encouraging and positive. Keep responses concise but helpful.
      When explaining concepts, use analogies and examples.`
  })

  // Text-to-Speech hook
  const {
    speak,
    stop: stopSpeaking,
    isSupported: ttsSupported
  } = useTextToSpeech({
    onVisemeChange: setCurrentViseme,
    onSpeakingChange: setIsSpeaking,
    rate: 0.9
  })

  // Ref to hold the latest handleSendMessage
  const handleSendMessageRef = useRef(null)

  // Speech Recognition hook
  const {
    isListening,
    isSupported: sttSupported,
    interimTranscript,
    startListening,
    stopListening
  } = useSpeechRecognition({
    onResult: useCallback((text) => {
      console.log('🎤 Speech result received:', text)
      setInputText(text)
      // Use ref to call latest version
      if (handleSendMessageRef.current) {
        handleSendMessageRef.current(text)
      }
    }, [])
  })

  // Auto-scroll chat
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight
    }
  }, [messages])

  // Handle sending message
  const handleSendMessage = useCallback(async (text = inputText) => {
    if (!text.trim() || isLoading) return
    console.log('📤 Sending message:', text)
    setInputText('')
    const result = await sendMessage(text)
    console.log('📥 Got response:', result)
    if (result && voiceEnabled) {
      speak(result.response)
    }
  }, [inputText, isLoading, sendMessage, speak, voiceEnabled])

  // Keep ref updated for speech recognition callback
  useEffect(() => {
    handleSendMessageRef.current = handleSendMessage
  }, [handleSendMessage])

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const toggleVoiceInput = () => {
    if (isListening) {
      stopListening()
    } else {
      if (isSpeaking) stopSpeaking()
      startListening()
    }
  }

  // Suggested topics
  const suggestedTopics = [
    { icon: '🔢', text: 'Help me with math', query: 'Can you help me understand math concepts?' },
    { icon: '🔬', text: 'Explain science', query: 'Can you explain a science topic to me?' },
    { icon: '📚', text: 'Reading help', query: 'Can you help me understand what I\'m reading?' },
    { icon: '✍️', text: 'Writing tips', query: 'Can you give me tips for better writing?' },
    { icon: '🌍', text: 'Learn history', query: 'Tell me something interesting about history' },
    { icon: '💻', text: 'Coding basics', query: 'Can you teach me basic programming concepts?' }
  ]

  return (
    <div className="ai-tutor-page">
      {/* Left Panel - Avatar */}
      <div className="tutor-panel">
        <div className="avatar-container">
          <AITutorAvatar
            isSpeaking={isSpeaking}
            emotion={emotion}
            viseme={currentViseme}
            size={350}
          />
        </div>
        
        <div className="tutor-info">
          <h1>AI Tutor</h1>
          <p className="tutor-status">
            {isLoading && '🤔 Thinking...'}
            {isSpeaking && '🗣️ Speaking...'}
            {isListening && '🎤 Listening...'}
            {!isLoading && !isSpeaking && !isListening && '✨ Ready to help!'}
          </p>
        </div>

        <div className="tutor-controls">
          <label className="control-item">
            <input
              type="checkbox"
              checked={voiceEnabled}
              onChange={(e) => setVoiceEnabled(e.target.checked)}
            />
            <span>🔊 Voice responses</span>
          </label>
          
          <button 
            className="api-toggle"
            onClick={() => setShowApiInput(!showApiInput)}
          >
            🔑 {apiKey ? 'API Connected' : 'Add OpenAI Key'}
          </button>
          
          {showApiInput && (
            <input
              type="password"
              placeholder="Enter OpenAI API key..."
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="api-input"
            />
          )}
        </div>
      </div>

      {/* Right Panel - Chat */}
      <div className="chat-panel">
        {/* Chat Messages */}
        <div className="chat-messages" ref={chatContainerRef}>
          {messages.length === 0 ? (
            <div className="welcome-section">
              <h2>👋 Welcome!</h2>
              <p>I'm your AI tutor. Ask me anything or choose a topic below!</p>
              
              <div className="suggested-topics">
                {suggestedTopics.map((topic, index) => (
                  <button
                    key={index}
                    className="topic-btn"
                    onClick={() => handleSendMessage(topic.query)}
                  >
                    <span className="topic-icon">{topic.icon}</span>
                    <span>{topic.text}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, index) => (
              <div key={index} className={`chat-message ${msg.role}`}>
                <div className="message-header">
                  {msg.role === 'user' ? '👤 You' : '🤖 AI Tutor'}
                </div>
                <div className="message-body">
                  {msg.content}
                </div>
                {msg.role === 'assistant' && voiceEnabled && (
                  <button 
                    className="replay-btn"
                    onClick={() => speak(msg.content)}
                    aria-label="Replay"
                  >
                    🔊 Replay
                  </button>
                )}
              </div>
            ))
          )}
          
          {isLoading && (
            <div className="chat-message assistant loading">
              <div className="message-header">🤖 AI Tutor</div>
              <div className="message-body">
                <span className="typing-dots">
                  <span></span><span></span><span></span>
                </span>
              </div>
            </div>
          )}
          
          {interimTranscript && (
            <div className="interim-text">
              🎤 "{interimTranscript}"
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="chat-input-area">
          {error && (
            <div className="error-banner">⚠️ {error}</div>
          )}
          
          <div className="input-row">
            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your question here..."
              rows={2}
              disabled={isLoading}
            />
            
            <div className="input-buttons">
              {sttSupported && (
                <button
                  onClick={toggleVoiceInput}
                  className={`mic-btn ${isListening ? 'active' : ''}`}
                  disabled={isLoading}
                  aria-label={isListening ? 'Stop' : 'Speak'}
                >
                  {isListening ? '⏹️' : '🎤'}
                </button>
              )}
              
              {isSpeaking && (
                <button onClick={stopSpeaking} className="stop-btn">
                  🔇
                </button>
              )}
              
              <button
                onClick={() => handleSendMessage()}
                className="send-btn"
                disabled={!inputText.trim() || isLoading}
              >
                Send ➤
              </button>
            </div>
          </div>
          
          <div className="quick-prompts">
            <button onClick={() => handleSendMessage("Can you explain that more simply?")}>
              Explain simpler
            </button>
            <button onClick={() => handleSendMessage("Give me an example")}>
              Give example
            </button>
            <button onClick={() => handleSendMessage("I don't understand, can you try again?")}>
              Try again
            </button>
            <button onClick={clearHistory}>
              Clear chat
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
