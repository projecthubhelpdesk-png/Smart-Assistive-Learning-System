import React from 'react'
import { useAccessibility } from '../contexts/AccessibilityContext'

const AITutorToggle = () => {
  const { preferences, updatePreference, announceToScreenReader } = useAccessibility()

  const toggleAITutor = () => {
    const newState = !preferences.aiTutorEnabled
    updatePreference('aiTutorEnabled', newState)
    
    const message = newState ? 'AI Tutor enabled' : 'AI Tutor disabled'
    announceToScreenReader(message)
    
    // Trigger a learning event to let the AI tutor know it was toggled
    if (newState) {
      setTimeout(() => {
        const event = new CustomEvent('learningEvent', {
          detail: { type: 'tutorEnabled', data: { message: 'AI Tutor has been activated' } }
        })
        window.dispatchEvent(event)
      }, 500)
    }
  }

  return (
    <button
      onClick={toggleAITutor}
      className={`btn ${preferences.aiTutorEnabled ? 'btn-primary' : 'btn-secondary'}`}
      aria-pressed={preferences.aiTutorEnabled}
      aria-label={`${preferences.aiTutorEnabled ? 'Disable' : 'Enable'} AI learning assistant`}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--spacing-2)'
      }}
    >
      <span style={{ fontSize: '1.2rem' }}>🤖</span>
      AI Tutor {preferences.aiTutorEnabled ? 'On' : 'Off'}
    </button>
  )
}

export default AITutorToggle