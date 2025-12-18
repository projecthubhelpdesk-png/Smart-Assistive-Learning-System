import { useState, useEffect, useCallback, useRef } from 'react'

const DEFAULT_WAKE_WORDS = [
  'hey alex', 'hey sarah', 'hey sara',
  'hi alex', 'hi sarah', 'hi sara',
  'okay alex', 'okay sarah', 'okay sara',
  'ok alex', 'ok sarah', 'ok sara'
]

export default function useWakeWord({
  onWakeWord,
  wakeWords = DEFAULT_WAKE_WORDS,
  enabled = true
}) {
  const [isListening, setIsListening] = useState(false)
  const [isSupported, setIsSupported] = useState(false)
  const [detectedWord, setDetectedWord] = useState(null)
  const [isActivated, setIsActivated] = useState(false)
  
  const recognitionRef = useRef(null)
  const onWakeWordRef = useRef(onWakeWord)
  const enabledRef = useRef(enabled)
  const isActivatedRef = useRef(false)
  const restartTimeoutRef = useRef(null)
  const wakeWordsRef = useRef(wakeWords)

  // Keep refs in sync
  useEffect(() => { onWakeWordRef.current = onWakeWord }, [onWakeWord])
  useEffect(() => { enabledRef.current = enabled }, [enabled])
  useEffect(() => { isActivatedRef.current = isActivated }, [isActivated])
  useEffect(() => { wakeWordsRef.current = wakeWords }, [wakeWords])

  // Create recognition instance
  const createRecognition = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) return null

    const recognition = new SpeechRecognition()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = 'en-US'
    recognition.maxAlternatives = 5
    return recognition
  }, [])

  // Start listening for wake word
  const startListening = useCallback(() => {
    if (isActivatedRef.current || !enabledRef.current) {
      console.log('👂 Cannot start - activated:', isActivatedRef.current, 'enabled:', enabledRef.current)
      return
    }

    // Clean up existing
    if (restartTimeoutRef.current) clearTimeout(restartTimeoutRef.current)
    if (recognitionRef.current) {
      try { recognitionRef.current.stop() } catch (e) {}
    }

    const recognition = createRecognition()
    if (!recognition) return

    recognition.onstart = () => {
      console.log('👂 Listening for wake word...')
      setIsListening(true)
    }

    recognition.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        for (let j = 0; j < event.results[i].length; j++) {
          const transcript = event.results[i][j].transcript.toLowerCase().trim()
          if (transcript.length > 2) console.log('👂 Heard:', transcript)

          for (const wakeWord of wakeWordsRef.current) {
            if (transcript.includes(wakeWord)) {
              console.log('🎯 WAKE WORD DETECTED:', wakeWord)
              const calledSarah = wakeWord.includes('sarah') || wakeWord.includes('sara')
              
              setDetectedWord(wakeWord)
              setIsActivated(true)
              isActivatedRef.current = true
              setIsListening(false)
              
              try { recognition.stop() } catch (e) {}
              if (restartTimeoutRef.current) clearTimeout(restartTimeoutRef.current)

              const idx = transcript.indexOf(wakeWord)
              const command = transcript.substring(idx + wakeWord.length).trim()

              onWakeWordRef.current?.({
                wakeWord,
                assistant: calledSarah ? 'girl' : 'boy',
                command: command || null,
                fullTranscript: transcript
              })
              return
            }
          }
        }
      }
    }

    recognition.onerror = (event) => {
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        console.log('👂 Wake word error:', event.error)
      }
    }

    recognition.onend = () => {
      setIsListening(false)
      // Auto-restart if still enabled and not activated
      if (enabledRef.current && !isActivatedRef.current) {
        restartTimeoutRef.current = setTimeout(() => {
          if (enabledRef.current && !isActivatedRef.current) {
            startListening()
          }
        }, 300)
      }
    }

    recognitionRef.current = recognition
    
    try { 
      recognition.start()
    } catch (e) {
      console.log('👂 Start failed, retrying...')
      restartTimeoutRef.current = setTimeout(startListening, 500)
    }
  }, [createRecognition])

  // Stop listening
  const stopListening = useCallback(() => {
    if (restartTimeoutRef.current) clearTimeout(restartTimeoutRef.current)
    if (recognitionRef.current) {
      try { recognitionRef.current.stop() } catch (e) {}
    }
    setIsListening(false)
  }, [])

  // Reset activation state and restart listening
  const resetActivation = useCallback(() => {
    console.log('👂 Resetting wake word - will listen again')
    setIsActivated(false)
    setDetectedWord(null)
    isActivatedRef.current = false
  }, [])

  // Main effect - start/stop based on enabled state
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setIsSupported(false)
      return
    }
    setIsSupported(true)

    if (!enabled) {
      console.log('👂 Wake word disabled')
      stopListening()
      return
    }

    // Request mic permission and start
    const init = async () => {
      try {
        console.log('👂 Requesting microphone for wake word...')
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        stream.getTracks().forEach(track => track.stop())
        console.log('✅ Mic ready for wake word')
        
        // Small delay then start
        setTimeout(() => {
          if (enabledRef.current && !isActivatedRef.current) {
            startListening()
          }
        }, 200)
      } catch (err) {
        console.log('❌ Mic permission denied for wake word')
      }
    }

    init()

    return () => {
      stopListening()
    }
  }, [enabled, startListening, stopListening])

  return { 
    isListening, 
    isSupported, 
    isActivated, 
    detectedWord, 
    resetActivation,
    startListening 
  }
}
