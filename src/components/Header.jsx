import React from 'react'
import { Link } from 'react-router-dom'
import { useAccessibility } from '../contexts/AccessibilityContext'
import UserMenu from './UserMenu'
import './Header.css'

const Header = ({ isVoiceEnabled, setIsVoiceEnabled, currentUser }) => {
  const { announceToScreenReader } = useAccessibility()

  const handleLogoClick = () => {
    announceToScreenReader('Navigating to home page')
  }

  return (
    <header role="banner" className="main-header">
      <div className="header-container">
        <Link to="/" onClick={handleLogoClick} className="header-logo">
          <div className="logo-icon" aria-hidden="true">IL</div>
          <span className="logo-text">Inclusive Learning</span>
        </Link>

        <nav role="navigation" aria-label="Main navigation" className="header-nav">
          {/* Demo link - hidden for autism users */}
          {currentUser?.type !== 'autism' && (
            <Link 
              to="/demo"
              className="demo-link"
              onClick={() => announceToScreenReader('Navigating to accessibility demo')}
            >
              ♿ <span>Demo</span>
            </Link>
          )}
          
          {/* Voice control toggle - hidden for hearing support and autism users */}
          {currentUser?.type !== 'hearing-impairment' && currentUser?.type !== 'autism' && (
            <button
              onClick={() => {
                setIsVoiceEnabled(!isVoiceEnabled)
                announceToScreenReader(
                  isVoiceEnabled ? 'Voice assistant disabled' : 'Voice assistant enabled'
                )
              }}
              className={`voice-button ${isVoiceEnabled ? 'active' : ''}`}
              aria-pressed={isVoiceEnabled}
              aria-label={`${isVoiceEnabled ? 'Disable' : 'Enable'} voice assistant`}
            >
              🎤 <span>Voice {isVoiceEnabled ? 'On' : 'Off'}</span>
            </button>
          )}

          {/* User Menu / Login */}
          <UserMenu />
        </nav>
      </div>
    </header>
  )
}

export default Header