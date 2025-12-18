import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAccessibility } from '../contexts/AccessibilityContext'
import VideoPlayer from '../components/VideoPlayer'
import InteractiveContent from '../components/InteractiveContent'
import QuizComponent from '../components/QuizComponent'
import './AccessibilityDemo.css'

const AccessibilityDemo = () => {
  const [activeDemo, setActiveDemo] = useState('voice')
  const { preferences, speakText, announceToScreenReader } = useAccessibility()

  const demoSections = {
    voice: {
      title: 'Voice Assistant Demo',
      description: 'Experience hands-free navigation and voice commands',
      component: (
        <div style={{ textAlign: 'center' }}>
          <h3 style={{ marginBottom: '24px', color: '#1e293b', fontWeight: '600' }}>Try These Voice Commands:</h3>
          <div className="voice-commands-grid">
            {[
              '"Read page"',
              '"Next topic"',
              '"Repeat explanation"',
              '"Speak faster"',
              '"Help"'
            ].map((command, index) => (
              <div key={index} className="voice-command-card">
                <code>{command}</code>
              </div>
            ))}
          </div>
          <button
            onClick={() => {
              speakText('This is a demonstration of the voice assistant. You can control the entire learning platform using voice commands. Try saying "help" to hear all available commands.')
            }}
            className="test-voice-btn"
          >
            🎤 Test Voice Output
          </button>
        </div>
      )
    },
    visual: {
      title: 'Visual Learning Demo',
      description: 'Rich visual content with subtitles and descriptions',
      component: (
        <VideoPlayer
          content={{
            videoId: 'plant-growth',
            title: 'Plant Growth Visualization'
          }}
          userPreferences={preferences}
        />
      )
    },
    interactive: {
      title: 'Interactive Learning Demo',
      description: 'Step-by-step guided learning experience',
      component: (
        <InteractiveContent
          content={{
            steps: [
              'Observe your surroundings carefully',
              'Ask meaningful questions',
              'Form educated hypotheses',
              'Design controlled experiments',
              'Analyze and interpret results'
            ]
          }}
          userPreferences={preferences}
        />
      )
    },
    quiz: {
      title: 'Accessible Quiz Demo',
      description: 'Fully accessible assessment with multiple support options',
      component: (
        <QuizComponent
          content={{
            questions: [
              {
                question: 'Which accessibility feature helps visually impaired students navigate the platform?',
                options: [
                  'High contrast colors only',
                  'Voice assistant with commands',
                  'Larger fonts only',
                  'Simplified layout only'
                ],
                correct: 1
              },
              {
                question: 'What makes this platform inclusive for students with autism?',
                options: [
                  'Faster animations',
                  'More complex interfaces',
                  'AI tutor with predictable interactions',
                  'Louder audio'
                ],
                correct: 2
              }
            ]
          }}
          onAnswer={(isCorrect) => {
            console.log('Answer result:', isCorrect)
          }}
          userPreferences={preferences}
        />
      )
    }
  }

  return (
    <div className="demo-page">
      <div className="demo-container">
        {/* Back Button */}
        <Link to="/" className="demo-back-button">
          ← Back to Dashboard
        </Link>

        {/* Hero Section */}
        <header className="demo-hero">
          <h1 className="demo-title">Accessibility Features Demo</h1>
          <p className="demo-subtitle">
            Explore how our platform supports different learning needs and abilities
          </p>
        </header>

        {/* Demo Navigation */}
        <nav className="demo-nav" aria-label="Demo sections">
          {Object.entries(demoSections).map(([key, section]) => (
            <button
              key={key}
              onClick={() => {
                setActiveDemo(key)
                announceToScreenReader(`Switched to ${section.title}`)
              }}
              className={`demo-nav-btn ${activeDemo === key ? 'active' : ''}`}
              aria-pressed={activeDemo === key}
            >
              {section.title}
            </button>
          ))}
        </nav>

        {/* Active Demo Content */}
        <main className="demo-content-card">
          <div className="demo-content-header">
            <h2 className="demo-content-title">{demoSections[activeDemo].title}</h2>
            <p className="demo-content-desc">{demoSections[activeDemo].description}</p>
          </div>
          {demoSections[activeDemo].component}
        </main>

        {/* Accessibility Tips */}
        <aside className="tips-section" aria-labelledby="tips-heading">
          <div className="tips-header">
            <div className="tips-icon">💡</div>
            <h3 id="tips-heading" className="tips-title">Accessibility Tips</h3>
          </div>
          
          <div className="tips-grid">
            <div className="tip-card">
              <h4>👁️ For Screen Reader Users</h4>
              <ul>
                <li>Use Tab key to navigate between interactive elements</li>
                <li>Enable voice assistant for hands-free control</li>
                <li>All content has proper headings and labels</li>
              </ul>
            </div>
            
            <div className="tip-card">
              <h4>🔍 For Low Vision Users</h4>
              <ul>
                <li>Enable high contrast mode in settings</li>
                <li>Increase text size for better readability</li>
                <li>All interactive elements have clear focus indicators</li>
              </ul>
            </div>
            
            <div className="tip-card">
              <h4>👂 For Hearing Impaired Users</h4>
              <ul>
                <li>All videos include accurate subtitles</li>
                <li>Visual indicators replace audio cues</li>
                <li>Rich visual content supports learning</li>
              </ul>
            </div>
            
            <div className="tip-card">
              <h4>🧩 For Autism Support</h4>
              <ul>
                <li>AI tutor provides calm, predictable guidance</li>
                <li>Distraction-free mode available</li>
                <li>Structured, consistent navigation</li>
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

export default AccessibilityDemo