/**
 * Accessible Video Player Component
 * Designed specifically for hearing support with automatic subtitle generation.
 * Features:
 * - Auto-enabled subtitles
 * - Adjustable font size, color, and background
 * - High contrast styling
 * - Segment replay functionality
 * - Works with muted audio
 */

import React, { useState, useRef, useEffect, useCallback } from 'react'

const SUBTITLE_API_URL = 'http://localhost:8000'

const AccessibleVideoPlayer = ({ 
  videoUrl, 
  videoId,
  title = 'Video',
  existingSubtitleUrl = null,
  onSubtitlesGenerated = null,
  userPreferences = {}
}) => {
  // Video state
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(1)
  const [isMuted, setIsMuted] = useState(false)
  
  // Subtitle state
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(true) // Auto-enabled for hearing support
  const [currentSubtitle, setCurrentSubtitle] = useState('')
  const [subtitleSegments, setSubtitleSegments] = useState([])
  const [subtitleUrl, setSubtitleUrl] = useState(existingSubtitleUrl)
  
  // Subtitle generation state
  const [isGenerating, setIsGenerating] = useState(false)
  const [generationProgress, setGenerationProgress] = useState(0)
  const [generationStatus, setGenerationStatus] = useState('')
  const [jobId, setJobId] = useState(null)
  const [isAutoGenerating, setIsAutoGenerating] = useState(false) // Track if auto-generation is in progress
  const [backendAvailable, setBackendAvailable] = useState(null) // null = unknown, true/false = checked
  
  // Subtitle styling state (accessibility features)
  const [subtitleSettings, setSubtitleSettings] = useState({
    fontSize: userPreferences.subtitleFontSize || 'large',    // small, medium, large, xlarge
    fontColor: userPreferences.subtitleColor || '#ffffff',
    backgroundColor: userPreferences.subtitleBg || 'rgba(0, 0, 0, 0.8)',
    position: 'bottom'  // bottom, top
  })
  
  // Show settings panel
  const [showSettings, setShowSettings] = useState(false)
  
  // Multi-language subtitle state
  const [availableLanguages, setAvailableLanguages] = useState([])
  const [currentLanguage, setCurrentLanguage] = useState('en')
  const [isTranslating, setIsTranslating] = useState(false)
  const [translationProgress, setTranslationProgress] = useState(0)
  
  // Multi-language audio dubbing state (replaces original audio)
  const [audioDubbingEnabled, setAudioDubbingEnabled] = useState(false)
  const [dubbingLanguage, setDubbingLanguage] = useState('en')
  const [audioSpeed, setAudioSpeed] = useState(1.0)
  const [availableVoices, setAvailableVoices] = useState([])
  const [selectedVoice, setSelectedVoice] = useState(null)
  const [isSpeaking, setIsSpeaking] = useState(false)
  
  // Fullscreen state
  const [isFullscreen, setIsFullscreen] = useState(false)
  
  const videoRef = useRef(null)
  const videoContainerRef = useRef(null)
  const trackRef = useRef(null)
  const pollingRef = useRef(null)
  const lastSpokenSegmentRef = useRef(null)
  const speechSynthRef = useRef(window.speechSynthesis)

  // Font size mapping
  const fontSizeMap = {
    small: '14px',
    medium: '18px',
    large: '22px',
    xlarge: '28px'
  }

  // Parse VTT/SRT content to segments
  const parseSubtitles = useCallback((content, format = 'vtt') => {
    const segments = []
    const lines = content.split('\n')
    let currentSegment = null
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim()
      
      // Skip WEBVTT header and empty lines
      if (line === 'WEBVTT' || line === '' || line.startsWith('STYLE') || line.startsWith('::cue')) {
        continue
      }
      
      // Check for timestamp line
      const timestampMatch = line.match(/(\d{2}:\d{2}:\d{2}[.,]\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}[.,]\d{3})/)
      
      if (timestampMatch) {
        if (currentSegment) {
          segments.push(currentSegment)
        }
        
        currentSegment = {
          start: parseTimestamp(timestampMatch[1]),
          end: parseTimestamp(timestampMatch[2]),
          text: ''
        }
      } else if (currentSegment && line && !line.match(/^\d+$/)) {
        // Add text to current segment (skip numeric cue identifiers)
        currentSegment.text += (currentSegment.text ? '\n' : '') + line
      }
    }
    
    if (currentSegment) {
      segments.push(currentSegment)
    }
    
    return segments
  }, [])

  // Parse timestamp to seconds
  const parseTimestamp = (timestamp) => {
    const parts = timestamp.replace(',', '.').split(':')
    const hours = parseInt(parts[0], 10)
    const minutes = parseInt(parts[1], 10)
    const seconds = parseFloat(parts[2])
    return hours * 3600 + minutes * 60 + seconds
  }

  // Load subtitles from URL
  const loadSubtitles = useCallback(async (url) => {
    try {
      const response = await fetch(url)
      const content = await response.text()
      const segments = parseSubtitles(content)
      setSubtitleSegments(segments)
      console.log(`Loaded ${segments.length} subtitle segments`)
    } catch (error) {
      console.error('Failed to load subtitles:', error)
    }
  }, [parseSubtitles])

  // Load existing subtitles on mount or auto-generate if none exist
  useEffect(() => {
    if (subtitleUrl) {
      loadSubtitles(subtitleUrl)
    } else if (videoUrl && !isGenerating && !subtitleSegments.length) {
      // Auto-generate subtitles for hearing support if no subtitles exist
      // Check if backend is available first
      checkBackendAndAutoGenerate()
    }
  }, [subtitleUrl, loadSubtitles, videoUrl])

  // Check if subtitle backend is available and auto-generate
  const checkBackendAndAutoGenerate = async () => {
    try {
      const response = await fetch(`${SUBTITLE_API_URL}/api/health`, { 
        method: 'GET',
        signal: AbortSignal.timeout(3000) // 3 second timeout
      })
      
      if (response.ok) {
        setBackendAvailable(true)
        console.log('Subtitle backend available, auto-generating subtitles for hearing support...')
        setIsAutoGenerating(true)
        setGenerationStatus('🎯 Auto-generating subtitles for hearing support...')
        
        // Small delay to let video load first
        setTimeout(() => {
          generateSubtitles()
        }, 1500)
      } else {
        setBackendAvailable(false)
        console.log('Subtitle backend not responding, skipping auto-generation')
      }
    } catch (error) {
      setBackendAvailable(false)
      console.log('Subtitle backend not available:', error.message)
      // Backend not available, user can manually generate later
    }
  }

  // Update current subtitle based on video time
  useEffect(() => {
    if (!subtitlesEnabled || subtitleSegments.length === 0) {
      setCurrentSubtitle('')
      return
    }
    
    const segment = subtitleSegments.find(
      seg => currentTime >= seg.start && currentTime <= seg.end
    )
    
    if (segment) {
      console.log('Subtitle found:', segment.text.substring(0, 30), 'at time:', currentTime)
    }
    
    setCurrentSubtitle(segment ? segment.text : '')
  }, [currentTime, subtitleSegments, subtitlesEnabled])

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current)
      }
    }
  }, [])

  // Generate subtitles for video
  const generateSubtitles = async () => {
    if (!videoUrl) return
    
    setIsGenerating(true)
    setGenerationProgress(0)
    setGenerationStatus('Preparing video for transcription...')
    
    try {
      const formData = new FormData()
      
      // Check if video is from local server or external URL
      const isLocalVideo = videoUrl.includes('localhost') || videoUrl.includes('127.0.0.1')
      
      if (isLocalVideo) {
        // For local XAMPP videos, fetch the video file and upload to Whisper backend
        setGenerationStatus('Fetching local video file...')
        try {
          const videoResponse = await fetch(videoUrl, {
            mode: 'cors',
            credentials: 'omit'
          })
          
          if (!videoResponse.ok) {
            throw new Error(`Failed to fetch video: ${videoResponse.status}`)
          }
          
          const videoBlob = await videoResponse.blob()
          
          // Determine file extension from URL
          const urlParts = videoUrl.split('.')
          const extension = urlParts[urlParts.length - 1].split('?')[0] || 'mp4'
          
          formData.append('video', videoBlob, `video.${extension}`)
          console.log('Local video fetched, size:', videoBlob.size, 'bytes')
        } catch (fetchError) {
          console.error('Failed to fetch local video:', fetchError)
          setGenerationStatus('Unable to access video file. Please check CORS settings.')
          setIsGenerating(false)
          return
        }
      } else {
        // For external URLs (like sample videos), fetch directly
        setGenerationStatus('Downloading video...')
        const videoResponse = await fetch(videoUrl)
        const videoBlob = await videoResponse.blob()
        formData.append('video', videoBlob, 'video.mp4')
      }
      
      formData.append('language', 'en')
      formData.append('model_size', 'small')
      
      setGenerationStatus('Uploading to transcription server... (this may take a moment)')
      console.log('Uploading video to transcription server...', formData)
      
      // Use XMLHttpRequest for upload progress tracking
      const uploadPromise = new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest()
        
        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable) {
            const percentComplete = Math.round((e.loaded / e.total) * 100)
            setGenerationStatus(`Uploading video: ${percentComplete}%`)
            setGenerationProgress(Math.round(percentComplete * 0.1)) // 0-10% for upload
          }
        })
        
        xhr.addEventListener('load', () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const data = JSON.parse(xhr.responseText)
              resolve(data)
            } catch (e) {
              reject(new Error('Invalid response from server'))
            }
          } else {
            reject(new Error(`Upload failed: ${xhr.status}`))
          }
        })
        
        xhr.addEventListener('error', () => reject(new Error('Network error during upload')))
        xhr.addEventListener('timeout', () => reject(new Error('Upload timed out')))
        
        xhr.open('POST', `${SUBTITLE_API_URL}/api/generate-subtitles`)
        xhr.timeout = 300000 // 5 minute timeout for large videos
        xhr.send(formData)
      })
      
      const data = await uploadPromise
      console.log('Upload response data:', data)
      
      if (data.job_id) {
        console.log('Job ID received:', data.job_id)
        setJobId(data.job_id)
        setGenerationStatus('Transcription started, please wait...')
        
        // Start polling immediately
        startPolling(data.job_id)
      } else {
        throw new Error(data.detail || 'Failed to start subtitle generation')
      }
    } catch (error) {
      console.error('Failed to generate subtitles:', error)
      setIsGenerating(false)
      setIsAutoGenerating(false)
      setGenerationStatus(`Error: ${error.message}`)
    }
  }
  
  // Separate polling function for better control
  const startPolling = (jobIdToTrack) => {
    console.log('Starting polling for job:', jobIdToTrack)
    
    const pollStatus = async () => {
      try {
        console.log('Polling status for job:', jobIdToTrack)
        const response = await fetch(`${SUBTITLE_API_URL}/api/status/${jobIdToTrack}`)
        const data = await response.json()
        
        console.log('Poll response:', data)
        setGenerationProgress(data.progress || 0)
        setGenerationStatus(data.message || 'Processing...')
        
        if (data.status === 'complete') {
          console.log('Transcription complete!')
          setIsGenerating(false)
          setIsAutoGenerating(false)
          setSubtitlesEnabled(true) // Auto-enable subtitles
          
          if (data.subtitles?.vtt) {
            const vttUrl = `${SUBTITLE_API_URL}${data.subtitles.vtt}`
            console.log('Loading subtitles from:', vttUrl)
            setSubtitleUrl(vttUrl)
            
            // Save subtitle URL to database for future use
            if (videoId) {
              saveSubtitleToDatabase(videoId, vttUrl)
            }
            
            // Load the VTT file to get segments
            try {
              const vttResponse = await fetch(vttUrl)
              const vttContent = await vttResponse.text()
              const segments = parseSubtitles(vttContent)
              console.log('Parsed subtitle segments:', segments.length)
              setSubtitleSegments(segments)
            } catch (e) {
              console.error('Failed to load VTT file:', e)
            }
          }
          
          if (data.segments) {
            setSubtitleSegments(data.segments.map(seg => ({
              start: seg.start,
              end: seg.end,
              text: seg.text
            })))
          }
          
          if (onSubtitlesGenerated) {
            onSubtitlesGenerated(data.subtitles)
          }
          
          clearInterval(pollingRef.current)
        } else if (data.status === 'error') {
          console.error('Transcription error:', data.error)
          setIsGenerating(false)
          setIsAutoGenerating(false)
          setGenerationStatus(`Error: ${data.error || 'Unknown error'}`)
          clearInterval(pollingRef.current)
        }
      } catch (error) {
        console.error('Failed to poll status:', error)
      }
    }
    
    // Clear any existing polling
    if (pollingRef.current) {
      clearInterval(pollingRef.current)
    }
    
    // Poll immediately, then every 2 seconds
    pollStatus()
    pollingRef.current = setInterval(pollStatus, 2000)
  }

  // Save subtitle URL to database for future use
  const saveSubtitleToDatabase = async (vidId, subtitleUrl) => {
    try {
      console.log('Saving subtitle URL to database for video:', vidId)
      const response = await fetch('http://localhost/blind%20student/api/update-subtitle.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          video_id: vidId,
          subtitle_url: subtitleUrl
        })
      })
      
      const result = await response.json()
      if (result.success) {
        console.log('Subtitle URL saved to database successfully')
      } else {
        console.error('Failed to save subtitle URL:', result.error)
      }
    } catch (error) {
      console.error('Error saving subtitle URL to database:', error)
    }
  }

  // Initialize available languages when subtitles are loaded
  useEffect(() => {
    if (subtitleSegments.length > 0 && availableLanguages.length === 0) {
      // Start with English as the original language
      setAvailableLanguages([{
        code: 'en',
        name: 'English',
        is_original: true
      }])
      // Store original segments
      if (!originalSegmentsRef.current) {
        originalSegmentsRef.current = [...subtitleSegments]
      }
    }
  }, [subtitleSegments.length, availableLanguages.length])

  // Translate subtitles to a new language (client-side using Google Translate)
  const translateSubtitles = async (targetLanguage) => {
    if (isTranslating || subtitleSegments.length === 0) return
    
    setIsTranslating(true)
    setTranslationProgress(0)
    
    // Store original segments for switching back
    if (!originalSegmentsRef.current) {
      originalSegmentsRef.current = [...subtitleSegments]
    }
    
    try {
      const translatedSegments = []
      const total = subtitleSegments.length
      
      for (let i = 0; i < subtitleSegments.length; i++) {
        const seg = subtitleSegments[i]
        
        // Translate using Google Translate API (free)
        const translatedText = await translateText(seg.text, targetLanguage)
        
        translatedSegments.push({
          ...seg,
          text: translatedText,
          originalText: seg.text
        })
        
        setTranslationProgress(Math.round(((i + 1) / total) * 100))
      }
      
      setSubtitleSegments(translatedSegments)
      setCurrentLanguage(targetLanguage)
      setIsTranslating(false)
      
      // Add to available languages
      const langNames = {
        en: 'English', hi: 'Hindi', ta: 'Tamil', te: 'Telugu', kn: 'Kannada',
        ml: 'Malayalam', mr: 'Marathi', bn: 'Bengali', gu: 'Gujarati', pa: 'Punjabi',
        ur: 'Urdu', es: 'Spanish', fr: 'French', de: 'German', zh: 'Chinese',
        ja: 'Japanese', ko: 'Korean', ar: 'Arabic'
      }
      
      if (!availableLanguages.find(l => l.code === targetLanguage)) {
        setAvailableLanguages(prev => [...prev, {
          code: targetLanguage,
          name: langNames[targetLanguage] || targetLanguage,
          is_original: false
        }])
      }
      
    } catch (error) {
      console.error('Translation failed:', error)
      setIsTranslating(false)
    }
  }
  
  // Translate text using Google Translate (free API)
  const translateText = async (text, targetLang) => {
    if (!text.trim() || targetLang === 'en') return text
    
    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`
      
      const response = await fetch(url)
      const data = await response.json()
      
      if (data && data[0]) {
        return data[0].map(part => part[0]).filter(Boolean).join('')
      }
      return text
    } catch (error) {
      console.warn('Translation failed for:', text.substring(0, 30))
      return text
    }
  }
  
  // Reference to store original English segments
  const originalSegmentsRef = useRef(null)

  // ============== MULTI-LANGUAGE AUDIO DUBBING ==============
  // Replaces original video audio with TTS in selected language
  
  // Load available voices for TTS
  useEffect(() => {
    const loadVoices = () => {
      const voices = speechSynthRef.current.getVoices()
      if (voices.length > 0) {
        setAvailableVoices(voices)
        // Set default voice based on language
        const defaultVoice = voices.find(v => v.lang.startsWith('en')) || voices[0]
        setSelectedVoice(defaultVoice)
      }
    }
    
    loadVoices()
    speechSynthRef.current.onvoiceschanged = loadVoices
    
    return () => {
      speechSynthRef.current.cancel()
    }
  }, [])

  // When dubbing is enabled, mute the original video audio
  useEffect(() => {
    if (videoRef.current) {
      if (audioDubbingEnabled && dubbingLanguage !== 'en') {
        // Mute original audio when dubbing in another language
        videoRef.current.muted = true
        setIsMuted(true)
      }
    }
  }, [audioDubbingEnabled, dubbingLanguage])

  // Language code mapping for TTS
  const langCodeMap = {
    'hi': 'hi-IN', 'ta': 'ta-IN', 'te': 'te-IN', 'kn': 'kn-IN', 'ml': 'ml-IN',
    'mr': 'mr-IN', 'bn': 'bn-IN', 'gu': 'gu-IN', 'pa': 'pa-IN',
    'es': 'es-ES', 'fr': 'fr-FR', 'de': 'de-DE', 
    'ja': 'ja-JP', 'ko': 'ko-KR', 'zh': 'zh-CN', 'ar': 'ar-SA'
  }

  // Find best voice for a language
  const findVoiceForLanguage = useCallback((langCode) => {
    const fullCode = langCodeMap[langCode] || langCode
    const shortCode = langCode.split('-')[0]
    
    // Try to find exact match first
    let voice = availableVoices.find(v => v.lang === fullCode)
    
    // Try partial match
    if (!voice) {
      voice = availableVoices.find(v => v.lang.startsWith(shortCode))
    }
    
    // Try Google voices (they usually have better language support)
    if (!voice) {
      voice = availableVoices.find(v => 
        v.name.toLowerCase().includes('google') && v.lang.startsWith(shortCode)
      )
    }
    
    return voice
  }, [availableVoices])

  // Translate text on-the-fly for dubbing
  const translateForDubbing = useCallback(async (text, targetLang) => {
    if (!text.trim() || targetLang === 'en') return text
    
    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`
      const response = await fetch(url)
      const data = await response.json()
      
      if (data && data[0]) {
        return data[0].map(part => part[0]).filter(Boolean).join('')
      }
      return text
    } catch (error) {
      console.warn('Translation failed:', error)
      return text
    }
  }, [])

  // Speak text using browser TTS with proper language
  const speakTextDirect = useCallback((text, langCode, segmentEnd) => {
    if (!text) return
    
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = audioSpeed
    utterance.volume = 1.0
    utterance.pitch = 1.0
    
    // Set the language explicitly
    const fullLangCode = langCodeMap[langCode] || langCode
    utterance.lang = fullLangCode
    
    // Try to find a voice for this language
    const voice = findVoiceForLanguage(langCode)
    if (voice) {
      utterance.voice = voice
      console.log(`🔊 Speaking in ${langCode} with voice: ${voice.name}`)
    } else {
      console.log(`🔊 Speaking in ${langCode} (no specific voice, using lang=${fullLangCode})`)
    }
    
    utterance.onstart = () => {
      setIsSpeaking(true)
    }
    
    utterance.onend = () => {
      setIsSpeaking(false)
      // Resume video after speech ends
      if (videoRef.current && segmentEnd) {
        videoRef.current.currentTime = segmentEnd
        videoRef.current.play()
        setIsPlaying(true)
      }
    }
    
    utterance.onerror = (e) => {
      console.log('TTS error:', e.error)
      setIsSpeaking(false)
      // Resume video on error - skip to next segment
      if (videoRef.current && segmentEnd) {
        videoRef.current.currentTime = segmentEnd
        videoRef.current.play()
        setIsPlaying(true)
      }
    }
    
    speechSynthRef.current.speak(utterance)
  }, [audioSpeed, findVoiceForLanguage])

  // Main speak function - translates then speaks
  const speakText = useCallback(async (text, segmentEnd) => {
    if (!text || !audioDubbingEnabled || dubbingLanguage === 'en') return
    
    // Cancel any ongoing speech
    speechSynthRef.current.cancel()
    
    // Pause video while translating and speaking
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause()
    }
    
    setIsSpeaking(true)
    
    try {
      // Translate the text first
      console.log(`📝 Translating to ${dubbingLanguage}: "${text.substring(0, 50)}..."`)
      const translatedText = await translateForDubbing(text, dubbingLanguage)
      console.log(`✅ Translated: "${translatedText.substring(0, 50)}..."`)
      
      // Now speak the translated text
      speakTextDirect(translatedText, dubbingLanguage, segmentEnd)
    } catch (error) {
      console.error('Dubbing error:', error)
      setIsSpeaking(false)
      // Resume video on error
      if (videoRef.current && segmentEnd) {
        videoRef.current.currentTime = segmentEnd
        videoRef.current.play()
        setIsPlaying(true)
      }
    }
  }, [audioDubbingEnabled, dubbingLanguage, translateForDubbing, speakTextDirect])

  // Auto-speak translated subtitles (dubbing effect) - SYNCED
  useEffect(() => {
    // Only dub if enabled and not in English (English uses original audio)
    if (!audioDubbingEnabled || dubbingLanguage === 'en') return
    if (!currentSubtitle || isSpeaking) return
    
    // Find current segment - use original English text for translation
    const currentSeg = subtitleSegments.find(
      seg => currentTime >= seg.start && currentTime <= seg.end
    )
    
    // Only speak if it's a new segment
    if (currentSeg && currentSeg.start !== lastSpokenSegmentRef.current) {
      lastSpokenSegmentRef.current = currentSeg.start
      
      // Use original text if available, otherwise use current subtitle
      const textToSpeak = currentSeg.originalText || currentSeg.text || currentSubtitle
      speakText(textToSpeak, currentSeg.end)
    }
  }, [currentSubtitle, audioDubbingEnabled, dubbingLanguage, currentTime, subtitleSegments, speakText, isSpeaking])

  // Stop speaking when video is manually paused
  useEffect(() => {
    if (!isPlaying && isSpeaking && !audioDubbingEnabled) {
      speechSynthRef.current.cancel()
      setIsSpeaking(false)
    }
  }, [isPlaying, isSpeaking, audioDubbingEnabled])

  // Change dubbing language - translates subtitles and sets voice
  const changeDubbingLanguage = useCallback(async (langCode) => {
    setDubbingLanguage(langCode)
    
    if (langCode === 'en') {
      // Switch back to English - unmute original audio
      if (videoRef.current) {
        videoRef.current.muted = false
        setIsMuted(false)
      }
      // Restore original subtitles
      if (originalSegmentsRef.current) {
        setSubtitleSegments(originalSegmentsRef.current)
        setCurrentLanguage('en')
      }
      speechSynthRef.current.cancel()
    } else {
      // Mute original audio for dubbing
      if (videoRef.current) {
        videoRef.current.muted = true
        setIsMuted(true)
      }
      
      // Find a voice for this language
      const voice = availableVoices.find(v => v.lang.startsWith(langCode))
      if (voice) {
        setSelectedVoice(voice)
      }
      
      // Translate subtitles to the dubbing language
      if (currentLanguage !== langCode) {
        await translateSubtitles(langCode)
      }
    }
  }, [availableVoices, currentLanguage, translateSubtitles])

  // Switch to an already-translated language or translate
  const switchLanguage = async (langCode) => {
    if (langCode === 'en' && originalSegmentsRef.current) {
      // Switch back to English (original)
      setSubtitleSegments(originalSegmentsRef.current)
      setCurrentLanguage('en')
    } else if (langCode === currentLanguage) {
      // Already on this language
      return
    } else {
      // Translate to new language
      translateSubtitles(langCode)
    }
  }

  // Video event handlers
  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime)
    }
  }

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration)
    }
  }

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause()
      } else {
        videoRef.current.play()
      }
      setIsPlaying(!isPlaying)
    }
  }

  const handleSeek = (time) => {
    if (videoRef.current) {
      videoRef.current.currentTime = time
      setCurrentTime(time)
    }
  }

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted
      setIsMuted(!isMuted)
    }
  }

  // Jump to specific subtitle segment
  const jumpToSegment = (segment) => {
    handleSeek(segment.start)
    if (!isPlaying) {
      togglePlay()
    }
  }

  // Replay current segment
  const replayCurrentSegment = () => {
    const segment = subtitleSegments.find(
      seg => currentTime >= seg.start && currentTime <= seg.end
    )
    if (segment) {
      handleSeek(segment.start)
    }
  }

  // Format time for display
  const formatTime = (time) => {
    const minutes = Math.floor(time / 60)
    const seconds = Math.floor(time % 60)
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }

  // Toggle fullscreen
  const toggleFullscreen = () => {
    if (!videoContainerRef.current) return
    
    if (!document.fullscreenElement) {
      videoContainerRef.current.requestFullscreen().then(() => {
        setIsFullscreen(true)
      }).catch(err => {
        console.error('Error entering fullscreen:', err)
      })
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false)
      }).catch(err => {
        console.error('Error exiting fullscreen:', err)
      })
    }
  }

  // Listen for fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }
    
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [])

  return (
    <div style={{ width: '100%', maxWidth: '900px', margin: '0 auto' }}>
      {/* Video Container */}
      <div 
        ref={videoContainerRef}
        style={{ 
          position: 'relative', 
          backgroundColor: '#000', 
          borderRadius: isFullscreen ? '0' : '20px 20px 0 0', 
          overflow: 'hidden' 
        }}
      >
        <video
          ref={videoRef}
          src={videoUrl}
          style={{ width: '100%', display: 'block' }}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          crossOrigin="anonymous"
        >
          {/* Native track element removed - using custom overlay for better accessibility styling */}
        </video>

        {/* Custom Subtitle Overlay (for better styling control) */}
        {subtitlesEnabled && currentSubtitle && (
          <div
            style={{
              position: 'absolute',
              bottom: isFullscreen ? '80px' : '60px',
              left: '50%',
              transform: 'translateX(-50%)',
              backgroundColor: subtitleSettings.backgroundColor,
              color: subtitleSettings.fontColor,
              fontSize: isFullscreen ? '28px' : fontSizeMap[subtitleSettings.fontSize],
              padding: '12px 24px',
              borderRadius: '8px',
              maxWidth: '80%',
              textAlign: 'center',
              lineHeight: '1.5',
              fontFamily: 'Arial, sans-serif',
              fontWeight: '500',
              textShadow: '2px 2px 4px rgba(0, 0, 0, 0.5)',
              zIndex: 100,
              whiteSpace: 'pre-line',
              pointerEvents: 'none'
            }}
            aria-live="polite"
            role="status"
          >
            {currentSubtitle}
          </div>
        )}

        {/* Fullscreen Button */}
        <button
          onClick={toggleFullscreen}
          style={{
            position: 'absolute',
            bottom: '16px',
            right: '16px',
            width: '44px',
            height: '44px',
            background: 'rgba(0, 0, 0, 0.6)',
            backdropFilter: 'blur(4px)',
            border: '2px solid rgba(255, 255, 255, 0.3)',
            borderRadius: '12px',
            color: 'white',
            fontSize: '20px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.2s ease',
            zIndex: 20,
            outline: 'none'
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.background = 'rgba(99, 102, 241, 0.8)'
            e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.6)'
            e.currentTarget.style.transform = 'scale(1.1)'
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.background = 'rgba(0, 0, 0, 0.6)'
            e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.3)'
            e.currentTarget.style.transform = 'scale(1)'
          }}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          title={isFullscreen ? 'Exit fullscreen (Esc)' : 'Fullscreen'}
        >
          {isFullscreen ? '⛶' : '⛶'}
        </button>
      </div>

      {/* Video Controls */}
      <div style={{
        background: 'linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%)',
        padding: '20px',
        borderRadius: '0 0 20px 20px'
      }}>
        {/* Progress Bar */}
        <div
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect()
            const pos = (e.clientX - rect.left) / rect.width
            handleSeek(pos * duration)
          }}
          style={{
            width: '100%',
            height: '10px',
            background: 'linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%)',
            borderRadius: '5px',
            cursor: 'pointer',
            marginBottom: '20px',
            position: 'relative',
            boxShadow: 'inset 0 1px 3px rgba(0, 0, 0, 0.1)'
          }}
        >
          <div
            style={{
              width: `${(currentTime / duration) * 100}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #6366f1 0%, #8b5cf6 100%)',
              borderRadius: '5px',
              transition: 'width 0.1s ease',
              boxShadow: '0 2px 6px rgba(99, 102, 241, 0.4)'
            }}
          />
          {/* Subtitle markers */}
          {subtitleSegments.map((seg, idx) => (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: `${(seg.start / duration) * 100}%`,
                top: '-3px',
                width: '4px',
                height: '16px',
                background: 'linear-gradient(180deg, #a5b4fc 0%, #6366f1 100%)',
                borderRadius: '2px',
                opacity: 0.7
              }}
              title={seg.text.substring(0, 50)}
            />
          ))}
        </div>

        {/* Control Buttons */}
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '10px', 
          flexWrap: 'wrap',
          padding: '16px 20px',
          background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
          borderRadius: '16px',
          border: '1px solid rgba(99, 102, 241, 0.1)',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)'
        }}>
          {/* Play/Pause */}
          <button
            onClick={togglePlay}
            style={{
              minWidth: '110px',
              padding: '12px 20px',
              background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              fontWeight: '600',
              fontSize: '14px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3)',
              transition: 'all 0.2s ease',
              outline: 'none'
            }}
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? '⏸️ Pause' : '▶️ Play'}
          </button>

          {/* Time Display */}
          <span style={{ 
            fontSize: '14px', 
            color: '#64748b',
            fontWeight: '600',
            padding: '8px 12px',
            background: '#f1f5f9',
            borderRadius: '8px',
            fontFamily: 'monospace'
          }}>
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>

          {/* Mute Toggle */}
          <button
            onClick={toggleMute}
            style={{
              padding: '12px 16px',
              background: isMuted ? 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)' : 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)',
              color: isMuted ? 'white' : '#475569',
              border: '2px solid',
              borderColor: isMuted ? 'transparent' : '#e2e8f0',
              borderRadius: '12px',
              fontWeight: '600',
              fontSize: '16px',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              outline: 'none'
            }}
            aria-label={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? '🔇' : '🔊'}
          </button>

          {/* Subtitle Toggle */}
          <button
            onClick={() => setSubtitlesEnabled(!subtitlesEnabled)}
            style={{
              padding: '12px 18px',
              background: subtitlesEnabled ? 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)' : 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)',
              color: subtitlesEnabled ? 'white' : '#475569',
              border: '2px solid',
              borderColor: subtitlesEnabled ? 'transparent' : '#e2e8f0',
              borderRadius: '12px',
              fontWeight: '700',
              fontSize: '13px',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              outline: 'none',
              letterSpacing: '0.5px'
            }}
            aria-pressed={subtitlesEnabled}
            aria-label="Toggle subtitles"
          >
            CC {subtitlesEnabled ? 'ON' : 'OFF'}
          </button>

          {/* Multi-Language Audio Toggle */}
          {subtitleSegments.length > 0 && (
            <button
              onClick={() => setAudioDubbingEnabled(!audioDubbingEnabled)}
              style={{
                padding: '12px 18px',
                background: audioDubbingEnabled ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' : 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)',
                color: audioDubbingEnabled ? 'white' : '#475569',
                border: '2px solid',
                borderColor: audioDubbingEnabled ? 'transparent' : '#e2e8f0',
                borderRadius: '12px',
                fontWeight: '600',
                fontSize: '13px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.2s ease',
                outline: 'none'
              }}
              aria-pressed={audioDubbingEnabled}
              aria-label="Toggle multi-language audio dubbing"
              title="Multi-language audio - replaces original audio with selected language"
            >
              🌐 Audio {audioDubbingEnabled ? dubbingLanguage.toUpperCase() : 'EN'}
              {isSpeaking && <span style={{ animation: 'pulse 1s infinite' }}>🎙️</span>}
            </button>
          )}

          {/* Replay Segment */}
          {subtitleSegments.length > 0 && (
            <button
              onClick={replayCurrentSegment}
              style={{
                padding: '12px 18px',
                background: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)',
                color: '#475569',
                border: '2px solid #e2e8f0',
                borderRadius: '12px',
                fontWeight: '600',
                fontSize: '13px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.2s ease',
                outline: 'none'
              }}
              aria-label="Replay current subtitle segment"
              title="Replay current segment"
            >
              🔄 Replay
            </button>
          )}

          {/* Settings */}
          <button
            onClick={() => setShowSettings(!showSettings)}
            style={{
              padding: '12px 18px',
              background: showSettings ? 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)' : 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)',
              color: showSettings ? 'white' : '#475569',
              border: '2px solid',
              borderColor: showSettings ? 'transparent' : '#e2e8f0',
              borderRadius: '12px',
              fontWeight: '600',
              fontSize: '13px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.2s ease',
              outline: 'none'
            }}
            aria-label="Subtitle settings"
          >
            ⚙️ Settings
          </button>

          {/* Generate Subtitles Button - only show if no subtitles exist */}
          {!subtitleUrl && !isGenerating && subtitleSegments.length === 0 && (
            <button
              onClick={generateSubtitles}
              className="btn btn-primary"
              style={{ marginLeft: 'auto' }}
            >
              🎯 Generate Subtitles
            </button>
          )}
          
          {/* Show indicator when subtitles are available */}
          {(subtitleUrl || subtitleSegments.length > 0) && !isGenerating && (
            <span style={{ 
              marginLeft: 'auto', 
              padding: '8px 16px',
              background: 'linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%)',
              color: '#047857',
              fontSize: '13px',
              fontWeight: '600',
              borderRadius: '20px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}>
              ✅ Subtitles Ready
            </span>
          )}
        </div>

        {/* Auto-generation notification for hearing support */}
        {isAutoGenerating && !subtitleSegments.length && !isGenerating && (
          <div style={{ 
            marginTop: '16px', 
            padding: '12px 16px', 
            backgroundColor: '#e3f2fd', 
            borderRadius: '8px',
            border: '1px solid #90caf9',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            <span style={{ fontSize: '20px' }}>👂</span>
            <span style={{ color: '#1565c0', fontWeight: '500' }}>
              Hearing Support: Checking for AI subtitle generation...
            </span>
          </div>
        )}

        {/* Generation Progress */}
        {isGenerating && (
          <div style={{ marginTop: '16px', padding: '16px', backgroundColor: '#e8f5e8', borderRadius: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              {isAutoGenerating && <span style={{ fontSize: '20px' }}>👂</span>}
              <span style={{ flex: 1 }}>
                {isAutoGenerating ? '🎯 Auto-generating subtitles for hearing support: ' : '🔄 '}
                {generationStatus}
              </span>
              <span style={{ fontWeight: '600' }}>{generationProgress}%</span>
            </div>
            <div style={{ width: '100%', height: '8px', backgroundColor: '#ddd', borderRadius: '4px' }}>
              <div
                style={{
                  width: `${generationProgress}%`,
                  height: '100%',
                  backgroundColor: 'var(--success-color, #22c55e)',
                  borderRadius: '4px',
                  transition: 'width 0.3s ease'
                }}
              />
            </div>
            {isAutoGenerating && (
              <p style={{ marginTop: '8px', fontSize: '12px', color: '#666' }}>
                AI is transcribing the video audio to generate subtitles automatically.
              </p>
            )}
          </div>
        )}

        {/* Backend unavailable notice - only show when not generating */}
        {backendAvailable === false && !subtitleUrl && !subtitleSegments.length && !isGenerating && (
          <div style={{ 
            marginTop: '16px', 
            padding: '12px 16px', 
            backgroundColor: '#fff3e0', 
            borderRadius: '8px',
            border: '1px solid #ffcc80'
          }}>
            <span style={{ color: '#e65100' }}>
              ⚠️ Subtitle generation service is not available. Start the backend server to enable AI subtitles.
            </span>
          </div>
        )}

        {/* Subtitle Settings Panel */}
        {showSettings && (
          <div style={{
            marginTop: '20px',
            padding: '24px',
            background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
            borderRadius: '20px',
            border: '1px solid rgba(99, 102, 241, 0.1)',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)'
          }}>
            <h4 style={{ 
              marginBottom: '24px', 
              fontSize: '20px', 
              fontWeight: '700',
              background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}>
              <span style={{ 
                width: '36px', 
                height: '36px', 
                background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                borderRadius: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '18px',
                WebkitTextFillColor: 'white'
              }}>⚙️</span>
              Subtitle Settings
            </h4>
            
            {/* Language Selection - Multi-language Support */}
            {subtitleSegments.length > 0 && (
              <div style={{ 
                marginBottom: '24px', 
                padding: '20px', 
                background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)', 
                borderRadius: '16px', 
                border: '1px solid #93c5fd' 
              }}>
                <label style={{ 
                  display: 'flex', 
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '16px', 
                  fontWeight: '700', 
                  color: '#1d4ed8',
                  fontSize: '15px'
                }}>
                  <span style={{
                    width: '28px',
                    height: '28px',
                    background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '14px'
                  }}>🌐</span>
                  Subtitle Language
                </label>
                
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                  {/* Available languages */}
                  {availableLanguages.map(lang => (
                    <button
                      key={lang.code}
                      onClick={() => switchLanguage(lang.code)}
                      disabled={isTranslating}
                      style={{
                        padding: '8px 16px',
                        borderRadius: '20px',
                        border: currentLanguage === lang.code ? '2px solid #2563eb' : '1px solid #ddd',
                        backgroundColor: currentLanguage === lang.code ? '#dbeafe' : '#fff',
                        cursor: isTranslating ? 'not-allowed' : 'pointer',
                        fontWeight: currentLanguage === lang.code ? '600' : '400'
                      }}
                    >
                      {lang.name} {lang.is_original && '(Original)'}
                    </button>
                  ))}
                </div>
                
                {/* Translate to new language */}
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <select
                    id="translate-language"
                    disabled={isTranslating}
                    style={{ 
                      flex: 1, 
                      padding: '12px 16px', 
                      borderRadius: '12px', 
                      border: '2px solid #e2e8f0',
                      fontSize: '14px',
                      fontWeight: '500',
                      outline: 'none',
                      cursor: 'pointer',
                      background: 'white'
                    }}
                    defaultValue=""
                  >
                    <option value="" disabled>Select language to translate...</option>
                    <option value="hi">Hindi (हिन्दी)</option>
                    <option value="ta">Tamil (தமிழ்)</option>
                    <option value="te">Telugu (తెలుగు)</option>
                    <option value="kn">Kannada (ಕನ್ನಡ)</option>
                    <option value="ml">Malayalam (മലയാളം)</option>
                    <option value="mr">Marathi (मराठी)</option>
                    <option value="bn">Bengali (বাংলা)</option>
                    <option value="gu">Gujarati (ગુજરાતી)</option>
                    <option value="pa">Punjabi (ਪੰਜਾਬੀ)</option>
                    <option value="ur">Urdu (اردو)</option>
                    <option value="es">Spanish (Español)</option>
                    <option value="fr">French (Français)</option>
                    <option value="de">German (Deutsch)</option>
                    <option value="zh">Chinese (中文)</option>
                    <option value="ja">Japanese (日本語)</option>
                    <option value="ko">Korean (한국어)</option>
                    <option value="ar">Arabic (العربية)</option>
                  </select>
                  <button
                    onClick={() => {
                      const select = document.getElementById('translate-language')
                      if (select.value) translateSubtitles(select.value)
                    }}
                    disabled={isTranslating}
                    style={{ 
                      whiteSpace: 'nowrap',
                      padding: '12px 24px',
                      background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '12px',
                      fontWeight: '600',
                      fontSize: '14px',
                      cursor: isTranslating ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)',
                      transition: 'all 0.2s ease',
                      outline: 'none'
                    }}
                  >
                    {isTranslating ? `⏳ ${translationProgress}%` : '🌐 Translate'}
                  </button>
                </div>
                
                {isTranslating && (
                  <div style={{ marginTop: '12px' }}>
                    <div style={{ width: '100%', height: '6px', backgroundColor: '#ddd', borderRadius: '3px' }}>
                      <div style={{
                        width: `${translationProgress}%`,
                        height: '100%',
                        backgroundColor: '#2563eb',
                        borderRadius: '3px',
                        transition: 'width 0.3s'
                      }} />
                    </div>
                  </div>
                )}
              </div>
            )}
            
            <div style={{ display: 'grid', gap: '20px', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
              {/* Font Size */}
              <div>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '10px', 
                  fontWeight: '600',
                  fontSize: '13px',
                  color: '#475569',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Font Size
                </label>
                <select
                  value={subtitleSettings.fontSize}
                  onChange={(e) => setSubtitleSettings(prev => ({ ...prev, fontSize: e.target.value }))}
                  style={{ 
                    width: '100%', 
                    padding: '12px 16px', 
                    borderRadius: '12px', 
                    border: '2px solid #e2e8f0',
                    fontSize: '14px',
                    fontWeight: '500',
                    outline: 'none',
                    cursor: 'pointer',
                    background: 'white'
                  }}
                >
                  <option value="small">Small (14px)</option>
                  <option value="medium">Medium (18px)</option>
                  <option value="large">Large (22px)</option>
                  <option value="xlarge">Extra Large (28px)</option>
                </select>
              </div>

              {/* Font Color */}
              <div>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '10px', 
                  fontWeight: '600',
                  fontSize: '13px',
                  color: '#475569',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Text Color
                </label>
                <select
                  value={subtitleSettings.fontColor}
                  onChange={(e) => setSubtitleSettings(prev => ({ ...prev, fontColor: e.target.value }))}
                  style={{ 
                    width: '100%', 
                    padding: '12px 16px', 
                    borderRadius: '12px', 
                    border: '2px solid #e2e8f0',
                    fontSize: '14px',
                    fontWeight: '500',
                    outline: 'none',
                    cursor: 'pointer',
                    background: 'white'
                  }}
                >
                  <option value="#ffffff">White</option>
                  <option value="#ffff00">Yellow</option>
                  <option value="#00ff00">Green</option>
                  <option value="#00ffff">Cyan</option>
                </select>
              </div>

              {/* Background Color */}
              <div>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '10px', 
                  fontWeight: '600',
                  fontSize: '13px',
                  color: '#475569',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Background
                </label>
                <select
                  value={subtitleSettings.backgroundColor}
                  onChange={(e) => setSubtitleSettings(prev => ({ ...prev, backgroundColor: e.target.value }))}
                  style={{ 
                    width: '100%', 
                    padding: '12px 16px', 
                    borderRadius: '12px', 
                    border: '2px solid #e2e8f0',
                    fontSize: '14px',
                    fontWeight: '500',
                    outline: 'none',
                    cursor: 'pointer',
                    background: 'white'
                  }}
                >
                  <option value="rgba(0, 0, 0, 0.8)">Dark (80%)</option>
                  <option value="rgba(0, 0, 0, 0.6)">Semi-Dark (60%)</option>
                  <option value="rgba(0, 0, 0, 1)">Solid Black</option>
                  <option value="rgba(0, 0, 50, 0.9)">Dark Blue</option>
                </select>
              </div>

              {/* Position */}
              <div>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '10px', 
                  fontWeight: '600',
                  fontSize: '13px',
                  color: '#475569',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Position
                </label>
                <select
                  value={subtitleSettings.position}
                  onChange={(e) => setSubtitleSettings(prev => ({ ...prev, position: e.target.value }))}
                  style={{ 
                    width: '100%', 
                    padding: '12px 16px', 
                    borderRadius: '12px', 
                    border: '2px solid #e2e8f0',
                    fontSize: '14px',
                    fontWeight: '500',
                    outline: 'none',
                    cursor: 'pointer',
                    background: 'white'
                  }}
                >
                  <option value="bottom">Bottom</option>
                  <option value="top">Top</option>
                </select>
              </div>
            </div>

            {/* Preview */}
            <div style={{ marginTop: '24px' }}>
              <label style={{ 
                display: 'block', 
                marginBottom: '12px', 
                fontWeight: '600',
                fontSize: '13px',
                color: '#475569',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>Preview</label>
              <div style={{
                background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
                padding: '40px 24px',
                borderRadius: '16px',
                textAlign: 'center',
                boxShadow: 'inset 0 2px 10px rgba(0, 0, 0, 0.3)'
              }}>
                <span style={{
                  backgroundColor: subtitleSettings.backgroundColor,
                  color: subtitleSettings.fontColor,
                  fontSize: fontSizeMap[subtitleSettings.fontSize],
                  padding: '12px 24px',
                  borderRadius: '8px',
                  display: 'inline-block',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)'
                }}>
                  Sample subtitle text
                </span>
              </div>
            </div>
            
            {/* Multi-Language Audio Dubbing */}
            {subtitleSegments.length > 0 && (
              <div style={{ 
                marginTop: '24px', 
                padding: '20px', 
                background: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)', 
                borderRadius: '16px', 
                border: '1px solid #6ee7b7' 
              }}>
                <h5 style={{ 
                  marginBottom: '12px', 
                  color: '#065f46', 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '10px',
                  fontSize: '16px',
                  fontWeight: '700'
                }}>
                  <span style={{
                    width: '32px',
                    height: '32px',
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '16px'
                  }}>🌐</span>
                  Multi-Language Audio
                </h5>
                <p style={{ fontSize: '13px', color: '#047857', marginBottom: '16px', lineHeight: '1.5' }}>
                  Replace original video audio with translated speech. Select a language to hear the video in that language.
                </p>
                
                {/* Enable/Disable */}
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={audioDubbingEnabled}
                      onChange={(e) => {
                        setAudioDubbingEnabled(e.target.checked)
                        if (!e.target.checked) {
                          // Restore original audio
                          if (videoRef.current) {
                            videoRef.current.muted = false
                            setIsMuted(false)
                          }
                          speechSynthRef.current.cancel()
                        }
                      }}
                      style={{ width: '18px', height: '18px' }}
                    />
                    <span style={{ fontWeight: '500' }}>Enable Multi-Language Audio</span>
                  </label>
                </div>
                
                {audioDubbingEnabled && (
                  <>
                    {/* Language Selection */}
                    <div style={{ marginBottom: '16px' }}>
                      <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
                        Audio Language
                      </label>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {[
                          { code: 'en', name: 'English (Original)', flag: '🇬🇧' },
                          { code: 'hi', name: 'Hindi', flag: '🇮🇳' },
                          { code: 'ta', name: 'Tamil', flag: '🇮🇳' },
                          { code: 'te', name: 'Telugu', flag: '🇮🇳' },
                          { code: 'kn', name: 'Kannada', flag: '🇮🇳' },
                          { code: 'ml', name: 'Malayalam', flag: '🇮🇳' },
                          { code: 'mr', name: 'Marathi', flag: '🇮🇳' },
                          { code: 'bn', name: 'Bengali', flag: '🇮🇳' },
                          { code: 'gu', name: 'Gujarati', flag: '🇮🇳' },
                          { code: 'pa', name: 'Punjabi', flag: '🇮🇳' },
                          { code: 'es', name: 'Spanish', flag: '🇪🇸' },
                          { code: 'fr', name: 'French', flag: '🇫🇷' },
                          { code: 'de', name: 'German', flag: '🇩🇪' },
                          { code: 'ja', name: 'Japanese', flag: '🇯🇵' },
                          { code: 'ko', name: 'Korean', flag: '🇰🇷' },
                          { code: 'zh', name: 'Chinese', flag: '🇨🇳' },
                          { code: 'ar', name: 'Arabic', flag: '🇸🇦' },
                        ].map(lang => (
                          <button
                            key={lang.code}
                            onClick={() => changeDubbingLanguage(lang.code)}
                            disabled={isTranslating}
                            style={{
                              padding: '8px 16px',
                              borderRadius: '20px',
                              border: dubbingLanguage === lang.code ? '2px solid #065f46' : '1px solid #ddd',
                              backgroundColor: dubbingLanguage === lang.code ? '#d1fae5' : '#fff',
                              cursor: isTranslating ? 'not-allowed' : 'pointer',
                              opacity: 1,
                              fontSize: '13px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px'
                            }}
                            title={`Switch to ${lang.name}`}
                          >
                            <span>{lang.flag}</span>
                            <span>{lang.name}</span>
                            {dubbingLanguage === lang.code && isSpeaking && <span>🎙️</span>}
                          </button>
                        ))}
                      </div>
                      {isTranslating && (
                        <div style={{ marginTop: '8px', color: '#065f46' }}>
                          ⏳ Translating subtitles... {translationProgress}%
                        </div>
                      )}
                    </div>
                    
                    {/* Voice Selection */}
                    <div style={{ display: 'grid', gap: '16px', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
                      <div>
                        <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
                          Voice
                        </label>
                        <select
                          value={selectedVoice?.name || ''}
                          onChange={(e) => {
                            const voice = availableVoices.find(v => v.name === e.target.value)
                            if (voice) setSelectedVoice(voice)
                          }}
                          style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                        >
                          {availableVoices
                            .filter(v => v.lang.startsWith(dubbingLanguage) || dubbingLanguage === 'en')
                            .map((voice, idx) => (
                              <option key={idx} value={voice.name}>
                                {voice.name}
                              </option>
                            ))}
                        </select>
                      </div>
                      
                      {/* Speed */}
                      <div>
                        <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
                          Speech Speed: {audioSpeed.toFixed(1)}x
                        </label>
                        <input
                          type="range"
                          min="0.5"
                          max="2"
                          step="0.1"
                          value={audioSpeed}
                          onChange={(e) => setAudioSpeed(parseFloat(e.target.value))}
                          style={{ width: '100%' }}
                        />
                      </div>
                    </div>
                    
                    {/* Info */}
                    <div style={{ marginTop: '16px', padding: '12px', backgroundColor: '#fff', borderRadius: '8px', fontSize: '13px' }}>
                      <strong>How it works:</strong>
                      <ul style={{ margin: '8px 0 0 16px', padding: 0 }}>
                        <li>English: Plays original video audio</li>
                        <li>Other languages: Mutes video, speaks translated subtitles</li>
                      </ul>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* Subtitle Transcript (for navigation) */}
        {subtitleSegments.length > 0 && (
          <details style={{ marginTop: '20px' }}>
            <summary style={{
              cursor: 'pointer',
              padding: '16px 20px',
              background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
              borderRadius: '16px',
              fontWeight: '600',
              fontSize: '15px',
              color: '#1e293b',
              border: '1px solid rgba(99, 102, 241, 0.1)',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              listStyle: 'none',
              outline: 'none'
            }}>
              <span style={{
                width: '32px',
                height: '32px',
                background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '14px'
              }}>📝</span>
              Full Transcript ({subtitleSegments.length} segments)
            </summary>
            <div style={{
              maxHeight: '300px',
              overflowY: 'auto',
              padding: '20px',
              background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
              borderRadius: '0 0 16px 16px',
              border: '1px solid rgba(99, 102, 241, 0.1)',
              borderTop: 'none',
              marginTop: '-8px'
            }}>
              {subtitleSegments.map((seg, idx) => (
                <div
                  key={idx}
                  onClick={() => jumpToSegment(seg)}
                  style={{
                    padding: '8px 12px',
                    marginBottom: '8px',
                    backgroundColor: currentTime >= seg.start && currentTime <= seg.end
                      ? 'rgba(37, 99, 235, 0.1)'
                      : 'transparent',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    borderLeft: currentTime >= seg.start && currentTime <= seg.end
                      ? '3px solid var(--primary-color, #2563eb)'
                      : '3px solid transparent'
                  }}
                >
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary, #666)' }}>
                    {formatTime(seg.start)}
                  </span>
                  <p style={{ margin: '4px 0 0 0', fontSize: '14px' }}>{seg.text}</p>
                </div>
              ))}
            </div>
          </details>
        )}
      </div>
    </div>
  )
}

export default AccessibleVideoPlayer