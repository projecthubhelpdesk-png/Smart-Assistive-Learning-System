import React, { useState, useEffect } from 'react'
import { useAccessibility } from '../contexts/AccessibilityContext'

const InteractiveContent = ({ content, userPreferences }) => {
  const [currentStep, setCurrentStep] = useState(0)
  const [completedSteps, setCompletedSteps] = useState(new Set())
  const { speakText, announceToScreenReader } = useAccessibility()

  useEffect(() => {
    // Auto-read content for visually impaired users
    if (userPreferences.voiceEnabled) {
      const introduction = `Interactive lesson. This lesson has ${content.steps.length} steps. Let's begin with step 1.`
      setTimeout(() => speakText(introduction), 1000)
    }
  }, [content, userPreferences.voiceEnabled])

  const goToStep = (stepIndex) => {
    setCurrentStep(stepIndex)
    const step = content.steps[stepIndex]
    announceToScreenReader(`Step ${stepIndex + 1}: ${step}`)
    
    if (userPreferences.voiceEnabled) {
      speakText(`Step ${stepIndex + 1}: ${step}`)
    }
  }

  const markStepComplete = (stepIndex) => {
    const newCompleted = new Set(completedSteps)
    newCompleted.add(stepIndex)
    setCompletedSteps(newCompleted)
    
    announceToScreenReader(`Step ${stepIndex + 1} marked as complete`)
  }

  const nextStep = () => {
    if (currentStep < content.steps.length - 1) {
      goToStep(currentStep + 1)
    }
  }

  const previousStep = () => {
    if (currentStep > 0) {
      goToStep(currentStep - 1)
    }
  }

  return (
    <div style={{ width: '100%' }}>
      {/* Progress indicator */}
      <div style={{ marginBottom: 'var(--spacing-6)' }}>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 'var(--spacing-3)'
        }}>
          <h3 style={{ fontSize: 'var(--font-size-lg)', margin: 0 }}>
            Learning Steps
          </h3>
          <span style={{ 
            fontSize: 'var(--font-size-sm)', 
            color: 'var(--text-secondary)' 
          }}>
            {completedSteps.size} of {content.steps.length} completed
          </span>
        </div>

        {/* Step indicators */}
        <div style={{ 
          display: 'flex', 
          gap: 'var(--spacing-2)',
          flexWrap: 'wrap'
        }}>
          {content.steps.map((_, index) => (
            <button
              key={index}
              onClick={() => goToStep(index)}
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                border: '2px solid',
                borderColor: completedSteps.has(index) 
                  ? 'var(--success-color)' 
                  : index === currentStep 
                    ? 'var(--primary-color)' 
                    : 'var(--border-color)',
                backgroundColor: completedSteps.has(index) 
                  ? 'var(--success-color)' 
                  : index === currentStep 
                    ? 'var(--primary-color)' 
                    : 'var(--background-primary)',
                color: completedSteps.has(index) || index === currentStep 
                  ? 'white' 
                  : 'var(--text-primary)',
                cursor: 'pointer',
                fontSize: 'var(--font-size-sm)',
                fontWeight: '600'
              }}
              aria-label={`Step ${index + 1}${completedSteps.has(index) ? ' - completed' : ''}`}
              aria-current={index === currentStep ? 'step' : undefined}
            >
              {completedSteps.has(index) ? '✓' : index + 1}
            </button>
          ))}
        </div>
      </div>

      {/* Main content area */}
      <div
        style={{
          backgroundColor: 'var(--background-primary)',
          border: '2px solid var(--border-color)',
          borderRadius: '12px',
          padding: 'var(--spacing-6)',
          marginBottom: 'var(--spacing-6)',
          minHeight: '300px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center'
        }}
      >
        {/* Step number and title */}
        <div style={{ textAlign: 'center', marginBottom: 'var(--spacing-6)' }}>
          <div style={{ 
            fontSize: 'var(--font-size-3xl)', 
            fontWeight: 'bold',
            color: 'var(--primary-color)',
            marginBottom: 'var(--spacing-2)'
          }}>
            Step {currentStep + 1}
          </div>
          
          <h4 style={{ 
            fontSize: 'var(--font-size-2xl)',
            margin: 0,
            color: 'var(--text-primary)'
          }}>
            {content.steps[currentStep]}
          </h4>
        </div>

        {/* Visual representation based on step */}
        <div style={{ 
          textAlign: 'center', 
          marginBottom: 'var(--spacing-6)',
          fontSize: '4rem'
        }}>
          {currentStep === 0 && '📖'}
          {currentStep === 1 && '✏️'}
          {currentStep === 2 && '💡'}
          {currentStep === 3 && '🎯'}
          {currentStep === 4 && '🏆'}
        </div>

        {/* Interactive element */}
        <div style={{ textAlign: 'center' }}>
          {!completedSteps.has(currentStep) && (
            <button
              onClick={() => markStepComplete(currentStep)}
              className="btn btn-primary"
              style={{ fontSize: 'var(--font-size-lg)' }}
            >
              ✓ Mark as Understood
            </button>
          )}
          
          {completedSteps.has(currentStep) && (
            <div style={{ 
              color: 'var(--success-color)',
              fontSize: 'var(--font-size-lg)',
              fontWeight: '600'
            }}>
              ✅ Step Completed!
            </div>
          )}
        </div>
      </div>

      {/* Navigation controls */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <button
          onClick={previousStep}
          disabled={currentStep === 0}
          className={`btn ${currentStep === 0 ? 'btn-secondary' : 'btn-primary'}`}
          style={{ 
            opacity: currentStep === 0 ? 0.5 : 1,
            cursor: currentStep === 0 ? 'not-allowed' : 'pointer'
          }}
        >
          ← Previous Step
        </button>

        <div style={{ 
          display: 'flex', 
          gap: 'var(--spacing-3)',
          alignItems: 'center'
        }}>
          {/* Voice repeat button for visually impaired users */}
          {userPreferences.voiceEnabled && (
            <button
              onClick={() => {
                const step = content.steps[currentStep]
                const explanation = getStepExplanation(currentStep)
                speakText(`Step ${currentStep + 1}: ${step}. ${explanation}`)
              }}
              className="btn btn-secondary"
              aria-label="Repeat current step"
            >
              🔊 Repeat
            </button>
          )}

          {/* Help button */}
          <button
            onClick={() => {
              const step = content.steps[currentStep]
              speakText(`Current step: ${step}. Click Mark as Understood when you're ready to continue.`)
            }}
            className="btn btn-secondary"
          >
            ❓ Need Help
          </button>
        </div>

        <button
          onClick={nextStep}
          disabled={currentStep === content.steps.length - 1}
          className={`btn ${currentStep === content.steps.length - 1 ? 'btn-secondary' : 'btn-primary'}`}
          style={{ 
            opacity: currentStep === content.steps.length - 1 ? 0.5 : 1,
            cursor: currentStep === content.steps.length - 1 ? 'not-allowed' : 'pointer'
          }}
        >
          Next Step →
        </button>
      </div>

      {/* Summary for completed steps */}
      {completedSteps.size === content.steps.length && (
        <div style={{
          marginTop: 'var(--spacing-6)',
          padding: 'var(--spacing-6)',
          backgroundColor: 'var(--success-color)',
          color: 'white',
          borderRadius: '12px',
          textAlign: 'center'
        }}>
          <h3 style={{ fontSize: 'var(--font-size-xl)', marginBottom: 'var(--spacing-3)' }}>
            🎉 Excellent Work!
          </h3>
          <p style={{ fontSize: 'var(--font-size-lg)', margin: 0 }}>
            You've completed all steps. You're ready to move on to the next section!
          </p>
        </div>
      )}
    </div>
  )
}

export default InteractiveContent