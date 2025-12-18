import { useState, useCallback, useRef, useEffect } from 'react'

/**
 * Speech recognition hook with explicit microphone permission
 */
export default function useSpeechRecognition({ 
  onResult, 
  onError,
  language = 'en-US' 
}) {
  const [isListening, setIsListening] = useState(false)
  const [isSupported, setIsSupported] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [interimTranscript, setInterimTranscript] = useState('')
  
  const recognitionRef = useRef(null)
  const onResultRef = useRef(onResult)
  const onErrorRef = useRef(onError)

  useEffect(() => {
    onResultRef.current = onResult
    onErrorRef.current = onError
  }, [onResult, onError])

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    setIsSupported(!!SpeechRecognition)
  }, [])

  const startListening = useCallback(async () => {
    console.log('=== START LISTENING ===')
    
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      alert('Speech recognition not supported in this browser. Please use Chrome or Edge.')
      return
    }

    // First, request microphone permission explicitly
    try {
      console.log('Requesting microphone permission...')
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      console.log('✅ Microphone permission granted')
      // Stop the stream immediately - we just needed permission
      stream.getTracks().forEach(track => track.stop())
    } catch (err) {
      console.log('❌ Microphone permission denied:', err)
      alert('Microphone permission is required for voice input. Please allow microphone access and try again.')
      return
    }

    // Small delay after getting permission
    await new Promise(resolve => setTimeout(resolve, 200))

    // Now create speech recognition
    const recognition = new SpeechRecognition()
    recognition.continuous = false
    recognition.interimResults = true
    recognition.lang = language
    recognition.maxAlternatives = 1
    
    recognition.onstart = () => {
      console.log('🎤 Listening - speak now!')
      setIsListening(true)
    }
    
    recognition.onaudiostart = () => {
      console.log('🔊 Audio capture active')
    }
    
    recognition.onspeechstart = () => {
      console.log('🗣️ Speech detected')
    }
    
    recognition.onresult = (event) => {
      let final = ''
      let interim = ''
      
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const text = event.results[i][0].transcript
        if (event.results[i].isFinal) {
          final += text
        } else {
          interim += text
        }
      }
      
      if (interim) {
        console.log('💭 Hearing:', interim)
        setInterimTranscript(interim)
      }
      
      if (final) {
        console.log('✅ You said:', final)
        setTranscript(final)
        setInterimTranscript('')
        setIsListening(false)
        
        // Call the callback
        onResultRef.current?.(final)
      }
    }
    
    recognition.onerror = (event) => {
      console.log('❌ Recognition error:', event.error)
      
      if (event.error === 'not-allowed') {
        alert('Microphone access was denied. Please allow microphone permission in your browser settings.')
      } else if (event.error === 'no-speech') {
        console.log('No speech detected - try speaking louder or closer to the mic')
      } else if (event.error === 'aborted') {
        console.log('Recognition was aborted')
      }
      
      setIsListening(false)
    }
    
    recognition.onend = () => {
      console.log('🔚 Recognition session ended')
      setIsListening(false)
      recognitionRef.current = null
    }
    
    recognitionRef.current = recognition
    
    try {
      recognition.start()
      console.log('🚀 Started listening')
    } catch (e) {
      console.log('Failed to start:', e.message)
      setIsListening(false)
    }
  }, [language])

  const stopListening = useCallback(() => {
    console.log('=== STOP LISTENING ===')
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch (e) {}
      recognitionRef.current = null
    }
    setIsListening(false)
    setInterimTranscript('')
  }, [])

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening()
    } else {
      startListening()
    }
  }, [isListening, startListening, stopListening])

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop() } catch (e) {}
      }
    }
  }, [])

  return {
    isListening,
    isSupported,
    transcript,
    interimTranscript,
    startListening,
    stopListening,
    toggleListening
  }
}
