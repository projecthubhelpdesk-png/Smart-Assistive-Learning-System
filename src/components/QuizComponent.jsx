import React, { useState, useEffect } from 'react'
import { useAccessibility } from '../contexts/AccessibilityContext'

const QuizComponent = ({ content, onAnswer, userPreferences }) => {
  const [selectedAnswer, setSelectedAnswer] = useState(null)
  const [showResult, setShowResult] = useState(false)
  const [isCorrect, setIsCorrect] = useState(false)
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const { speakText, announceToScreenReader } = useAccessibility()

  const question = content.questions[currentQuestion]

  useEffect(() => {
    // Auto-read question for visually impaired users
    if (userPreferences.voiceEnabled) {
      const questionText = `Quiz question: ${question.question}. There are ${question.options.length} options.`
      setTimeout(() => speakText(questionText), 1000)
    }
  }, [currentQuestion, userPreferences.voiceEnabled])

  const handleAnswerSelect = (optionIndex) => {
    setSelectedAnswer(optionIndex)
    announceToScreenReader(`Selected option ${optionIndex + 1}: ${question.options[optionIndex]}`)
    
    if (userPreferences.voiceEnabled) {
      speakText(`Selected: ${question.options[optionIndex]}`)
    }
  }

  const submitAnswer = () => {
    if (selectedAnswer === null) {
      announceToScreenReader('Please select an answer first')
      speakText('Please select an answer first')
      return
    }

    const correct = selectedAnswer === question.correct
    setIsCorrect(correct)
    setShowResult(true)
    
    // Announce result
    const resultMessage = correct 
      ? 'Correct! Well done.' 
      : `Incorrect. The correct answer is: ${question.options[question.correct]}`
    
    announceToScreenReader(resultMessage)
    speakText(resultMessage)
    
    // Notify parent component
    onAnswer(correct)
  }

  const nextQuestion = () => {
    if (currentQuestion < content.questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1)
      setSelectedAnswer(null)
      setShowResult(false)
      setIsCorrect(false)
    }
  }

  const resetQuiz = () => {
    setCurrentQuestion(0)
    setSelectedAnswer(null)
    setShowResult(false)
    setIsCorrect(false)
    announceToScreenReader('Quiz reset. Starting from the first question.')
  }

  return (
    <div style={{ width: '100%' }}>
      {/* Quiz header */}
      <div style={{ 
        textAlign: 'center', 
        marginBottom: 'var(--spacing-6)',
        padding: 'var(--spacing-4)',
        backgroundColor: 'var(--background-secondary)',
        borderRadius: '8px'
      }}>
        <h3 style={{ 
          fontSize: 'var(--font-size-xl)', 
          marginBottom: 'var(--spacing-2)',
          color: 'var(--primary-color)'
        }}>
          Knowledge Check
        </h3>
        <p style={{ 
          fontSize: 'var(--font-size-sm)', 
          color: 'var(--text-secondary)',
          margin: 0
        }}>
          Question {currentQuestion + 1} of {content.questions.length}
        </p>
      </div>

      {/* Question */}
      <div style={{
        backgroundColor: 'var(--background-primary)',
        border: '2px solid var(--border-color)',
        borderRadius: '12px',
        padding: 'var(--spacing-6)',
        marginBottom: 'var(--spacing-6)'
      }}>
        <h4 style={{ 
          fontSize: 'var(--font-size-2xl)',
          marginBottom: 'var(--spacing-6)',
          lineHeight: '1.4',
          color: 'var(--text-primary)'
        }}>
          {question.question}
        </h4>

        {/* Answer options */}
        <div 
          role="radiogroup" 
          aria-labelledby="question-text"
          style={{ marginBottom: 'var(--spacing-6)' }}
        >
          {question.options.map((option, index) => (
            <label
              key={index}
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: 'var(--spacing-4)',
                marginBottom: 'var(--spacing-3)',
                backgroundColor: selectedAnswer === index 
                  ? 'var(--primary-color)' 
                  : 'var(--background-secondary)',
                color: selectedAnswer === index 
                  ? 'white' 
                  : 'var(--text-primary)',
                border: '2px solid',
                borderColor: selectedAnswer === index 
                  ? 'var(--primary-color)' 
                  : 'var(--border-color)',
                borderRadius: '8px',
                cursor: showResult ? 'default' : 'pointer',
                transition: 'all 0.2s ease',
                opacity: showResult && selectedAnswer !== index ? 0.6 : 1
              }}
              onMouseEnter={(e) => {
                if (!showResult && selectedAnswer !== index) {
                  e.currentTarget.style.backgroundColor = 'var(--background-primary)'
                  e.currentTarget.style.borderColor = 'var(--primary-color)'
                }
              }}
              onMouseLeave={(e) => {
                if (!showResult && selectedAnswer !== index) {
                  e.currentTarget.style.backgroundColor = 'var(--background-secondary)'
                  e.currentTarget.style.borderColor = 'var(--border-color)'
                }
              }}
            >
              <input
                type="radio"
                name="quiz-answer"
                value={index}
                checked={selectedAnswer === index}
                onChange={() => !showResult && handleAnswerSelect(index)}
                disabled={showResult}
                style={{ 
                  marginRight: 'var(--spacing-3)',
                  transform: 'scale(1.2)'
                }}
                aria-describedby={`option-${index}-text`}
              />
              
              <span 
                id={`option-${index}-text`}
                style={{ 
                  fontSize: 'var(--font-size-lg)',
                  flex: 1
                }}
              >
                <strong>{String.fromCharCode(65 + index)}.</strong> {option}
              </span>

              {/* Result indicators */}
              {showResult && (
                <span style={{ marginLeft: 'var(--spacing-3)', fontSize: '1.5rem' }}>
                  {index === question.correct && '✅'}
                  {selectedAnswer === index && index !== question.correct && '❌'}
                </span>
              )}
            </label>
          ))}
        </div>

        {/* Action buttons */}
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 'var(--spacing-3)'
        }}>
          {/* Voice controls for visually impaired users */}
          {userPreferences.voiceEnabled && (
            <div style={{ display: 'flex', gap: 'var(--spacing-2)' }}>
              <button
                onClick={() => {
                  const questionText = `${question.question}. The options are: ${question.options.map((opt, i) => `${String.fromCharCode(65 + i)}: ${opt}`).join('. ')}`
                  speakText(questionText)
                }}
                className="btn btn-secondary"
                style={{ fontSize: 'var(--font-size-sm)' }}
              >
                🔊 Repeat Question
              </button>
              
              {selectedAnswer !== null && (
                <button
                  onClick={() => {
                    speakText(`Currently selected: ${String.fromCharCode(65 + selectedAnswer)}: ${question.options[selectedAnswer]}`)
                  }}
                  className="btn btn-secondary"
                  style={{ fontSize: 'var(--font-size-sm)' }}
                >
                  🔊 Current Selection
                </button>
              )}
            </div>
          )}

          <div style={{ display: 'flex', gap: 'var(--spacing-3)' }}>
            {!showResult ? (
              <button
                onClick={submitAnswer}
                disabled={selectedAnswer === null}
                className={`btn ${selectedAnswer === null ? 'btn-secondary' : 'btn-primary'}`}
                style={{ 
                  opacity: selectedAnswer === null ? 0.5 : 1,
                  cursor: selectedAnswer === null ? 'not-allowed' : 'pointer',
                  fontSize: 'var(--font-size-lg)'
                }}
              >
                Submit Answer
              </button>
            ) : (
              <>
                {currentQuestion < content.questions.length - 1 ? (
                  <button
                    onClick={nextQuestion}
                    className="btn btn-primary"
                    style={{ fontSize: 'var(--font-size-lg)' }}
                  >
                    Next Question →
                  </button>
                ) : (
                  <button
                    onClick={resetQuiz}
                    className="btn btn-primary"
                    style={{ fontSize: 'var(--font-size-lg)' }}
                  >
                    Retake Quiz
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Result feedback */}
        {showResult && (
          <div
            style={{
              marginTop: 'var(--spacing-6)',
              padding: 'var(--spacing-4)',
              backgroundColor: isCorrect ? 'var(--success-color)' : 'var(--error-color)',
              color: 'white',
              borderRadius: '8px',
              textAlign: 'center'
            }}
            aria-live="polite"
          >
            <div style={{ fontSize: '2rem', marginBottom: 'var(--spacing-2)' }}>
              {isCorrect ? '🎉' : '💭'}
            </div>
            <h5 style={{ 
              fontSize: 'var(--font-size-lg)', 
              marginBottom: 'var(--spacing-2)' 
            }}>
              {isCorrect ? 'Correct!' : 'Not quite right'}
            </h5>
            <p style={{ margin: 0, fontSize: 'var(--font-size-base)' }}>
              {isCorrect 
                ? 'Great job! You understand this concept well.' 
                : `The correct answer is: ${String.fromCharCode(65 + question.correct)}. ${question.options[question.correct]}`
              }
            </p>
          </div>
        )}
      </div>

      {/* Progress indicator */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center',
        gap: 'var(--spacing-2)'
      }}>
        {content.questions.map((_, index) => (
          <div
            key={index}
            style={{
              width: '12px',
              height: '12px',
              borderRadius: '50%',
              backgroundColor: index === currentQuestion 
                ? 'var(--primary-color)' 
                : index < currentQuestion 
                  ? 'var(--success-color)' 
                  : 'var(--border-color)'
            }}
            aria-label={`Question ${index + 1}${index < currentQuestion ? ' - completed' : index === currentQuestion ? ' - current' : ' - upcoming'}`}
          />
        ))}
      </div>
    </div>
  )
}

export default QuizComponent