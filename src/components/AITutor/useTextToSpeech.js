import { useState, useCallback, useRef, useEffect } from 'react'

// Viseme timing for lip sync
const PHONEME_DURATION = 70 // ms per phoneme

/**
 * Custom hook for Text-to-Speech with lip sync and gender-specific voices
 */
export default function useTextToSpeech({
  onVisemeChange,
  onSpeakingChange,
  rate = 0.9,
  pitch = 1,
  volume = 1,
  voiceGender = 'male' // 'male' or 'female'
}) {
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isSupported, setIsSupported] = useState(false)
  const [availableVoices, setAvailableVoices] = useState([])
  const [currentViseme, setCurrentViseme] = useState('X')
  const [selectedVoice, setSelectedVoice] = useState(null)
  const utteranceRef = useRef(null)
  const visemeIntervalRef = useRef(null)
  const currentGenderRef = useRef(voiceGender)

  // Initialize and get available voices
  useEffect(() => {
    if ('speechSynthesis' in window) {
      setIsSupported(true)
      
      const loadVoices = () => {
        const voices = window.speechSynthesis.getVoices()
        setAvailableVoices(voices)
        
        // Auto-select voice based on gender
        if (voices.length > 0) {
          selectVoiceByGender(voices, currentGenderRef.current)
        }
      }
      
      loadVoices()
      window.speechSynthesis.onvoiceschanged = loadVoices
    }
    
    return () => {
      if (visemeIntervalRef.current) {
        clearInterval(visemeIntervalRef.current)
      }
    }
  }, [])

  // Select voice by gender
  const selectVoiceByGender = useCallback((voices, gender) => {
    if (!voices || voices.length === 0) return

    // Keywords to identify voice gender
    const maleKeywords = ['male', 'david', 'james', 'mark', 'paul', 'daniel', 'george', 'guy']
    const femaleKeywords = ['female', 'samantha', 'victoria', 'karen', 'susan', 'zira', 'hazel', 'linda', 'woman', 'girl']

    let selectedVoice = null

    // Try to find a voice matching the gender
    if (gender === 'female') {
      selectedVoice = voices.find(v => {
        const name = v.name.toLowerCase()
        return femaleKeywords.some(kw => name.includes(kw))
      })
      
      // Fallback: look for voices that are typically female
      if (!selectedVoice) {
        selectedVoice = voices.find(v => 
          v.name.includes('Zira') || 
          v.name.includes('Samantha') ||
          v.name.includes('Google UK English Female') ||
          v.name.includes('Microsoft Zira')
        )
      }
    } else {
      selectedVoice = voices.find(v => {
        const name = v.name.toLowerCase()
        return maleKeywords.some(kw => name.includes(kw))
      })
      
      // Fallback: look for voices that are typically male
      if (!selectedVoice) {
        selectedVoice = voices.find(v => 
          v.name.includes('David') || 
          v.name.includes('Google UK English Male') ||
          v.name.includes('Microsoft David')
        )
      }
    }

    // Final fallback: use first English voice or any voice
    if (!selectedVoice) {
      selectedVoice = voices.find(v => v.lang.startsWith('en')) || voices[0]
    }

    setSelectedVoice(selectedVoice)
    console.log(`Selected ${gender} voice:`, selectedVoice?.name)
  }, [])

  // Function to change voice by gender
  const setVoiceByGender = useCallback((gender) => {
    currentGenderRef.current = gender
    if (availableVoices.length > 0) {
      selectVoiceByGender(availableVoices, gender)
    }
  }, [availableVoices, selectVoiceByGender])

  // Update voice when gender prop changes
  useEffect(() => {
    if (voiceGender !== currentGenderRef.current) {
      setVoiceByGender(voiceGender)
    }
  }, [voiceGender, setVoiceByGender])

  // Generate visemes from text for lip sync
  const generateVisemes = useCallback((text) => {
    const visemes = []
    const words = text.toLowerCase().split(/\s+/)
    
    words.forEach(word => {
      for (let i = 0; i < word.length; i++) {
        const char = word[i]
        let viseme = 'X'
        
        // Map characters to visemes
        if ('aáàâä'.includes(char)) viseme = 'A'
        else if ('eéèêë'.includes(char)) viseme = 'E'
        else if ('iíìîï'.includes(char)) viseme = 'I'
        else if ('oóòôö'.includes(char)) viseme = 'O'
        else if ('uúùûü'.includes(char)) viseme = 'U'
        else if ('bmp'.includes(char)) viseme = 'B'
        else if ('fv'.includes(char)) viseme = 'F'
        else if ('tdnlsz'.includes(char)) viseme = 'D'
        else if ('kg'.includes(char)) viseme = 'G'
        else if ('jy'.includes(char)) viseme = 'I'
        else if ('r'.includes(char)) viseme = 'H'
        else if ('wq'.includes(char)) viseme = 'U'
        else if ('ch'.includes(char)) viseme = 'G'
        else if ('th'.includes(char)) viseme = 'H'
        
        if (viseme !== 'X') {
          visemes.push(viseme)
        }
      }
      visemes.push('X') // Pause between words
    })
    
    return visemes
  }, [])

  // Animate visemes during speech
  const animateVisemes = useCallback((visemes) => {
    let index = 0
    
    visemeIntervalRef.current = setInterval(() => {
      if (index < visemes.length) {
        const viseme = visemes[index]
        setCurrentViseme(viseme)
        onVisemeChange?.(viseme)
        index++
      } else {
        // Loop back for continuous speech
        index = 0
      }
    }, PHONEME_DURATION)
  }, [onVisemeChange])

  // Main speak function
  const speak = useCallback((text) => {
    if (!isSupported || !text) return

    // Cancel any ongoing speech
    window.speechSynthesis.cancel()
    
    if (visemeIntervalRef.current) {
      clearInterval(visemeIntervalRef.current)
    }
    
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = rate
    utterance.pitch = pitch
    utterance.volume = volume
    
    // Use selected voice
    if (selectedVoice) {
      utterance.voice = selectedVoice
    }
    
    utterance.onstart = () => {
      setIsSpeaking(true)
      onSpeakingChange?.(true)
      
      // Start viseme animation
      const visemes = generateVisemes(text)
      animateVisemes(visemes)
    }
    
    utterance.onend = () => {
      setIsSpeaking(false)
      onSpeakingChange?.(false)
      setCurrentViseme('X')
      onVisemeChange?.('X')
      
      if (visemeIntervalRef.current) {
        clearInterval(visemeIntervalRef.current)
      }
    }
    
    utterance.onerror = (event) => {
      console.error('Speech synthesis error:', event)
      setIsSpeaking(false)
      onSpeakingChange?.(false)
      
      if (visemeIntervalRef.current) {
        clearInterval(visemeIntervalRef.current)
      }
    }
    
    utteranceRef.current = utterance
    window.speechSynthesis.speak(utterance)
  }, [isSupported, rate, pitch, volume, selectedVoice, generateVisemes, animateVisemes, onSpeakingChange, onVisemeChange])

  // Stop speaking
  const stop = useCallback(() => {
    window.speechSynthesis.cancel()
    setIsSpeaking(false)
    onSpeakingChange?.(false)
    setCurrentViseme('X')
    onVisemeChange?.('X')
    
    if (visemeIntervalRef.current) {
      clearInterval(visemeIntervalRef.current)
    }
  }, [onSpeakingChange, onVisemeChange])

  const pause = useCallback(() => {
    window.speechSynthesis.pause()
  }, [])

  const resume = useCallback(() => {
    window.speechSynthesis.resume()
  }, [])

  return {
    isSpeaking,
    isSupported,
    availableVoices,
    currentViseme,
    selectedVoice,
    speak,
    stop,
    pause,
    resume,
    setVoiceByGender
  }
}
