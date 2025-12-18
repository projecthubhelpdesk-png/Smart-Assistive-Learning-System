import React, { useState, useCallback, useEffect } from 'react'
import AITutor from './AITutor'
import useWakeWord from './useWakeWord'
import './AITutorButton.css'

/**
 * Floating button that opens the AI Tutor
 * Supports wake word activation: "Hey Alex" or "Hey Sarah"
 */
export default function AITutorButton({ 
  apiKey = null,
  autismFriendly = true,
  position = 'bottom-right',
  enableWakeWord = true
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [selectedAvatar, setSelectedAvatar] = useState('boy')
  const [initialCommand, setInitialCommand] = useState(null)
  const [activatedByWakeWord, setActivatedByWakeWord] = useState(false)

  // Handle wake word detection
  const handleWakeWord = useCallback(({ wakeWord, assistant, command }) => {
    console.log(`🎯 Wake word activated: ${wakeWord}, assistant: ${assistant}, command: ${command}`)
    setSelectedAvatar(assistant)
    setInitialCommand(command)
    setActivatedByWakeWord(true)
    setIsOpen(true)
  }, [])

  // Wake word detection hook
  const {
    isListening: isWakeWordListening,
    isSupported: wakeWordSupported,
    isActivated,
    detectedWord,
    resetActivation,
    startListening
  } = useWakeWord({
    onWakeWord: handleWakeWord,
    enabled: enableWakeWord && !isOpen
  })

  // Reset wake word when tutor closes
  const handleClose = useCallback(() => {
    console.log('🔄 Closing AI Tutor, will restart wake word...')
    setInitialCommand(null)
    setActivatedByWakeWord(false)
    setIsOpen(false)
    
    // Reset and restart wake word after closing
    setTimeout(() => {
      resetActivation()
      // Force restart listening after reset
      setTimeout(() => {
        if (enableWakeWord) {
          console.log('👂 Restarting wake word listener after close')
          startListening()
        }
      }, 300)
    }, 500)
  }, [resetActivation, startListening, enableWakeWord])

  // Handle manual open (not via wake word)
  const handleManualOpen = useCallback(() => {
    setActivatedByWakeWord(false)
    setInitialCommand(null)
    setIsOpen(true)
  }, [])

  return (
    <>
      {/* Floating Button */}
      {!isOpen && (
        <div className="ai-tutor-fab-container">
          <button
            className={`ai-tutor-fab ${position}`}
            onClick={handleManualOpen}
            aria-label="Open AI Tutor"
          >
            <span className="fab-icon">🤖</span>
            <span className="fab-text">AI Tutor</span>
            <span className="fab-pulse"></span>
          </button>
          
          {/* Wake Word Indicator - Always show as listening when enabled */}
          {enableWakeWord && wakeWordSupported && (
            <div className="wake-word-indicator listening">
              <span className="wake-icon">👂</span>
              <span className="wake-text">Say "Hey Alex" or "Hey Sarah"</span>
            </div>
          )}
        </div>
      )}

      {/* AI Tutor Panel */}
      {isOpen && (
        <AITutor
          apiKey={apiKey}
          autismFriendly={autismFriendly}
          onClose={handleClose}
          defaultAvatar={selectedAvatar}
          initialCommand={initialCommand}
          activatedByWakeWord={activatedByWakeWord}
        />
      )}
    </>
  )
}
