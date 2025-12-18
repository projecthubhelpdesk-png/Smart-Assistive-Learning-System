import { useState, useCallback, useRef, useEffect } from 'react'

/**
 * Advanced TTS hook that uses backend Coqui TTS with lip sync
 * Falls back to Web Speech API if backend unavailable
 */
export default function useAdvancedTTS({
  backendUrl = 'http://localhost:8001',
  onVisemeChange,
  onSpeakingChange,
  fallbackToWebSpeech = true
}) {
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [backendAvailable, setBackendAvailable] = useState(null)
  const [currentViseme, setCurrentViseme] = useState('X')
  const audioRef = useRef(null)
  const visemeTimeoutRef = useRef(null)

  // Check backend availability on mount
  useEffect(() => {
    checkBackend()
    return () => {
      if (visemeTimeoutRef.current) {
        clearTimeout(visemeTimeoutRef.current)
      }
    }
  }, [])

  const checkBackend = async () => {
    try {
      const response = await fetch(`${backendUrl}/health`, { 
        method: 'GET',
        signal: AbortSignal.timeout(3000)
      })
      const data = await response.json()
      setBackendAvailable(data.tts_available)
    } catch {
      setBackendAvailable(false)
    }
  }

  // Animate visemes based on timing data
  const animateVisemes = useCallback((visemes) => {
    if (!visemes || visemes.length === 0) return

    let index = 0
    const animate = () => {
      if (index < visemes.length) {
        const viseme = visemes[index]
        setCurrentViseme(viseme.viseme || viseme.value || 'X')
        onVisemeChange?.(viseme.viseme || viseme.value || 'X')
        
        const nextTime = visemes[index + 1]?.time || viseme.time + 0.1
        const delay = (nextTime - viseme.time) * 1000
        
        index++
        visemeTimeoutRef.current = setTimeout(animate, Math.max(delay, 50))
      } else {
        setCurrentViseme('X')
        onVisemeChange?.('X')
      }
    }
    
    animate()
  }, [onVisemeChange])

  // Speak using backend TTS
  const speakWithBackend = useCallback(async (text) => {
    setIsLoading(true)
    
    try {
      const response = await fetch(`${backendUrl}/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          speed: 0.9,
          generate_lipsync: true
        })
      })
      
      if (!response.ok) {
        throw new Error('TTS request failed')
      }
      
      const data = await response.json()
      
      // Create audio element
      if (audioRef.current) {
        audioRef.current.pause()
      }
      
      const audio = new Audio(`${backendUrl}${data.audio_url}`)
      audioRef.current = audio
      
      audio.onplay = () => {
        setIsSpeaking(true)
        setIsLoading(false)
        onSpeakingChange?.(true)
        
        // Start viseme animation
        if (data.visemes && data.visemes.length > 0) {
          animateVisemes(data.visemes)
        }
      }
      
      audio.onended = () => {
        setIsSpeaking(false)
        onSpeakingChange?.(false)
        setCurrentViseme('X')
        onVisemeChange?.('X')
        
        // Clean up audio file
        fetch(`${backendUrl}${data.audio_url}`, { method: 'DELETE' }).catch(() => {})
      }
      
      audio.onerror = () => {
        setIsSpeaking(false)
        setIsLoading(false)
        onSpeakingChange?.(false)
      }
      
      await audio.play()
      
    } catch (error) {
      console.error('Backend TTS error:', error)
      setIsLoading(false)
      
      // Fallback to Web Speech API
      if (fallbackToWebSpeech) {
        speakWithWebSpeech(text)
      }
    }
  }, [backendUrl, animateVisemes, onSpeakingChange, onVisemeChange, fallbackToWebSpeech])

  // Fallback: Web Speech API
  const speakWithWebSpeech = useCallback((text) => {
    if (!('speechSynthesis' in window)) return
    
    window.speechSynthesis.cancel()
    
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 0.9
    utterance.pitch = 1
    
    // Simple viseme generation for Web Speech
    const generateSimpleVisemes = () => {
      const visemes = []
      const charDuration = 0.08
      let time = 0
      
      for (const char of text.toLowerCase()) {
        if ('aeiou'.includes(char)) {
          visemes.push({ time, viseme: char === 'a' ? 'A' : char === 'e' ? 'E' : 'C' })
        } else if ('bmp'.includes(char)) {
          visemes.push({ time, viseme: 'B' })
        } else if (char === ' ') {
          visemes.push({ time, viseme: 'X' })
        }
        time += charDuration
      }
      return visemes
    }
    
    utterance.onstart = () => {
      setIsSpeaking(true)
      onSpeakingChange?.(true)
      animateVisemes(generateSimpleVisemes())
    }
    
    utterance.onend = () => {
      setIsSpeaking(false)
      onSpeakingChange?.(false)
      setCurrentViseme('X')
      onVisemeChange?.('X')
    }
    
    window.speechSynthesis.speak(utterance)
  }, [animateVisemes, onSpeakingChange, onVisemeChange])

  // Main speak function
  const speak = useCallback((text) => {
    if (!text) return
    
    if (backendAvailable) {
      speakWithBackend(text)
    } else if (fallbackToWebSpeech) {
      speakWithWebSpeech(text)
    }
  }, [backendAvailable, speakWithBackend, speakWithWebSpeech, fallbackToWebSpeech])

  // Stop speaking
  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
    
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    
    if (visemeTimeoutRef.current) {
      clearTimeout(visemeTimeoutRef.current)
    }
    
    setIsSpeaking(false)
    setIsLoading(false)
    setCurrentViseme('X')
    onSpeakingChange?.(false)
    onVisemeChange?.('X')
  }, [onSpeakingChange, onVisemeChange])

  return {
    isSpeaking,
    isLoading,
    backendAvailable,
    currentViseme,
    speak,
    stop,
    checkBackend
  }
}
