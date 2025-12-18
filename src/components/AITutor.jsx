import React, { useState, useEffect, useRef } from 'react'
import { useAccessibility } from '../contexts/AccessibilityContext'

const AITutor = ({ user }) => {
  const [isVisible, setIsVisible] = useState(true)
  const [currentMessage, setCurrentMessage] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [tutorState, setTutorState] = useState('idle') // idle, speaking, listening, thinking
  const { preferences, speakText } = useAccessibility()
  const messageQueueRef = useRef([])
  const typingTimeoutRef = useRef(null)

  // Initial greeting
  useEffect(() => {
    const greeting = `Hello ${user?.name || 'there'}! I'm your AI learning assistant. I'm here to help you learn at your own pace. Would you like to start with today's lesson?`
    
    setTimeout(() => {
      displayMessage(greeting)
    }, 1000)
  }, [user])

  // Listen for learning events to provide contextual guidance
  useEffect(() => {
    const handleLearningEvent = (event) => {
      const { type, data } = event.detail
      
      switch (type) {
        case 'lessonStart':
          displayMessage(`Great! Let's begin learning about ${data.topic}. Take your time, and let me know if you need any help.`)
          break
        case 'lessonComplete':
          displayMessage(`Excellent work! You've completed the lesson on ${data.topic}. You're making great progress!`)
          break
        case 'questionCorrect':
          displayMessage('That\'s correct! Well done. You\'re understanding this really well.')
          break
        case 'questionIncorrect':
          displayMessage('That\'s not quite right, but that\'s okay! Learning takes practice. Let me explain it differently.')
          break
        case 'needHelp':
          displayMessage('I\'m here to help! What would you like me to explain?')
          break
        case 'tutorEnabled':
          displayMessage('Hello! I\'m your AI learning assistant. I\'m here to provide calm, patient guidance as you learn. Feel free to ask me for help anytime!')
          break
        default:
          break
      }
    }

    window.addEventListener('learningEvent', handleLearningEvent)
    return () => window.removeEventListener('learningEvent', handleLearningEvent)
  }, [])

  const displayMessage = (message) => {
    setIsTyping(true)
    setTutorState('speaking')
    setCurrentMessage('')
    
    // Clear any existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }
    
    // Simulate typing effect for autism-friendly pacing
    let index = 0
    const typeMessage = () => {
      if (index < message.length) {
        setCurrentMessage(prev => prev + message[index])
        index++
        typingTimeoutRef.current = setTimeout(typeMessage, 50) // Slow, predictable typing
      } else {
        setIsTyping(false)
        setTutorState('idle')
        
        // Speak the message if voice is enabled
        if (preferences.aiTutorEnabled) {
          speakText(message, { 
            rate: 0.9, // Slightly slower for clarity
            voice: preferences.aiTutorVoice 
          })
        }
      }
    }
    
    typeMessage()
  }

  const handleTutorClick = () => {
    if (tutorState === 'idle') {
      const encouragements = [
        "You're doing great! Keep up the excellent work.",
        "I'm proud of your progress. Learning takes time, and you're doing wonderfully.",
        "Remember, it's okay to take breaks when you need them. I'll be here when you're ready.",
        "Every question you ask helps you learn better. Don't hesitate to ask me anything!",
        "You have a great learning style. Trust yourself and keep going."
      ]
      
      const randomEncouragement = encouragements[Math.floor(Math.random() * encouragements.length)]
      displayMessage(randomEncouragement)
    }
  }

  const minimizeTutor = () => {
    setIsVisible(false)
    setTimeout(() => {
      displayMessage("I'm minimized but still here to help. Click the AI button to bring me back!")
    }, 500)
  }

  const getTutorExpression = () => {
    switch (tutorState) {
      case 'speaking':
        return '😊'
      case 'listening':
        return '🤔'
      case 'thinking':
        return '💭'
      default:
        return '😌'
    }
  }

  // Show AI Tutor if user needs it OR if it's enabled in accessibility settings
  const shouldShowTutor = user?.needsAITutor || preferences.aiTutorEnabled
  
  // Debug logging
  console.log('AITutor render check:', {
    user: user?.name,
    needsAITutor: user?.needsAITutor,
    aiTutorEnabled: preferences.aiTutorEnabled,
    shouldShowTutor
  })
  
  if (!shouldShowTutor) {
    return null
  }

  return (
    <div className="ai-tutor-container">
      {isVisible ? (
        <div
          style={{
            backgroundColor: 'var(--background-primary)',
            border: '3px solid var(--primary-color)',
            borderRadius: '20px',
            padding: 'var(--spacing-4)',
            maxWidth: '350px',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
            position: 'relative'
          }}
          role="complementary"
          aria-label="AI Learning Assistant"
        >
          {/* Tutor Avatar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              marginBottom: 'var(--spacing-3)'
            }}
          >
            <div
              onClick={handleTutorClick}
              style={{
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                backgroundColor: preferences.aiTutorAppearance === 'friendly' ? '#e0f2fe' : '#f3e5f5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '2rem',
                cursor: 'pointer',
                marginRight: 'var(--spacing-3)',
                border: '2px solid var(--primary-color)',
                transition: 'transform 0.2s ease'
              }}
              onMouseEnter={(e) => e.target.style.transform = 'scale(1.05)'}
              onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
              aria-label="AI Tutor Avatar - Click for encouragement"
            >
              {getTutorExpression()}
            </div>
            
            <div style={{ flex: 1 }}>
              <h4 style={{ 
                margin: 0, 
                color: 'var(--primary-color)',
                fontSize: 'var(--font-size-base)'
              }}>
                AI Learning Assistant
              </h4>
              <div style={{ 
                fontSize: 'var(--font-size-sm)', 
                color: 'var(--text-secondary)' 
              }}>
                {isTyping ? 'Typing...' : 'Ready to help'}
              </div>
            </div>
            
            <button
              onClick={minimizeTutor}
              style={{
                background: 'none',
                border: 'none',
                fontSize: '1.2rem',
                cursor: 'pointer',
                color: 'var(--text-secondary)',
                padding: 'var(--spacing-1)'
              }}
              aria-label="Minimize AI tutor"
            >
              ➖
            </button>
          </div>

          {/* Message Area */}
          <div
            style={{
              backgroundColor: 'var(--background-secondary)',
              borderRadius: '12px',
              padding: 'var(--spacing-3)',
              minHeight: '80px',
              fontSize: 'var(--font-size-base)',
              lineHeight: '1.5'
            }}
            aria-live="polite"
            aria-atomic="true"
          >
            {currentMessage && (
              <p style={{ margin: 0 }}>
                {currentMessage}
                {isTyping && (
                  <span 
                    style={{ 
                      animation: 'blink 1s infinite',
                      marginLeft: '2px'
                    }}
                  >
                    |
                  </span>
                )}
              </p>
            )}
          </div>

          {/* Quick Action Buttons */}
          <div
            style={{
              display: 'flex',
              gap: 'var(--spacing-2)',
              marginTop: 'var(--spacing-3)',
              flexWrap: 'wrap'
            }}
          >
            <button
              onClick={() => displayMessage("Let's break this down into smaller steps. What part would you like me to explain first?")}
              className="btn btn-secondary"
              style={{ 
                fontSize: 'var(--font-size-sm)',
                padding: 'var(--spacing-2) var(--spacing-3)',
                flex: 1
              }}
            >
              Need Help
            </button>
            
            <button
              onClick={() => displayMessage("Take a deep breath. You're doing fine. Would you like to take a short break or continue learning?")}
              className="btn btn-secondary"
              style={{ 
                fontSize: 'var(--font-size-sm)',
                padding: 'var(--spacing-2) var(--spacing-3)',
                flex: 1
              }}
            >
              Feeling Overwhelmed
            </button>
          </div>
        </div>
      ) : (
        // Minimized state
        <button
          onClick={() => setIsVisible(true)}
          style={{
            width: '60px',
            height: '60px',
            borderRadius: '50%',
            backgroundColor: 'var(--primary-color)',
            color: 'white',
            border: 'none',
            fontSize: '1.5rem',
            cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)',
            transition: 'transform 0.2s ease'
          }}
          onMouseEnter={(e) => e.target.style.transform = 'scale(1.1)'}
          onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
          aria-label="Show AI tutor"
        >
          🤖
        </button>
      )}
      
      <style jsx>{`
        @keyframes blink {
          0%, 50% { opacity: 1; }
          51%, 100% { opacity: 0; }
        }
      `}</style>
    </div>
  )
}

export default AITutor