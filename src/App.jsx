import React, { useState, useEffect, useRef } from 'react'
import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from 'react-router-dom'
import Header from './components/Header'
import HomePage from './pages/HomePage'
import LearningModule from './pages/LearningModule'
import AccessibilityDemo from './pages/AccessibilityDemo'
import AITutorPage from './pages/AITutorPage'
import LoginPage from './pages/LoginPage'

import AccessibilityProvider from './contexts/AccessibilityContext'
import { AuthProvider, useAuth } from './context/AuthContext'
import VoiceAssistant from './components/VoiceAssistant'
import AITutorButton from './components/AITutor/AITutorButton'
import './App.css'

// Wake Word Listener - Always listens for "voice on" command to enable voice assistant
function WakeWordListener({ isVoiceEnabled, setIsVoiceEnabled, currentUser }) {
  const recognitionRef = useRef(null)
  const isStoppedRef = useRef(false)
  const location = useLocation()
  const isOnAITutorPage = location.pathname === '/ai-tutor'
  
  useEffect(() => {
    // Don't run wake word listener if voice is already enabled, on AI Tutor page, or for hearing impaired
    if (isVoiceEnabled || isOnAITutorPage || currentUser?.type === 'hearing-impairment') {
      isStoppedRef.current = true
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
        } catch (e) {
          // Ignore
        }
        recognitionRef.current = null
      }
      return
    }
    
    // Check if speech recognition is supported
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      return
    }
    
    isStoppedRef.current = false
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    recognitionRef.current = new SpeechRecognition()
    
    const recognition = recognitionRef.current
    recognition.continuous = true
    recognition.interimResults = false
    recognition.lang = 'en-US'
    
    recognition.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          const transcript = event.results[i][0].transcript.toLowerCase().trim()
          console.log('Wake word listener heard:', transcript)
          
          // Check for wake commands
          if (transcript.includes('voice on') || 
              transcript.includes('turn voice on') || 
              transcript.includes('enable voice') ||
              transcript.includes('start voice') ||
              transcript.includes('activate voice')) {
            console.log('Wake word detected! Enabling voice assistant...')
            
            // Stop wake word listener first
            isStoppedRef.current = true
            try {
              recognition.stop()
            } catch (e) {
              // Ignore
            }
            
            // Enable voice assistant (this will trigger auto-start in VoiceAssistant)
            setIsVoiceEnabled(true)
            
            // Dispatch event to auto-start listening in VoiceAssistant
            setTimeout(() => {
              window.dispatchEvent(new CustomEvent('voiceAssistantAutoStart'))
            }, 100)
            
            // Announce activation
            if (window.speechSynthesis) {
              const utterance = new SpeechSynthesisUtterance('Voice assistant activated and listening.')
              utterance.rate = 1.0
              utterance.volume = 1.0
              window.speechSynthesis.speak(utterance)
            }
          }
        }
      }
    }
    
    recognition.onerror = (event) => {
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        console.log('Wake word listener error:', event.error)
      }
    }
    
    recognition.onend = () => {
      // Restart if voice is still disabled and not intentionally stopped
      if (!isStoppedRef.current && recognitionRef.current) {
        setTimeout(() => {
          if (!isStoppedRef.current && recognitionRef.current) {
            try {
              recognitionRef.current.start()
            } catch (e) {
              console.log('Could not restart wake word listener:', e.message)
            }
          }
        }, 300)
      }
    }
    
    // Start listening for wake word after a delay
    setTimeout(() => {
      if (!isStoppedRef.current && recognitionRef.current) {
        try {
          recognition.start()
          console.log('Wake word listener started - say "voice on" to activate')
        } catch (e) {
          console.log('Could not start wake word listener:', e.message)
        }
      }
    }, 500)
    
    return () => {
      isStoppedRef.current = true
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
        } catch (e) {
          // Ignore
        }
        recognitionRef.current = null
      }
    }
  }, [isVoiceEnabled, isOnAITutorPage, currentUser, setIsVoiceEnabled])
  
  return null // This component doesn't render anything
}

// Protected Route - redirects to login if not authenticated
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()
  const location = useLocation()
  
  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        flexDirection: 'column',
        gap: '16px'
      }}>
        <div style={{
          width: '40px',
          height: '40px',
          border: '4px solid #e5e7eb',
          borderTopColor: '#2563eb',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }}></div>
        <p>Loading...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    )
  }
  
  if (!isAuthenticated) {
    // Redirect to login, but save the intended destination
    return <Navigate to="/login" state={{ from: location }} replace />
  }
  
  return children
}

// Wrapper to hide AITutorButton on AI Tutor page (prevents mic conflicts)
function AITutorButtonWrapper({ currentUser }) {
  const location = useLocation()
  const isOnAITutorPage = location.pathname === '/ai-tutor'
  
  if (isOnAITutorPage || currentUser?.type !== 'autism') {
    return null
  }
  
  return (
    <AITutorButton 
      autismFriendly={true}
      position="bottom-right"
    />
  )
}

// Wrapper to hide VoiceAssistant on AI Tutor page (prevents mic conflicts)
function VoiceAssistantWrapper({ isVoiceEnabled, currentUser }) {
  const location = useLocation()
  const isOnAITutorPage = location.pathname === '/ai-tutor'
  
  // Don't show on AI Tutor page or for hearing impaired users
  if (isOnAITutorPage || !isVoiceEnabled || currentUser?.type === 'hearing-impairment') {
    return null
  }
  
  return <VoiceAssistant />
}

// Wrapper to hide Header on login page
function HeaderWrapper({ isVoiceEnabled, setIsVoiceEnabled, currentUser }) {
  const location = useLocation()
  
  // Hide header on login page
  if (location.pathname === '/login') {
    return null
  }
  
  return (
    <Header 
      isVoiceEnabled={isVoiceEnabled}
      setIsVoiceEnabled={setIsVoiceEnabled}
      currentUser={currentUser}
    />
  )
}

function App() {
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(false)
  const [currentUser, setCurrentUser] = useState(null)

  useEffect(() => {
    // Auto-announce page load for screen readers
    const announcement = "Welcome to the Inclusive Learning Platform. This application supports voice commands and visual learning."
    
    // Use live region for announcements
    const liveRegion = document.createElement('div')
    liveRegion.setAttribute('aria-live', 'polite')
    liveRegion.setAttribute('aria-atomic', 'true')
    liveRegion.className = 'sr-only'
    liveRegion.textContent = announcement
    document.body.appendChild(liveRegion)

    // Clean up after announcement
    setTimeout(() => {
      document.body.removeChild(liveRegion)
    }, 3000)
  }, [])
  
  // Listen for voice assistant toggle events from VoiceAssistant component
  useEffect(() => {
    const handleVoiceToggle = (event) => {
      console.log('Voice toggle event received:', event.detail)
      setIsVoiceEnabled(event.detail.enabled)
    }
    
    window.addEventListener('voiceAssistantToggle', handleVoiceToggle)
    return () => window.removeEventListener('voiceAssistantToggle', handleVoiceToggle)
  }, [])

  return (
    <AuthProvider>
      <AccessibilityProvider>
        <Router>
          <div className="App">
          {/* Skip navigation link */}
          <a href="#main-content" className="skip-link">
            Skip to main content
          </a>
          
          {/* Live region for dynamic announcements */}
          <div 
            id="live-region" 
            aria-live="polite" 
            aria-atomic="true" 
            className="sr-only"
          ></div>
          
          <HeaderWrapper 
            isVoiceEnabled={isVoiceEnabled}
            setIsVoiceEnabled={setIsVoiceEnabled}
            currentUser={currentUser}
          />
          
          <main id="main-content" role="main">
            <Routes>
              {/* Public route - Login page */}
              <Route 
                path="/login" 
                element={<LoginPage />} 
              />
              
              {/* Protected routes - require authentication */}
              <Route 
                path="/" 
                element={
                  <ProtectedRoute>
                    <HomePage 
                      setCurrentUser={setCurrentUser}
                      currentUser={currentUser}
                    />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/learn/:moduleId" 
                element={
                  <ProtectedRoute>
                    <LearningModule 
                      currentUser={currentUser}
                    />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/demo" 
                element={
                  <ProtectedRoute>
                    <AccessibilityDemo />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/ai-tutor" 
                element={
                  <ProtectedRoute>
                    <AITutorPage />
                  </ProtectedRoute>
                } 
              />
            </Routes>
          </main>
          
          {/* Wake Word Listener - Always listens for "voice on" when voice is disabled */}
          <WakeWordListener 
            isVoiceEnabled={isVoiceEnabled} 
            setIsVoiceEnabled={setIsVoiceEnabled}
            currentUser={currentUser}
          />
          
          {/* Voice Assistant for visually impaired users - disabled for hearing support and AI Tutor page */}
          <VoiceAssistantWrapper isVoiceEnabled={isVoiceEnabled} currentUser={currentUser} />
          
          {/* AI Tutor - Only for autism support users, hidden on AI Tutor page */}
          <AITutorButtonWrapper currentUser={currentUser} />

          </div>
        </Router>
      </AccessibilityProvider>
    </AuthProvider>
  )
}

export default App