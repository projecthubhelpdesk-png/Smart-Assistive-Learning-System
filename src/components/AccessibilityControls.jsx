import React, { useState } from 'react'
import { useAccessibility } from '../contexts/AccessibilityContext'

const AccessibilityControls = () => {
  const { preferences, updatePreference, announceToScreenReader } = useAccessibility()
  const [isOpen, setIsOpen] = useState(false)

  const togglePanel = () => {
    setIsOpen(!isOpen)
    announceToScreenReader(
      isOpen ? 'Accessibility panel closed' : 'Accessibility panel opened'
    )
  }

  const handlePreferenceChange = (key, value, announcement) => {
    updatePreference(key, value)
    announceToScreenReader(announcement)
  }

  return (
    <div style={{ position: 'relative' }}>
      {/* Accessibility button */}
      <button
        onClick={togglePanel}
        className="btn btn-secondary"
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label="Open accessibility settings"
        style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}
      >
        ♿ Settings
      </button>

      {/* Accessibility panel */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Accessibility Settings"
          style={{
            position: 'absolute',
            top: '100%',
            right: 0,
            marginTop: 'var(--spacing-2)',
            backgroundColor: 'var(--background-primary)',
            border: '2px solid var(--border-color)',
            borderRadius: '8px',
            padding: 'var(--spacing-4)',
            minWidth: '300px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            zIndex: 1000
          }}
        >
          <h3 style={{ marginBottom: 'var(--spacing-4)', fontSize: 'var(--font-size-lg)' }}>
            Accessibility Settings
          </h3>

          {/* Visual Impairment Settings */}
          <fieldset style={{ marginBottom: 'var(--spacing-4)', border: 'none' }}>
            <legend style={{ fontWeight: '600', marginBottom: 'var(--spacing-2)' }}>
              Visual Support
            </legend>
            
            <label style={{ display: 'flex', alignItems: 'center', marginBottom: 'var(--spacing-2)' }}>
              <input
                type="checkbox"
                checked={preferences.voiceEnabled}
                onChange={(e) => handlePreferenceChange(
                  'voiceEnabled', 
                  e.target.checked,
                  e.target.checked ? 'Voice assistance enabled' : 'Voice assistance disabled'
                )}
                style={{ marginRight: 'var(--spacing-2)' }}
              />
              Enable Voice Assistant
            </label>

            <label style={{ display: 'flex', alignItems: 'center', marginBottom: 'var(--spacing-2)' }}>
              <input
                type="checkbox"
                checked={preferences.audioDescriptions}
                onChange={(e) => handlePreferenceChange(
                  'audioDescriptions', 
                  e.target.checked,
                  e.target.checked ? 'Audio descriptions enabled' : 'Audio descriptions disabled'
                )}
                style={{ marginRight: 'var(--spacing-2)' }}
              />
              Audio Descriptions
            </label>

            <div style={{ marginBottom: 'var(--spacing-2)' }}>
              <label htmlFor="speech-rate">Speech Rate: {preferences.speechRate}x</label>
              <input
                id="speech-rate"
                type="range"
                min="0.5"
                max="2"
                step="0.1"
                value={preferences.speechRate}
                onChange={(e) => handlePreferenceChange(
                  'speechRate', 
                  parseFloat(e.target.value),
                  `Speech rate set to ${e.target.value} times normal speed`
                )}
                style={{ width: '100%', marginTop: 'var(--spacing-1)' }}
              />
            </div>
          </fieldset>

          {/* Hearing Impairment Settings */}
          <fieldset style={{ marginBottom: 'var(--spacing-4)', border: 'none' }}>
            <legend style={{ fontWeight: '600', marginBottom: 'var(--spacing-2)' }}>
              Hearing Support
            </legend>
            
            <label style={{ display: 'flex', alignItems: 'center', marginBottom: 'var(--spacing-2)' }}>
              <input
                type="checkbox"
                checked={preferences.subtitlesEnabled}
                onChange={(e) => handlePreferenceChange(
                  'subtitlesEnabled', 
                  e.target.checked,
                  e.target.checked ? 'Subtitles enabled' : 'Subtitles disabled'
                )}
                style={{ marginRight: 'var(--spacing-2)' }}
              />
              Enable Subtitles
            </label>

            <label style={{ display: 'flex', alignItems: 'center', marginBottom: 'var(--spacing-2)' }}>
              <input
                type="checkbox"
                checked={preferences.visualIndicators}
                onChange={(e) => handlePreferenceChange(
                  'visualIndicators', 
                  e.target.checked,
                  e.target.checked ? 'Visual indicators enabled' : 'Visual indicators disabled'
                )}
                style={{ marginRight: 'var(--spacing-2)' }}
              />
              Visual Indicators
            </label>
          </fieldset>

          {/* Autism Support Settings */}
          <fieldset style={{ marginBottom: 'var(--spacing-4)', border: 'none' }}>
            <legend style={{ fontWeight: '600', marginBottom: 'var(--spacing-2)' }}>
              Autism Support
            </legend>
            
            <label style={{ display: 'flex', alignItems: 'center', marginBottom: 'var(--spacing-2)' }}>
              <input
                type="checkbox"
                checked={preferences.aiTutorEnabled}
                onChange={(e) => handlePreferenceChange(
                  'aiTutorEnabled', 
                  e.target.checked,
                  e.target.checked ? 'AI tutor enabled' : 'AI tutor disabled'
                )}
                style={{ marginRight: 'var(--spacing-2)' }}
              />
              Enable AI Tutor
            </label>

            <label style={{ display: 'flex', alignItems: 'center', marginBottom: 'var(--spacing-2)' }}>
              <input
                type="checkbox"
                checked={preferences.distractionFreeMode}
                onChange={(e) => handlePreferenceChange(
                  'distractionFreeMode', 
                  e.target.checked,
                  e.target.checked ? 'Distraction-free mode enabled' : 'Distraction-free mode disabled'
                )}
                style={{ marginRight: 'var(--spacing-2)' }}
              />
              Distraction-Free Mode
            </label>
          </fieldset>

          {/* General Settings */}
          <fieldset style={{ border: 'none' }}>
            <legend style={{ fontWeight: '600', marginBottom: 'var(--spacing-2)' }}>
              Display
            </legend>
            
            <label style={{ display: 'flex', alignItems: 'center', marginBottom: 'var(--spacing-2)' }}>
              <input
                type="checkbox"
                checked={preferences.highContrast}
                onChange={(e) => handlePreferenceChange(
                  'highContrast', 
                  e.target.checked,
                  e.target.checked ? 'High contrast enabled' : 'High contrast disabled'
                )}
                style={{ marginRight: 'var(--spacing-2)' }}
              />
              High Contrast
            </label>

            <label style={{ display: 'flex', alignItems: 'center', marginBottom: 'var(--spacing-2)' }}>
              <input
                type="checkbox"
                checked={preferences.largeText}
                onChange={(e) => handlePreferenceChange(
                  'largeText', 
                  e.target.checked,
                  e.target.checked ? 'Large text enabled' : 'Large text disabled'
                )}
                style={{ marginRight: 'var(--spacing-2)' }}
              />
              Large Text
            </label>

            <label style={{ display: 'flex', alignItems: 'center' }}>
              <input
                type="checkbox"
                checked={preferences.reducedMotion}
                onChange={(e) => handlePreferenceChange(
                  'reducedMotion', 
                  e.target.checked,
                  e.target.checked ? 'Reduced motion enabled' : 'Reduced motion disabled'
                )}
                style={{ marginRight: 'var(--spacing-2)' }}
              />
              Reduce Motion
            </label>
          </fieldset>

          {/* Close button */}
          <button
            onClick={togglePanel}
            className="btn btn-primary"
            style={{ marginTop: 'var(--spacing-4)', width: '100%' }}
          >
            Close Settings
          </button>
        </div>
      )}
    </div>
  )
}

export default AccessibilityControls