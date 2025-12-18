import React, { createContext, useContext, useState, useEffect } from 'react'

const AccessibilityContext = createContext()

export const useAccessibility = () => {
  const context = useContext(AccessibilityContext)
  if (!context) {
    throw new Error('useAccessibility must be used within AccessibilityProvider')
  }
  return context
}

const AccessibilityProvider = ({ children }) => {
  const [preferences, setPreferences] = useState({
    // Visual impairment support
    voiceEnabled: false,
    speechRate: 1.0,
    speechLanguage: 'en-US',
    audioDescriptions: true,
    
    // Hearing impairment support
    subtitlesEnabled: true,
    visualIndicators: true,
    signLanguageOverlay: false,
    
    // Autism support
    aiTutorEnabled: false,
    aiTutorVoice: 'calm',
    aiTutorAppearance: 'friendly',
    distractionFreeMode: false,
    structuredRoutines: true,
    
    // General accessibility
    highContrast: false,
    largeText: false,
    reducedMotion: false,
    keyboardNavigation: true,
    
    // Theme
    darkMode: false
  })

  // Load preferences from localStorage
  useEffect(() => {
    const savedPreferences = localStorage.getItem('accessibility-preferences')
    if (savedPreferences) {
      setPreferences(prev => ({
        ...prev,
        ...JSON.parse(savedPreferences)
      }))
    }
  }, [])

  // Save preferences to localStorage
  useEffect(() => {
    localStorage.setItem('accessibility-preferences', JSON.stringify(preferences))
  }, [preferences])

  // Apply accessibility settings to document
  useEffect(() => {
    const root = document.documentElement
    
    if (preferences.highContrast) {
      root.classList.add('high-contrast')
    } else {
      root.classList.remove('high-contrast')
    }
    
    if (preferences.largeText) {
      root.classList.add('large-text')
    } else {
      root.classList.remove('large-text')
    }
    
    if (preferences.reducedMotion) {
      root.classList.add('reduced-motion')
    } else {
      root.classList.remove('reduced-motion')
    }
    
    if (preferences.darkMode) {
      root.classList.add('dark-mode')
      document.body.classList.add('dark-mode')
    } else {
      root.classList.remove('dark-mode')
      document.body.classList.remove('dark-mode')
    }
  }, [preferences])

  const updatePreference = (key, value) => {
    setPreferences(prev => ({
      ...prev,
      [key]: value
    }))
  }

  const announceToScreenReader = (message, priority = 'polite') => {
    const liveRegion = document.getElementById('live-region')
    if (liveRegion) {
      liveRegion.setAttribute('aria-live', priority)
      liveRegion.textContent = message
      
      // Clear after announcement
      setTimeout(() => {
        liveRegion.textContent = ''
      }, 1000)
    }
  }

  const speakText = (text, options = {}) => {
    if (!window.speechSynthesis) {
      console.warn('Speech synthesis not supported')
      return
    }
    
    // Stop any current speech
    window.speechSynthesis.cancel()
    
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = options.rate || preferences.speechRate || 1.0
    utterance.lang = options.language || preferences.speechLanguage || 'en-US'
    utterance.volume = 1.0
    
    // Add error handling
    utterance.onerror = (event) => {
      console.error('Speech synthesis error:', event.error)
    }
    
    utterance.onstart = () => {
      console.log('Speech started:', text.substring(0, 50) + '...')
    }
    
    window.speechSynthesis.speak(utterance)
  }

  const value = {
    preferences,
    updatePreference,
    announceToScreenReader,
    speakText
  }

  return (
    <AccessibilityContext.Provider value={value}>
      {children}
    </AccessibilityContext.Provider>
  )
}

export default AccessibilityProvider