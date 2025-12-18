import React, { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAccessibility } from '../contexts/AccessibilityContext'
import './VoiceAssistant.css'

const VoiceAssistant = () => {
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [isSupported, setIsSupported] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const recognitionRef = useRef(null)
  const navigate = useNavigate()
  const location = useLocation()
  const { preferences, speakText, announceToScreenReader } = useAccessibility()

  // Track if we should resume listening after speaking
  const wasListeningRef = useRef(false)

  // Enhanced speakText with status tracking - PAUSES listening to avoid feedback loop
  const enhancedSpeakText = (text, options = {}) => {
    console.log('Speaking:', text.substring(0, 50) + '...')
    setIsSpeaking(true)
    
    if (!window.speechSynthesis) {
      console.warn('Speech synthesis not supported')
      setIsSpeaking(false)
      return
    }
    
    // IMPORTANT: Stop listening while speaking to prevent feedback loop
    if (recognitionRef.current && isListening) {
      wasListeningRef.current = true
      recognitionRef.current.stop()
      console.log('Paused listening while speaking')
    }
    
    // Stop any current speech
    window.speechSynthesis.cancel()
    
    // Wait a moment for cancel to complete
    setTimeout(() => {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.rate = options.rate || preferences.speechRate || 1.0
      utterance.lang = options.language || preferences.speechLanguage || 'en-US'
      utterance.volume = 1.0
      utterance.pitch = 1.0
      
      utterance.onstart = () => {
        console.log('Speech started:', text.substring(0, 30))
        setIsSpeaking(true)
      }
      
      utterance.onend = () => {
        console.log('Speech ended')
        setIsSpeaking(false)
        
        // Resume listening after a short delay (to avoid picking up echo)
        if (wasListeningRef.current) {
          setTimeout(() => {
            if (recognitionRef.current) {
              try {
                recognitionRef.current.start()
                console.log('Resumed listening after speaking')
              } catch (e) {
                console.log('Could not resume listening:', e.message)
              }
            }
            wasListeningRef.current = false
          }, 500) // 500ms delay to avoid echo
        }
      }
      
      utterance.onerror = (event) => {
        console.error('Speech synthesis error:', event.error)
        setIsSpeaking(false)
        
        // Resume listening even on error
        if (wasListeningRef.current) {
          setTimeout(() => {
            if (recognitionRef.current) {
              try {
                recognitionRef.current.start()
              } catch (e) {
                console.log('Could not resume listening:', e.message)
              }
            }
            wasListeningRef.current = false
          }, 500)
        }
      }
      
      // Ensure speech synthesis is ready
      if (window.speechSynthesis.getVoices().length === 0) {
        window.speechSynthesis.addEventListener('voiceschanged', () => {
          window.speechSynthesis.speak(utterance)
        }, { once: true })
      } else {
        window.speechSynthesis.speak(utterance)
      }
    }, 100)
  }

  useEffect(() => {
    // Check if speech recognition is supported
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      setIsSupported(true)
      
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
      recognitionRef.current = new SpeechRecognition()
      
      const recognition = recognitionRef.current
      recognition.continuous = true
      recognition.interimResults = true
      recognition.lang = preferences.speechLanguage || 'en-US'

      recognition.onstart = () => {
        setIsListening(true)
        announceToScreenReader('Voice assistant listening')
      }

      recognition.onend = () => {
        setIsListening(false)
        announceToScreenReader('Voice assistant stopped listening')
      }

      recognition.onresult = (event) => {
        // Don't process if speech synthesis is active (avoid feedback loop)
        if (window.speechSynthesis && window.speechSynthesis.speaking) {
          console.log('Ignoring input - speech synthesis is active')
          return
        }
        
        let finalTranscript = ''
        
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript
          }
        }
        
        if (finalTranscript) {
          const lowerTranscript = finalTranscript.toLowerCase().trim()
          
          // Commands that should work even when video is playing
          const videoControlCommands = [
            'stop', 'pause', 'play', 'resume',
            'next section', 'previous section', 'next video', 'previous video',
            'mute', 'unmute', 'volume up', 'volume down',
            'rewind', 'forward', 'skip', 'replay',
            'go home', 'home page', 'go back',
            'help', 'stop listening'
          ]
          
          // Check if this is a control command
          const isControlCommand = videoControlCommands.some(cmd => lowerTranscript.includes(cmd))
          
          // Check if video/audio is playing
          const videos = document.querySelectorAll('video')
          const audios = document.querySelectorAll('audio')
          const isVideoPlaying = Array.from(videos).some(v => !v.paused && !v.muted && v.volume > 0)
          const isAudioPlaying = Array.from(audios).some(a => !a.paused && !a.muted && a.volume > 0)
          
          // If video is playing and it's NOT a control command, ignore it
          if ((isVideoPlaying || isAudioPlaying) && !isControlCommand) {
            console.log('Ignoring input - video/audio playing and not a control command:', lowerTranscript.substring(0, 30))
            return
          }
          
          // Filter out common assistant responses to avoid feedback loop
          const assistantPhrases = [
            'i didn\'t understand',
            'i can help you',
            'navigating to',
            'selecting',
            'opening',
            'your learning environment',
            'voice assistant',
            'say help',
            'available commands',
            'what can i do',
            'speech',
            'listening',
            'clicking button',
            'clicked element',
            'i couldn\'t find',
            'try saying',
            'moving to',
            'filled',
            'entered name',
            'now opening',
            'starting'
          ]
          
          // Check if the transcript contains assistant phrases (likely feedback)
          const isFeedback = assistantPhrases.some(phrase => lowerTranscript.includes(phrase))
          
          if (isFeedback) {
            console.log('Ignoring feedback - detected assistant phrase in:', lowerTranscript.substring(0, 50))
            return
          }
          
          setTranscript(finalTranscript)
          processVoiceCommand(lowerTranscript)
        }
      }

      recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error)
        setIsListening(false)
        enhancedSpeakText('Sorry, I had trouble understanding. Please try again.')
      }
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
    }
  }, [preferences.speechLanguage])

  // Listen for auto-start event from wake word listener
  useEffect(() => {
    const handleAutoStart = () => {
      console.log('Auto-start event received')
      if (recognitionRef.current && !isListening) {
        setTimeout(() => {
          try {
            recognitionRef.current.start()
            console.log('Voice assistant auto-started listening')
          } catch (e) {
            console.log('Could not auto-start listening:', e.message)
          }
        }, 300) // Short delay for component to mount
      }
    }
    
    window.addEventListener('voiceAssistantAutoStart', handleAutoStart)
    return () => window.removeEventListener('voiceAssistantAutoStart', handleAutoStart)
  }, [isListening])

  const processVoiceCommand = (command) => {
    console.log('Processing command:', command)
    
    // First, try intelligent page automation
    if (tryIntelligentAutomation(command)) {
      return
    }
    
    // Fallback to specific hardcoded commands
    // Learning Module Commands - Direct navigation to accessibility categories
    if ((command.includes('start') || command.includes('open')) && 
        (command.includes('visual') || command.includes('visual support'))) {
      navigate('/learn/visual-support')
      enhancedSpeakText('Opening Visual Support module. Videos with audio descriptions for visually impaired users.')
      return
    }
    
    if ((command.includes('start') || command.includes('open')) && 
        (command.includes('hearing') || command.includes('hearing support'))) {
      navigate('/learn/hearing-support')
      enhancedSpeakText('Opening Hearing Support module. Videos with subtitles for hearing impaired users.')
      return
    }
    
    if ((command.includes('start') || command.includes('open')) && 
        (command.includes('ai tutor') || command.includes('tutor support'))) {
      navigate('/learn/ai-tutor-support')
      enhancedSpeakText('Opening AI Tutor Support module. AI-assisted learning with structured content.')
      return
    }
    
    if ((command.includes('start') || command.includes('open')) && 
        (command.includes('standard') || command.includes('standard learning'))) {
      navigate('/learn/standard-learning')
      enhancedSpeakText('Opening Standard Learning module. Standard educational videos for all users.')
      return
    }
    
    // Alternative phrasings for learning modules - navigate to user's current category
    if (command.includes('science video') || command.includes('science lesson')) {
      navigate('/learn/visual-support?subcategory=basic-science')
      enhancedSpeakText('Starting Science videos')
      return
    }
    
    if (command.includes('math video') || command.includes('math lesson')) {
      navigate('/learn/visual-support?subcategory=math-fundamentals')
      enhancedSpeakText('Starting Math videos')
      return
    }
    
    if (command.includes('language video') || command.includes('language lesson')) {
      navigate('/learn/visual-support?subcategory=language-arts')
      enhancedSpeakText('Starting Language videos')
      return
    }
    
    // Navigation commands
    if (command.includes('go home') || command.includes('home page')) {
      navigate('/')
      enhancedSpeakText('Navigating to home page')
      return
    }
    
    if (command.includes('go to videos') || command.includes('open videos')) {
      navigate('/videos')
      enhancedSpeakText('Navigating to video showcase')
      return
    }
    
    if (command.includes('open demo') || command.includes('accessibility demo')) {
      navigate('/demo')
      enhancedSpeakText('Opening accessibility demo')
      return
    }
    
    if (command.includes('open') && command.includes('video')) {
      const videoNumber = extractNumber(command)
      if (videoNumber) {
        enhancedSpeakText(`Opening video ${videoNumber}`)
        // Navigate to specific video/module
        navigate(`/learn/video-${videoNumber}`)
      } else {
        enhancedSpeakText('Please specify which video number to open')
      }
      return
    }
    
    // Go to specific section by number
    if ((command.includes('go to section') || command.includes('open section') || command.includes('section')) && extractNumber(command)) {
      const sectionNumber = extractNumber(command)
      enhancedSpeakText(`Going to section ${sectionNumber}`)
      const event = new CustomEvent('voiceCommand', { detail: { action: 'goToSection', sectionIndex: sectionNumber - 1 } })
      window.dispatchEvent(event)
      return
    }
    
    // Open video by title/name - search for matching video on current page
    if (command.includes('open') || command.includes('play') || command.includes('start') || command.includes('go to')) {
      // Try to find a video/section by name on the current page
      const searchTerm = command
        .replace(/open|play|start|go to|the|video|section/gi, '')
        .trim()
      
      if (searchTerm.length > 2) {
        // Dispatch event to find and navigate to video by name
        enhancedSpeakText(`Looking for ${searchTerm}`)
        const event = new CustomEvent('voiceCommand', { detail: { action: 'goToVideoByName', searchTerm: searchTerm } })
        window.dispatchEvent(event)
        return
      }
    }
    
    // Content control commands
    if (command.includes('repeat') || command.includes('say again')) {
      repeatLastContent()
      return
    }
    
    if (command.includes('next topic') || command.includes('next lesson') || command.includes('next video') || command.includes('next section')) {
      enhancedSpeakText('Moving to next section')
      // Trigger next topic navigation
      const event = new CustomEvent('voiceCommand', { detail: { action: 'nextTopic' } })
      window.dispatchEvent(event)
      return
    }
    
    if (command.includes('previous topic') || command.includes('previous lesson') || command.includes('previous video') || command.includes('previous section')) {
      enhancedSpeakText('Moving to previous section')
      const event = new CustomEvent('voiceCommand', { detail: { action: 'previousTopic' } })
      window.dispatchEvent(event)
      return
    }
    
    // Reading commands
    if (command.includes('read page') || command.includes('read content')) {
      readPageContent()
      return
    }
    
    if (command.includes('read headings') || command.includes('list headings')) {
      readPageHeadings()
      return
    }
    
    // Accessibility control commands
    if (command.includes('turn voice on') || command.includes('enable voice')) {
      enhancedSpeakText('Voice assistant is already enabled')
      return
    }
    
    // Voice off command - dispatch event to disable voice assistant
    if (command.includes('voice off') || command.includes('turn voice off') || 
        command.includes('disable voice') || command.includes('stop voice')) {
      enhancedSpeakText('Voice assistant deactivated. Say "voice on" to reactivate.')
      // Dispatch custom event to App.jsx to disable voice
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('voiceAssistantToggle', { detail: { enabled: false } }))
      }, 2000) // Wait for speech to finish
      return
    }
    
    // Speed control
    if (command.includes('speak faster') || command.includes('speed up')) {
      adjustSpeechRate(0.2)
      return
    }
    
    if (command.includes('speak slower') || command.includes('slow down')) {
      adjustSpeechRate(-0.2)
      return
    }
    
    // Video playback speed control
    if (command.includes('video') && (command.includes('2x') || command.includes('double speed') || command.includes('two times'))) {
      setVideoPlaybackRate(2)
      enhancedSpeakText('Video playback speed set to 2x')
      return
    }
    
    if (command.includes('video') && (command.includes('1.5x') || command.includes('one and a half'))) {
      setVideoPlaybackRate(1.5)
      enhancedSpeakText('Video playback speed set to 1.5x')
      return
    }
    
    if (command.includes('video') && (command.includes('normal speed') || command.includes('1x') || command.includes('regular speed'))) {
      setVideoPlaybackRate(1)
      enhancedSpeakText('Video playback speed set to normal')
      return
    }
    
    if (command.includes('video') && (command.includes('half speed') || command.includes('0.5x') || command.includes('slow'))) {
      setVideoPlaybackRate(0.5)
      enhancedSpeakText('Video playback speed set to half speed')
      return
    }
    
    // Help command
    if (command.includes('help') || command.includes('what can you do')) {
      provideHelp()
      return
    }
    
    // Generic automation commands
    if (command.includes('what can i do') || command.includes('what\'s available')) {
      describePageOptions()
      return
    }
    
    if (command.includes('click') || command.includes('press')) {
      handleGenericClick(command)
      return
    }
    
    if (command.includes('fill') || command.includes('type') || command.includes('enter')) {
      handleGenericInput(command)
      return
    }
    
    // Generic automation commands
    if (command.includes('what can i do') || command.includes('what\'s available')) {
      describePageOptions()
      return
    }
    
    if (command.includes('read page') || command.includes('read content')) {
      readPageContent()
      return
    }
    
    if (command.includes('help') || command.includes('what can you do')) {
      provideHelp()
      return
    }
    
    // Default response for unrecognized commands
    enhancedSpeakText('I didn\'t understand that command. Say "help" to hear available commands, or say "what can I do" to see what\'s available on this page.')
  }

  const extractNumber = (text) => {
    const numbers = text.match(/\d+/)
    return numbers ? parseInt(numbers[0]) : null
  }

  // Enhanced intelligent automation function
  const tryIntelligentAutomation = (command) => {
    console.log('=== ENHANCED INTELLIGENT AUTOMATION ===')
    console.log('Command:', command)
    
    // Scan the current page for ALL interactive elements
    const pageElements = scanPageElements()
    console.log('Page elements found:', pageElements)
    
    // Try complex task automation first
    if (tryComplexTaskAutomation(command, pageElements)) {
      return true
    }
    
    // Try multi-step workflows
    if (tryWorkflowAutomation(command, pageElements)) {
      return true
    }
    
    // Try to match command with available elements
    const matchedAction = findBestMatch(command, pageElements)
    
    if (matchedAction) {
      console.log('Matched action:', matchedAction)
      executeAction(matchedAction)
      return true
    }
    
    return false
  }

  // Handle complex multi-step tasks
  const tryComplexTaskAutomation = (command, elements) => {
    const commandLower = command.toLowerCase()
    
    // Quiz interaction handling
    if (commandLower.includes('click') && (commandLower.includes('observation') || 
        commandLower.includes('hypothesis') || commandLower.includes('testing') || 
        commandLower.includes('analysis'))) {
      return executeQuizAnswerWorkflow(command, elements)
    }
    
    // Answer quiz questions
    if (commandLower.includes('answer') || commandLower.includes('select') || 
        commandLower.includes('choose')) {
      return executeQuizAnswerWorkflow(command, elements)
    }
    
    // Complete user setup workflow
    if (commandLower.includes('setup') || commandLower.includes('get started') || 
        commandLower.includes('begin learning') || commandLower.includes('complete setup')) {
      return executeCompleteSetup(command, elements)
    }
    
    // Learning preference selection
    if (commandLower.includes('visual support') || commandLower.includes('hearing support') || 
        commandLower.includes('standard learning')) {
      return executePreferenceSelection(command, elements)
    }
    
    // Complete form filling
    if (commandLower.includes('fill form') || commandLower.includes('complete form') ||
        commandLower.includes('fill everything')) {
      return executeFormCompletion(command, elements)
    }
    
    // Navigation and exploration
    if (commandLower.includes('explore') || commandLower.includes('show me around') ||
        commandLower.includes('tour')) {
      return executeGuidedTour(elements)
    }
    
    return false
  }

  // Execute quiz answer workflow
  const executeQuizAnswerWorkflow = (command, elements) => {
    console.log('=== QUIZ ANSWER WORKFLOW ===')
    const commandLower = command.toLowerCase()
    
    // Find quiz option to select
    let optionToSelect = null
    if (commandLower.includes('observation') || commandLower.includes('observe')) {
      optionToSelect = 'observation'
    } else if (commandLower.includes('hypothesis')) {
      optionToSelect = 'hypothesis'
    } else if (commandLower.includes('testing') || commandLower.includes('test')) {
      optionToSelect = 'testing'
    } else if (commandLower.includes('analysis') || commandLower.includes('analyze')) {
      optionToSelect = 'analysis'
    }
    
    if (optionToSelect) {
      // Step 1: Find and click the quiz option
      const quizOption = elements.inputs.find(input => 
        input.element.type === 'radio' && 
        input.text.toLowerCase().includes(optionToSelect)
      ) || elements.buttons.find(btn => 
        btn.text.toLowerCase().includes(optionToSelect)
      )
      
      if (quizOption) {
        enhancedSpeakText(`Selecting ${optionToSelect} and submitting answer`)
        
        // Click the option
        setTimeout(() => {
          quizOption.action()
          console.log('Selected quiz option:', optionToSelect)
          
          // Step 2: Find and click Submit Answer button
          setTimeout(() => {
            const submitButton = elements.buttons.find(btn => 
              btn.text.includes('submit') || btn.text.includes('answer')
            )
            
            if (submitButton) {
              submitButton.action()
              console.log('Clicked submit button')
              enhancedSpeakText('Answer submitted')
            } else {
              console.log('Submit button not found')
              enhancedSpeakText('Selected answer, but could not find submit button')
            }
          }, 1000)
        }, 500)
        
        return true
      }
    }
    
    return false
  }

  // Handle workflow automation
  const tryWorkflowAutomation = (command, elements) => {
    const commandLower = command.toLowerCase()
    
    // "Start learning science" - complete workflow
    if ((commandLower.includes('start learning') || commandLower.includes('begin')) && 
        commandLower.includes('science')) {
      return executeFullLearningWorkflow('science', elements)
    }
    
    if ((commandLower.includes('start learning') || commandLower.includes('begin')) && 
        commandLower.includes('math')) {
      return executeFullLearningWorkflow('math', elements)
    }
    
    if ((commandLower.includes('start learning') || commandLower.includes('begin')) && 
        commandLower.includes('language')) {
      return executeFullLearningWorkflow('language', elements)
    }
    
    return false
  }

  // Execute complete user setup
  const executeCompleteSetup = (command, elements) => {
    enhancedSpeakText('I\'ll help you complete the setup process. Let me fill in some information and select preferences for you.')
    
    // Step 1: Fill name if there's an input
    const nameInput = elements.inputs.find(input => 
      input.text.includes('name') || input.element.placeholder?.toLowerCase().includes('name')
    )
    
    if (nameInput) {
      const extractedName = extractNameFromCommand(command) || 'Student'
      setTimeout(() => {
        nameInput.action(extractedName)
        enhancedSpeakText(`Entered name: ${extractedName}`)
        
        // Step 2: Select a learning preference after name is filled
        setTimeout(() => {
          selectDefaultPreference(elements)
        }, 1000)
      }, 500)
      
      return true
    }
    
    return false
  }

  // Execute preference selection
  const executePreferenceSelection = (command, elements) => {
    const commandLower = command.toLowerCase()
    let preferenceType = ''
    
    if (commandLower.includes('visual')) preferenceType = 'visual'
    else if (commandLower.includes('hearing')) preferenceType = 'hearing'
    else if (commandLower.includes('ai') || commandLower.includes('tutor')) preferenceType = 'ai'
    else if (commandLower.includes('standard') || commandLower.includes('general')) preferenceType = 'standard'
    
    if (preferenceType) {
      const preferenceButton = findPreferenceButton(preferenceType, elements)
      if (preferenceButton) {
        enhancedSpeakText(`Selecting ${preferenceType} support preferences`)
        setTimeout(() => preferenceButton.action(), 500)
        return true
      }
    }
    
    return false
  }

  // Execute complete form filling
  const executeFormCompletion = (command, elements) => {
    enhancedSpeakText('I\'ll fill out all the form fields for you')
    
    let delay = 500
    elements.inputs.forEach((input, index) => {
      setTimeout(() => {
        let valueToFill = ''
        
        if (input.text.includes('name')) {
          valueToFill = extractNameFromCommand(command) || 'Student User'
        } else if (input.text.includes('email')) {
          valueToFill = 'student@example.com'
        } else if (input.text.includes('age')) {
          valueToFill = '25'
        } else {
          valueToFill = `Sample ${input.text}`
        }
        
        input.action(valueToFill)
        enhancedSpeakText(`Filled ${input.text} with ${valueToFill}`)
      }, delay)
      
      delay += 1000
    })
    
    return elements.inputs.length > 0
  }

  // Execute full learning workflow
  const executeFullLearningWorkflow = (subject, elements) => {
    enhancedSpeakText(`Starting complete ${subject} learning workflow. I'll set everything up for you.`)
    
    // Step 1: Ensure name is filled
    const nameInput = elements.inputs.find(input => input.text.includes('name'))
    if (nameInput && !nameInput.element.value) {
      setTimeout(() => {
        nameInput.action('Learning Student')
        enhancedSpeakText('Filled in your name')
        
        // Step 2: Select appropriate learning preference
        setTimeout(() => {
          selectDefaultPreference(elements)
          
          // Step 3: Navigate to the subject
          setTimeout(() => {
            navigateToSubject(subject)
          }, 2000)
        }, 1000)
      }, 500)
    } else {
      // Name already filled, go directly to subject
      setTimeout(() => navigateToSubject(subject), 500)
    }
    
    return true
  }

  // Execute guided tour
  const executeGuidedTour = (elements) => {
    enhancedSpeakText('Welcome! Let me give you a tour of this page and show you everything you can do.')
    
    let tourText = 'This page has '
    
    if (elements.headings.length > 0) {
      tourText += `${elements.headings.length} main sections: ${elements.headings.slice(0, 3).map(h => h.text).join(', ')}. `
    }
    
    if (elements.buttons.length > 0) {
      tourText += `You can click ${elements.buttons.length} buttons including: ${elements.buttons.slice(0, 3).map(b => b.text).join(', ')}. `
    }
    
    if (elements.inputs.length > 0) {
      tourText += `There are ${elements.inputs.length} input fields for: ${elements.inputs.map(i => i.text).join(', ')}. `
    }
    
    if (elements.cards.length > 0) {
      tourText += `You can explore ${elements.cards.length} learning modules: ${elements.cards.map(c => c.text).join(', ')}. `
    }
    
    tourText += 'Just tell me what you want to do and I\'ll help you do it!'
    
    setTimeout(() => enhancedSpeakText(tourText), 1000)
    return true
  }

  // Helper functions
  const extractNameFromCommand = (command) => {
    const patterns = [
      /(?:name|call me|i am|i'm)\s+([a-zA-Z\s]+)/i,
      /my name is\s+([a-zA-Z\s]+)/i
    ]
    
    for (const pattern of patterns) {
      const match = command.match(pattern)
      if (match) {
        return match[1].trim()
      }
    }
    
    return null
  }

  const selectDefaultPreference = (elements) => {
    // Try to find and click the first preference button
    const preferenceButtons = elements.buttons.filter(btn => 
      btn.text.includes('support') || btn.text.includes('learning') || 
      btn.text.includes('visual') || btn.text.includes('hearing') || 
      btn.text.includes('tutor') || btn.text.includes('standard')
    )
    
    if (preferenceButtons.length > 0) {
      enhancedSpeakText(`Selecting ${preferenceButtons[0].text} as your learning preference`)
      setTimeout(() => preferenceButtons[0].action(), 500)
    }
  }

  const findPreferenceButton = (type, elements) => {
    const typeMap = {
      'visual': ['visual', 'sight', 'eye'],
      'hearing': ['hearing', 'audio', 'ear'],
      'ai': ['ai', 'tutor', 'robot'],
      'standard': ['standard', 'general', 'normal']
    }
    
    const keywords = typeMap[type] || [type]
    
    return elements.buttons.find(btn => 
      keywords.some(keyword => btn.text.includes(keyword))
    )
  }

  const navigateToSubject = (subject) => {
    // Map subjects to subcategory filters within the visual-support category
    const subjectMap = {
      'science': '/learn/visual-support?subcategory=basic-science',
      'math': '/learn/visual-support?subcategory=math-fundamentals', 
      'language': '/learn/visual-support?subcategory=language-arts',
      'visual': '/learn/visual-support',
      'hearing': '/learn/hearing-support',
      'ai': '/learn/ai-tutor-support',
      'standard': '/learn/standard-learning'
    }
    
    const path = subjectMap[subject]
    if (path) {
      enhancedSpeakText(`Now opening ${subject} learning module`)
      navigate(path)
    }
  }

  // Enhanced page scanning for ALL interactive elements
  const scanPageElements = () => {
    const elements = {
      buttons: [],
      links: [],
      inputs: [],
      headings: [],
      cards: [],
      forms: [],
      selects: [],
      checkboxes: [],
      radios: [],
      clickableElements: []
    }
    
    // Find all buttons (including styled divs that act as buttons)
    document.querySelectorAll('button, [role="button"], .btn, [onclick]').forEach((btn, index) => {
      const text = btn.textContent.trim().toLowerCase()
      if (text && btn.offsetParent !== null) {
        elements.buttons.push({
          element: btn,
          text: text,
          type: 'button',
          index: index,
          className: btn.className,
          action: () => {
            btn.focus()
            btn.click()
          }
        })
      }
    })
    
    // Find all links
    document.querySelectorAll('a').forEach((link, index) => {
      const text = link.textContent.trim().toLowerCase()
      if (text && link.offsetParent !== null) {
        elements.links.push({
          element: link,
          text: text,
          type: 'link',
          href: link.href,
          index: index,
          action: () => {
            link.focus()
            link.click()
          }
        })
      }
    })
    
    // Find all input fields with enhanced detection
    document.querySelectorAll('input, textarea').forEach((input, index) => {
      const placeholder = (input.placeholder || '').toLowerCase()
      const label = findLabelForInput(input)
      const ariaLabel = input.getAttribute('aria-label')?.toLowerCase()
      const id = input.id?.toLowerCase()
      
      if (input.offsetParent !== null) {
        elements.inputs.push({
          element: input,
          text: label || ariaLabel || placeholder || id || `input ${index + 1}`,
          type: 'input',
          inputType: input.type,
          index: index,
          placeholder: placeholder,
          action: (value) => {
            if (input.type === 'radio' || input.type === 'checkbox') {
              // For radio/checkbox, we want to check them
              input.focus()
              input.checked = true
              input.dispatchEvent(new Event('change', { bubbles: true }))
              input.dispatchEvent(new Event('input', { bubbles: true }))
              
              // Also click the input to ensure proper React state updates
              input.click()
            } else {
              // For text inputs, set value
              input.focus()
              if (value !== undefined) {
                input.value = value
                input.dispatchEvent(new Event('input', { bubbles: true }))
                input.dispatchEvent(new Event('change', { bubbles: true }))
              }
            }
          }
        })
      }
    })
    
    // Find select dropdowns
    document.querySelectorAll('select').forEach((select, index) => {
      const label = findLabelForInput(select)
      if (select.offsetParent !== null) {
        elements.selects.push({
          element: select,
          text: label || `dropdown ${index + 1}`,
          type: 'select',
          index: index,
          options: Array.from(select.options).map(opt => opt.text),
          action: (value) => {
            select.focus()
            if (value) {
              const option = Array.from(select.options).find(opt => 
                opt.text.toLowerCase().includes(value.toLowerCase())
              )
              if (option) {
                select.value = option.value
                select.dispatchEvent(new Event('change', { bubbles: true }))
              }
            }
          }
        })
      }
    })
    
    // Find checkboxes and radio buttons
    document.querySelectorAll('input[type="checkbox"], input[type="radio"]').forEach((input, index) => {
      const label = findLabelForInput(input)
      if (input.offsetParent !== null) {
        const collection = input.type === 'checkbox' ? elements.checkboxes : elements.radios
        collection.push({
          element: input,
          text: label || `${input.type} ${index + 1}`,
          type: input.type,
          index: index,
          checked: input.checked,
          action: () => {
            input.focus()
            input.click()
          }
        })
      }
    })
    
    // Find forms
    document.querySelectorAll('form').forEach((form, index) => {
      elements.forms.push({
        element: form,
        text: `form ${index + 1}`,
        type: 'form',
        index: index,
        action: () => form.submit()
      })
    })
    
    // Find headings and content sections
    document.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach((heading, index) => {
      const text = heading.textContent.trim().toLowerCase()
      if (text) {
        elements.headings.push({
          element: heading,
          text: text,
          type: 'heading',
          level: parseInt(heading.tagName[1]),
          index: index
        })
      }
    })
    
    // Find card-like elements with enhanced detection
    document.querySelectorAll('article, .card, [class*="card"], .module, [class*="module"]').forEach((card, index) => {
      const text = card.textContent.trim().toLowerCase()
      const title = card.querySelector('h1, h2, h3, h4, h5, h6')?.textContent?.trim()?.toLowerCase()
      if (title && card.offsetParent !== null) {
        const button = card.querySelector('button, a, [role="button"]')
        elements.cards.push({
          element: card,
          text: title,
          fullText: text,
          type: 'card',
          index: index,
          action: button ? () => {
            button.focus()
            button.click()
          } : null
        })
      }
    })
    
    // Find any other clickable elements
    document.querySelectorAll('[onclick], [role="button"]:not(button), .clickable').forEach((elem, index) => {
      const text = elem.textContent.trim().toLowerCase()
      if (text && elem.offsetParent !== null && !elements.buttons.find(b => b.element === elem)) {
        elements.clickableElements.push({
          element: elem,
          text: text,
          type: 'clickable',
          index: index,
          action: () => {
            elem.focus()
            elem.click()
          }
        })
      }
    })
    
    return elements
  }

  // Find label for input field
  const findLabelForInput = (input) => {
    // Try to find associated label
    if (input.id) {
      const label = document.querySelector(`label[for="${input.id}"]`)
      if (label) return label.textContent.trim().toLowerCase()
    }
    
    // Try to find parent label
    const parentLabel = input.closest('label')
    if (parentLabel) {
      // For quiz options, extract just the option text (remove A., B., etc.)
      let labelText = parentLabel.textContent.trim().toLowerCase()
      
      // Remove option letters (A., B., C., D.)
      labelText = labelText.replace(/^[a-d]\.\s*/i, '')
      
      return labelText
    }
    
    // Try to find nearby text
    const prevSibling = input.previousElementSibling
    if (prevSibling && prevSibling.textContent) {
      return prevSibling.textContent.trim().toLowerCase()
    }
    
    // For radio buttons, try to find the span with option text
    const nextSibling = input.nextElementSibling
    if (nextSibling && nextSibling.textContent) {
      let text = nextSibling.textContent.trim().toLowerCase()
      // Remove option letters
      text = text.replace(/^[a-d]\.\s*/i, '')
      return text
    }
    
    return null
  }

  // Enhanced intelligent matching algorithm
  const findBestMatch = (command, elements) => {
    const commandLower = command.toLowerCase()
    console.log('Finding match for:', commandLower)
    
    // Action type detection with more patterns
    const isClickAction = /\b(click|press|start|open|go to|select|choose|pick|activate|launch)\b/.test(commandLower)
    const isTypeAction = /\b(type|enter|fill|write|input|put)\b/.test(commandLower)
    const isCheckAction = /\b(check|uncheck|toggle|mark)\b/.test(commandLower)
    const isSelectAction = /\b(select|choose|pick)\b/.test(commandLower)
    
    let bestMatch = null
    let highestConfidence = 0
    
    // Enhanced button matching with multiple strategies
    for (const btn of elements.buttons) {
      let confidence = 0
      
      // Strategy 1: Exact phrase matching
      if (commandLower.includes(btn.text) || btn.text.includes(commandLower.replace(/\b(click|press|start|open)\s*/g, ''))) {
        confidence = 0.9
      }
      
      // Strategy 2: Word-by-word matching
      if (confidence < 0.5) {
        confidence = Math.max(confidence, calculateAdvancedSimilarity(commandLower, btn.text))
      }
      
      // Strategy 3: Semantic matching
      if (confidence < 0.5) {
        confidence = Math.max(confidence, calculateSemanticMatch(commandLower, btn.text))
      }
      
      if (confidence > highestConfidence && confidence > 0.2) {
        highestConfidence = confidence
        bestMatch = {
          element: btn,
          action: 'click',
          confidence: confidence,
          description: `Clicking button: ${btn.text}`
        }
      }
    }
    
    // Enhanced card/module matching
    for (const card of elements.cards) {
      let confidence = Math.max(
        calculateAdvancedSimilarity(commandLower, card.text),
        calculateSemanticMatch(commandLower, card.text),
        calculateWordMatch(commandLower, card.text)
      )
      
      // Boost confidence for learning-related commands
      if (commandLower.includes('learn') || commandLower.includes('start') || commandLower.includes('open')) {
        confidence += 0.2
      }
      
      if (confidence > highestConfidence && confidence > 0.2 && card.action) {
        highestConfidence = confidence
        bestMatch = {
          element: card,
          action: 'click',
          confidence: confidence,
          description: `Opening: ${card.text}`
        }
      }
    }
    
    // Enhanced input field matching (including radio buttons for quiz)
    for (const input of elements.inputs) {
      let confidence = calculateAdvancedSimilarity(commandLower, input.text)
      
      // Special handling for quiz radio buttons
      if (input.inputType === 'radio') {
        // Check for quiz answer patterns
        if (commandLower.includes('observation') && input.text.includes('observation')) confidence = 0.9
        if (commandLower.includes('hypothesis') && input.text.includes('hypothesis')) confidence = 0.9
        if (commandLower.includes('testing') && input.text.includes('testing')) confidence = 0.9
        if (commandLower.includes('analysis') && input.text.includes('analysis')) confidence = 0.9
        
        // Generic quiz selection
        if (commandLower.includes('select') || commandLower.includes('choose') || commandLower.includes('click')) {
          confidence += 0.2
        }
      }
      
      // Check if command mentions this input type
      if (input.text.includes('name') && commandLower.includes('name')) confidence += 0.3
      if (input.text.includes('email') && commandLower.includes('email')) confidence += 0.3
      if (input.inputType === 'password' && commandLower.includes('password')) confidence += 0.3
      
      if (confidence > 0.2) {
        if (input.inputType === 'radio') {
          // For radio buttons, we want to click them properly
          if (confidence > highestConfidence) {
            highestConfidence = confidence
            bestMatch = {
              element: input,
              action: 'radio',
              confidence: confidence,
              description: `Selecting quiz option: ${input.text}`,
              isQuizOption: true
            }
          }
        } else {
          // For text inputs, we want to type
          const textToType = extractTextToType(commandLower, input.text)
          if (textToType || isTypeAction) {
            if (confidence > highestConfidence) {
              highestConfidence = confidence
              bestMatch = {
                element: input,
                action: 'type',
                value: textToType,
                confidence: confidence,
                description: textToType ? `Typing "${textToType}" in ${input.text}` : `Focusing on ${input.text} field`
              }
            }
          }
        }
      }
    }
    
    // Enhanced link matching
    for (const link of elements.links) {
      let confidence = calculateAdvancedSimilarity(commandLower, link.text)
      
      if (confidence > highestConfidence && confidence > 0.2) {
        highestConfidence = confidence
        bestMatch = {
          element: link,
          action: 'click',
          confidence: confidence,
          description: `Navigating to: ${link.text}`
        }
      }
    }
    
    // Select dropdown matching
    if (isSelectAction) {
      for (const select of elements.selects) {
        let confidence = calculateAdvancedSimilarity(commandLower, select.text)
        
        if (confidence > 0.2) {
          const optionToSelect = extractOptionToSelect(commandLower, select.options)
          if (confidence > highestConfidence) {
            highestConfidence = confidence
            bestMatch = {
              element: select,
              action: 'select',
              value: optionToSelect,
              confidence: confidence,
              description: optionToSelect ? `Selecting "${optionToSelect}" from ${select.text}` : `Opening ${select.text} dropdown`
            }
          }
        }
      }
    }
    
    // Checkbox/Radio matching
    if (isCheckAction) {
      const checkElements = [...elements.checkboxes, ...elements.radios]
      for (const check of checkElements) {
        let confidence = calculateAdvancedSimilarity(commandLower, check.text)
        
        if (confidence > highestConfidence && confidence > 0.2) {
          highestConfidence = confidence
          bestMatch = {
            element: check,
            action: 'toggle',
            confidence: confidence,
            description: `${check.checked ? 'Unchecking' : 'Checking'} ${check.text}`
          }
        }
      }
    }
    
    // Clickable elements as fallback
    for (const elem of elements.clickableElements) {
      let confidence = calculateAdvancedSimilarity(commandLower, elem.text)
      
      if (confidence > highestConfidence && confidence > 0.2) {
        highestConfidence = confidence
        bestMatch = {
          element: elem,
          action: 'click',
          confidence: confidence,
          description: `Clicking: ${elem.text}`
        }
      }
    }
    
    console.log('Best match found:', bestMatch)
    return bestMatch
  }

  // Advanced similarity calculation
  const calculateAdvancedSimilarity = (command, elementText) => {
    const commandWords = command.toLowerCase().split(/\s+/).filter(w => w.length > 2)
    const elementWords = elementText.toLowerCase().split(/\s+/).filter(w => w.length > 2)
    
    let totalScore = 0
    let maxPossibleScore = Math.max(commandWords.length, elementWords.length)
    
    // Exact word matches
    for (const cmdWord of commandWords) {
      for (const elemWord of elementWords) {
        if (cmdWord === elemWord) {
          totalScore += 1.0
        } else if (cmdWord.includes(elemWord) || elemWord.includes(cmdWord)) {
          totalScore += 0.7
        } else if (calculateLevenshteinDistance(cmdWord, elemWord) <= 2) {
          totalScore += 0.5
        }
      }
    }
    
    return Math.min(totalScore / maxPossibleScore, 1.0)
  }

  // Semantic matching for common patterns
  const calculateSemanticMatch = (command, elementText) => {
    const semanticMaps = {
      'start': ['begin', 'launch', 'open', 'start learning'],
      'science': ['science basics', 'physics', 'chemistry', 'biology'],
      'math': ['mathematics', 'math fundamentals', 'arithmetic', 'algebra'],
      'language': ['language arts', 'english', 'reading', 'writing'],
      'visual': ['sight', 'eyes', 'see', 'vision'],
      'hearing': ['audio', 'sound', 'listen', 'deaf'],
      'ai': ['artificial intelligence', 'robot', 'tutor', 'assistant']
    }
    
    let score = 0
    for (const [key, synonyms] of Object.entries(semanticMaps)) {
      if (command.includes(key)) {
        for (const synonym of synonyms) {
          if (elementText.includes(synonym)) {
            score = Math.max(score, 0.8)
          }
        }
      }
    }
    
    return score
  }

  // Levenshtein distance for fuzzy matching
  const calculateLevenshteinDistance = (str1, str2) => {
    const matrix = []
    
    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i]
    }
    
    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j
    }
    
    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1]
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          )
        }
      }
    }
    
    return matrix[str2.length][str1.length]
  }

  // Extract option to select from dropdown
  const extractOptionToSelect = (command, options) => {
    for (const option of options) {
      if (command.includes(option.toLowerCase())) {
        return option
      }
    }
    return null
  }

  // Calculate similarity between command and element text
  const calculateSimilarity = (command, elementText) => {
    const commandWords = command.split(' ').filter(w => w.length > 2)
    const elementWords = elementText.split(' ').filter(w => w.length > 2)
    
    let matches = 0
    for (const cmdWord of commandWords) {
      for (const elemWord of elementWords) {
        if (cmdWord.includes(elemWord) || elemWord.includes(cmdWord)) {
          matches++
          break
        }
      }
    }
    
    return matches / Math.max(commandWords.length, elementWords.length)
  }

  // Calculate word-based matching
  const calculateWordMatch = (command, elementText) => {
    const commandWords = command.split(' ')
    const elementWords = elementText.split(' ')
    
    for (const cmdWord of commandWords) {
      for (const elemWord of elementWords) {
        if (cmdWord.length > 3 && elemWord.length > 3) {
          if (cmdWord.includes(elemWord) || elemWord.includes(cmdWord)) {
            return 0.8 // High confidence for word matches
          }
        }
      }
    }
    return 0
  }

  // Enhanced text extraction with context awareness
  const extractTextToType = (command, fieldContext = '') => {
    // Enhanced patterns for text extraction
    const patterns = [
      /(?:type|enter|fill|write|put|input)\s+["\']?([^"\']+)["\']?/i,
      /(?:my name is|name is|call me|i am|i'm)\s+([a-zA-Z\s]+)/i,
      /(?:email|e-mail)\s+(?:is\s+)?([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i,
      /(?:password|pass)\s+(?:is\s+)?([^\s]+)/i,
      /(?:age|years old)\s+(?:is\s+)?(\d+)/i,
      /(?:phone|number)\s+(?:is\s+)?([0-9\-\+\(\)\s]+)/i
    ]
    
    // Try specific patterns first
    for (const pattern of patterns) {
      const match = command.match(pattern)
      if (match) {
        return match[1].trim()
      }
    }
    
    // Context-aware extraction
    if (fieldContext.includes('name')) {
      const nameMatch = command.match(/\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\b/)
      if (nameMatch) return nameMatch[1]
    }
    
    if (fieldContext.includes('email')) {
      const emailMatch = command.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/)
      if (emailMatch) return emailMatch[1]
    }
    
    // Fallback: extract quoted text or last meaningful word
    const quotedMatch = command.match(/["\']([^"\']+)["\']/)
    if (quotedMatch) return quotedMatch[1]
    
    // Extract meaningful words (not action words)
    const actionWords = ['type', 'enter', 'fill', 'write', 'put', 'input', 'in', 'into', 'the', 'with']
    const words = command.split(/\s+/).filter(word => 
      word.length > 2 && !actionWords.includes(word.toLowerCase())
    )
    
    return words.length > 0 ? words.join(' ') : ''
  }

  // Enhanced action execution with comprehensive support
  const executeAction = (matchedAction) => {
    try {
      console.log('Executing action:', matchedAction.description)
      enhancedSpeakText(matchedAction.description)
      
      setTimeout(() => {
        switch (matchedAction.action) {
          case 'click':
            // Scroll element into view first
            matchedAction.element.element.scrollIntoView({ 
              behavior: 'smooth', 
              block: 'center' 
            })
            setTimeout(() => {
              matchedAction.element.action()
              console.log('Clicked element:', matchedAction.element.text)
              
              // If this is a quiz option, automatically submit after selection
              if (matchedAction.isQuizOption) {
                setTimeout(() => {
                  const elements = scanPageElements()
                  const submitButton = elements.buttons.find(btn => 
                    btn.text.toLowerCase().includes('submit') || 
                    btn.text.toLowerCase().includes('answer')
                  )
                  
                  if (submitButton) {
                    console.log('Auto-submitting quiz answer')
                    enhancedSpeakText('Submitting your answer')
                    setTimeout(() => {
                      submitButton.action()
                    }, 500)
                  }
                }, 1000)
              }
            }, 300)
            break
            
          case 'radio':
            // Special handling for radio buttons
            matchedAction.element.element.scrollIntoView({ 
              behavior: 'smooth', 
              block: 'center' 
            })
            setTimeout(() => {
              // For radio buttons, we need to properly trigger the change event
              const radioElement = matchedAction.element.element
              
              // Method 1: Set checked property and trigger events
              radioElement.checked = true
              radioElement.dispatchEvent(new Event('change', { bubbles: true }))
              radioElement.dispatchEvent(new Event('input', { bubbles: true }))
              
              // Method 2: Also try clicking the radio button directly
              radioElement.click()
              
              // Method 3: If there's a parent label, click that too
              const parentLabel = radioElement.closest('label')
              if (parentLabel) {
                parentLabel.click()
              }
              
              console.log('Selected radio button:', matchedAction.element.text)
              
              // Auto-submit quiz answer
              if (matchedAction.isQuizOption) {
                setTimeout(() => {
                  const elements = scanPageElements()
                  const submitButton = elements.buttons.find(btn => 
                    btn.text.toLowerCase().includes('submit') || 
                    btn.text.toLowerCase().includes('answer')
                  )
                  
                  if (submitButton) {
                    console.log('Auto-submitting quiz answer')
                    enhancedSpeakText('Submitting your answer')
                    setTimeout(() => {
                      submitButton.action()
                    }, 500)
                  }
                }, 1000)
              }
            }, 300)
            break
            
          case 'type':
            // Focus and type with proper events
            matchedAction.element.element.scrollIntoView({ 
              behavior: 'smooth', 
              block: 'center' 
            })
            setTimeout(() => {
              matchedAction.element.action(matchedAction.value)
              console.log('Typed:', matchedAction.value, 'in:', matchedAction.element.text)
              
              // Announce completion
              setTimeout(() => {
                enhancedSpeakText(`Successfully entered ${matchedAction.value}`)
              }, 500)
            }, 300)
            break
            
          case 'select':
            // Handle dropdown selection
            matchedAction.element.element.scrollIntoView({ 
              behavior: 'smooth', 
              block: 'center' 
            })
            setTimeout(() => {
              if (matchedAction.value) {
                matchedAction.element.action(matchedAction.value)
                console.log('Selected:', matchedAction.value, 'from:', matchedAction.element.text)
              } else {
                matchedAction.element.element.focus()
                matchedAction.element.element.click()
              }
            }, 300)
            break
            
          case 'toggle':
            // Handle checkbox/radio toggle
            matchedAction.element.element.scrollIntoView({ 
              behavior: 'smooth', 
              block: 'center' 
            })
            setTimeout(() => {
              matchedAction.element.action()
              console.log('Toggled:', matchedAction.element.text)
            }, 300)
            break
            
          default:
            // Fallback to element's action
            if (matchedAction.element.action) {
              matchedAction.element.action(matchedAction.value)
            }
        }
      }, 500) // Delay to let speech start
      
    } catch (error) {
      console.error('Error executing action:', error)
      enhancedSpeakText('Sorry, I had trouble performing that action. Please try again or try a different approach.')
    }
  }

  const repeatLastContent = () => {
    // Get the last spoken content or current page content
    const mainContent = document.querySelector('main')
    if (mainContent) {
      const textContent = mainContent.textContent.trim()
      if (textContent) {
        enhancedSpeakText('Repeating content: ' + textContent.substring(0, 200))
      }
    }
  }

  const readPageContent = () => {
    console.log('=== READ PAGE CONTENT CALLED ===')
    
    // Check if speech synthesis is available
    if (!window.speechSynthesis) {
      alert('Speech synthesis is not supported in this browser. Please try Chrome, Firefox, or Safari.')
      return
    }
    
    // Stop any current speech
    window.speechSynthesis.cancel()
    
    let contentToRead = ''
    
    // Add page title if available
    const pageTitle = document.querySelector('h1')
    if (pageTitle) {
      const titleText = pageTitle.textContent.trim()
      console.log('Page title:', titleText)
      contentToRead += `Page title: ${titleText}. `
    }
    
    // Check if we're on the homepage with video categories
    // Look for subcategory sections (h3 with folder icon pattern)
    const subcategorySections = document.querySelectorAll('h3')
    const videoCards = document.querySelectorAll('article')
    
    if (subcategorySections.length > 0 || videoCards.length > 0) {
      // We're on a page with videos - read subcategories and their videos
      console.log('Found video page with', subcategorySections.length, 'subcategories and', videoCards.length, 'video cards')
      
      // Group videos by their parent subcategory section
      const subcategoryData = []
      
      subcategorySections.forEach(section => {
        const sectionText = section.textContent.trim()
        // Check if this looks like a subcategory header (has folder icon or "videos" text)
        if (sectionText.includes('📂') || sectionText.includes('video')) {
          // Extract subcategory name (remove emoji and video count)
          const subcategoryName = sectionText.replace(/📂|📹|\d+\s*videos?/gi, '').trim()
          
          // Find videos under this subcategory (look for next sibling container with articles)
          const parentContainer = section.closest('div')
          const siblingGrid = parentContainer?.nextElementSibling || section.nextElementSibling
          const videosInSection = siblingGrid?.querySelectorAll('article h4') || []
          
          const videoTitles = Array.from(videosInSection).map(h4 => h4.textContent.trim())
          
          if (subcategoryName) {
            subcategoryData.push({
              name: subcategoryName,
              videos: videoTitles
            })
          }
        }
      })
      
      // If we found subcategories with videos, read them
      if (subcategoryData.length > 0) {
        contentToRead += `This page has ${subcategoryData.length} subcategories. `
        
        subcategoryData.forEach((subcat, index) => {
          contentToRead += `Subcategory ${index + 1}: ${subcat.name}. `
          if (subcat.videos.length > 0) {
            contentToRead += `Contains ${subcat.videos.length} videos: `
            subcat.videos.forEach((title, vIndex) => {
              contentToRead += `${vIndex + 1}. ${title}. `
            })
          }
        })
      } else {
        // No subcategory structure found, just read video cards directly
        const allVideoTitles = Array.from(document.querySelectorAll('article h4')).map(h4 => h4.textContent.trim())
        
        if (allVideoTitles.length > 0) {
          contentToRead += `This page has ${allVideoTitles.length} videos available: `
          allVideoTitles.forEach((title, index) => {
            contentToRead += `${index + 1}. ${title}. `
          })
        }
      }
      
      // Add instruction for how to open videos
      if (videoCards.length > 0) {
        contentToRead += `To open a video, say "open" followed by the video name. For example, "open intermediate". `
      }
    } else {
      // Fallback to generic page reading
      const mainContent = document.querySelector('main') || document.querySelector('.container') || document.body
      
      // Get headings
      const headings = mainContent.querySelectorAll('h2, h3')
      if (headings.length > 0) {
        contentToRead += 'Main sections: '
        headings.forEach((heading, index) => {
          if (index < 5) {
            contentToRead += `${heading.textContent.trim()}. `
          }
        })
      }
      
      // Get key paragraphs
      const paragraphs = mainContent.querySelectorAll('p')
      if (paragraphs.length > 0) {
        contentToRead += 'Content: '
        paragraphs.forEach((p, index) => {
          if (index < 2 && p.textContent.trim().length > 10) {
            contentToRead += `${p.textContent.trim()}. `
          }
        })
      }
    }
    
    // Limit total content length for very long pages
    if (contentToRead.length > 1500) {
      contentToRead = contentToRead.substring(0, 1500) + '... and more content available. Say "read more" to continue.'
    }
    
    console.log('Final content to read:', contentToRead.substring(0, 200) + '...')
    console.log('Content length:', contentToRead.length)
    
    if (contentToRead.trim()) {
      enhancedSpeakText(contentToRead)
    } else {
      enhancedSpeakText('No readable content found on this page. Try navigating to a different section.')
    }
  }

  const readPageHeadings = () => {
    const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6')
    if (headings.length > 0) {
      let headingText = 'Page headings: '
      headings.forEach((heading, index) => {
        headingText += `${index + 1}. ${heading.textContent.trim()}. `
      })
      enhancedSpeakText(headingText)
    } else {
      enhancedSpeakText('No headings found on this page')
    }
  }

  const adjustSpeechRate = (change) => {
    const newRate = Math.max(0.5, Math.min(2.0, preferences.speechRate + change))
    // Update speech rate in preferences
    const event = new CustomEvent('updateSpeechRate', { detail: { rate: newRate } })
    window.dispatchEvent(event)
    enhancedSpeakText(`Speech rate set to ${newRate.toFixed(1)} times normal speed`, { rate: newRate })
  }

  // Set video playback rate
  const setVideoPlaybackRate = (rate) => {
    // Find all video elements on the page
    const videos = document.querySelectorAll('video')
    
    if (videos.length > 0) {
      videos.forEach(video => {
        video.playbackRate = rate
      })
      console.log(`Video playback rate set to ${rate}x`)
      
      // Also dispatch event for React components to update their state
      const event = new CustomEvent('videoPlaybackRateChange', { detail: { rate: rate } })
      window.dispatchEvent(event)
    } else {
      enhancedSpeakText('No video found on this page')
    }
  }

  // Describe what's available on the current page
  const describePageOptions = () => {
    const elements = scanPageElements()
    let description = 'Here\'s what you can do on this page: '
    
    if (elements.buttons.length > 0) {
      description += `Buttons available: ${elements.buttons.slice(0, 3).map(b => b.text).join(', ')}. `
    }
    
    if (elements.cards.length > 0) {
      description += `Learning modules: ${elements.cards.slice(0, 3).map(c => c.text).join(', ')}. `
    }
    
    if (elements.links.length > 0) {
      description += `Links available: ${elements.links.slice(0, 3).map(l => l.text).join(', ')}. `
    }
    
    if (elements.inputs.length > 0) {
      description += `Input fields: ${elements.inputs.slice(0, 2).map(i => i.text).join(', ')}. `
    }
    
    description += 'Just tell me what you want to do, like "click start learning" or "open science basics".'
    
    enhancedSpeakText(description)
  }

  // Handle generic click commands
  const handleGenericClick = (command) => {
    const elements = scanPageElements()
    const allClickable = [...elements.buttons, ...elements.links, ...elements.cards.filter(c => c.action)]
    
    // Try to find what they want to click
    for (const element of allClickable) {
      if (command.includes(element.text) || element.text.includes(command.replace('click ', '').replace('press ', ''))) {
        enhancedSpeakText(`Clicking ${element.text}`)
        setTimeout(() => element.action(), 500)
        return
      }
    }
    
    enhancedSpeakText('I couldn\'t find what you want to click. Try saying "what can I do" to see available options.')
  }

  // Handle generic input commands
  const handleGenericInput = (command) => {
    const elements = scanPageElements()
    
    if (elements.inputs.length === 0) {
      enhancedSpeakText('There are no input fields on this page.')
      return
    }
    
    // If there's only one input, use it
    if (elements.inputs.length === 1) {
      const textToType = extractTextToType(command)
      if (textToType) {
        enhancedSpeakText(`Typing "${textToType}" in the input field`)
        setTimeout(() => elements.inputs[0].action(textToType), 500)
      } else {
        enhancedSpeakText('What would you like to type?')
      }
      return
    }
    
    // Multiple inputs - try to match
    for (const input of elements.inputs) {
      if (command.includes(input.text)) {
        const textToType = extractTextToType(command)
        if (textToType) {
          enhancedSpeakText(`Typing "${textToType}" in ${input.text}`)
          setTimeout(() => input.action(textToType), 500)
          return
        }
      }
    }
    
    enhancedSpeakText(`Available input fields: ${elements.inputs.map(i => i.text).join(', ')}. Please specify which one.`)
  }

  const provideHelp = () => {
    const helpText = `
      I can help you navigate this website automatically! Here are some ways to use me:
      
      Smart commands: Say "start science" and I'll find and click the Science Basics button for you.
      
      Generic commands: Say "click start learning", "open math", or "fill name with John" and I'll figure out what to do.
      
      Page exploration: Say "what can I do" to hear what's available on the current page.
      
      Navigation: Say "go home", "go to videos", or "open demo" to navigate.
      
      Content: Say "read page" to hear page content.
      
      Controls: Say "speak faster" or "speak slower" to adjust my speed.
      
      I automatically scan each page and can interact with buttons, links, forms, and learning modules. Just tell me what you want to do in natural language!
    `
    enhancedSpeakText(helpText)
  }



  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      recognitionRef.current.start()
    }
  }

  const stopListening = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop()
    }
  }

  if (!isSupported) {
    return (
      <div className="voice-error-panel">
        <span className="error-icon">⚠️</span>
        Voice recognition not supported in this browser
      </div>
    )
  }

  return (
    <div className="voice-controls">
      <div className={`voice-assistant-panel ${isListening ? 'listening' : ''}`}>
        <div className="voice-assistant-header">
          <h3 className="voice-assistant-title">
            <span className="voice-icon">🎙️</span>
            Voice Assistant
          </h3>
          {isSpeaking && (
            <div className="speaking-indicator">
              <span className="speaking-dot"></span>
              Speaking
            </div>
          )}
        </div>
        
        <button
          onClick={isListening ? stopListening : startListening}
          className={`listen-button ${isListening ? 'active' : 'inactive'}`}
          aria-label={isListening ? 'Stop listening' : 'Start listening'}
        >
          <span className="listen-icon">{isListening ? '🔴' : '🎤'}</span>
          {isListening ? 'Stop Listening' : 'Start Listening'}
        </button>
        
        {transcript && (
          <div className="transcript-display">
            <div className="transcript-label">Last Command</div>
            <div className="transcript-text">"{transcript}"</div>
          </div>
        )}
        
        <button
          onClick={() => {
            console.log('Testing speech synthesis...')
            enhancedSpeakText('Hello! This is a test of the voice assistant speech system. Can you hear me?')
          }}
          className="test-speech-button"
        >
          <span>🔊</span>
          Test Speech
        </button>
      </div>
    </div>
  )
}

export default VoiceAssistant