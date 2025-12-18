/**
 * User Menu Component
 * Shows login button or user profile dropdown
 */

import React, { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useAccessibility } from '../contexts/AccessibilityContext'
import './UserMenu.css'

export default function UserMenu() {
  const { user, isAuthenticated, logout } = useAuth()
  const { preferences, updatePreference, announceToScreenReader } = useAccessibility()
  const [showDropdown, setShowDropdown] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const navigate = useNavigate()
  const menuRef = useRef(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowDropdown(false)
        setShowSettings(false)
      }
    }

    if (showDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showDropdown])

  const handleLogout = async () => {
    await logout()
    setShowDropdown(false)
    navigate('/login')
  }

  const handlePreferenceChange = (key, value, announcement) => {
    updatePreference(key, value)
    announceToScreenReader(announcement)
  }

  if (!isAuthenticated) {
    return (
      <Link to="/login" className="login-btn">
        <span className="login-icon">👤</span>
        <span>Login</span>
      </Link>
    )
  }

  const preferenceIcons = {
    general: '👤',
    blind: '👁️',
    deaf: '👂',
    autism: '🧩'
  }

  return (
    <div className="user-menu" ref={menuRef}>
      <button 
        className="user-menu-btn"
        onClick={() => { setShowDropdown(!showDropdown); setShowSettings(false); }}
        aria-expanded={showDropdown}
        aria-haspopup="true"
      >
        <span className="user-avatar">
          {preferenceIcons[user.preference] || '👤'}
        </span>
        <span className="user-name">{user.name}</span>
        <span className="dropdown-arrow">▼</span>
      </button>

      {showDropdown && (
        <div className="user-dropdown" style={{ minWidth: showSettings ? '320px' : '200px' }}>
          <div className="dropdown-header">
            <span className="user-email">{user.email}</span>
            <span className="user-preference">
              {user.preference === 'blind' && '👁️ Visual Support'}
              {user.preference === 'deaf' && '👂 Hearing Support'}
              {user.preference === 'autism' && '🧩 Autism Friendly'}
              {user.preference === 'general' && '👤 General'}
            </span>
          </div>
          <div className="dropdown-divider"></div>
          
          {!showSettings ? (
            <>
              <button 
                className="dropdown-item" 
                onClick={() => setShowSettings(true)}
              >
                <span className="item-icon">⚙️</span>
                Profile Settings
              </button>
              <div className="dropdown-divider"></div>
              <button className="dropdown-item logout" onClick={handleLogout}>
                <span className="item-icon">🚪</span>
                Logout
              </button>
            </>
          ) : (
            <div className="settings-panel">
              <button 
                className="dropdown-item back-btn" 
                onClick={() => setShowSettings(false)}
              >
                ← Back
              </button>
              
              {/* Visual Support Settings */}
              <fieldset>
                <legend>👁️ Visual Support</legend>
                <label>
                  <input
                    type="checkbox"
                    checked={preferences.voiceEnabled}
                    onChange={(e) => handlePreferenceChange('voiceEnabled', e.target.checked,
                      e.target.checked ? 'Voice assistance enabled' : 'Voice assistance disabled')}
                  />
                  Voice Assistant
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={preferences.audioDescriptions}
                    onChange={(e) => handlePreferenceChange('audioDescriptions', e.target.checked,
                      e.target.checked ? 'Audio descriptions enabled' : 'Audio descriptions disabled')}
                  />
                  Audio Descriptions
                </label>
              </fieldset>

              {/* Hearing Support Settings */}
              <fieldset>
                <legend>👂 Hearing Support</legend>
                <label>
                  <input
                    type="checkbox"
                    checked={preferences.subtitlesEnabled}
                    onChange={(e) => handlePreferenceChange('subtitlesEnabled', e.target.checked,
                      e.target.checked ? 'Subtitles enabled' : 'Subtitles disabled')}
                  />
                  Subtitles
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={preferences.visualIndicators}
                    onChange={(e) => handlePreferenceChange('visualIndicators', e.target.checked,
                      e.target.checked ? 'Visual indicators enabled' : 'Visual indicators disabled')}
                  />
                  Visual Indicators
                </label>
              </fieldset>

              {/* Theme Settings */}
              <fieldset>
                <legend>🎨 Theme</legend>
                <label className="theme-toggle">
                  <input
                    type="checkbox"
                    checked={preferences.darkMode}
                    onChange={(e) => handlePreferenceChange('darkMode', e.target.checked,
                      e.target.checked ? 'Dark mode enabled' : 'Light mode enabled')}
                  />
                  <span className="theme-label">
                    {preferences.darkMode ? '🌙 Dark Mode' : '☀️ Light Mode'}
                  </span>
                </label>
              </fieldset>

              {/* Display Settings */}
              <fieldset>
                <legend>🖥️ Display</legend>
                <label>
                  <input
                    type="checkbox"
                    checked={preferences.highContrast}
                    onChange={(e) => handlePreferenceChange('highContrast', e.target.checked,
                      e.target.checked ? 'High contrast enabled' : 'High contrast disabled')}
                  />
                  High Contrast
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={preferences.largeText}
                    onChange={(e) => handlePreferenceChange('largeText', e.target.checked,
                      e.target.checked ? 'Large text enabled' : 'Large text disabled')}
                  />
                  Large Text
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={preferences.reducedMotion}
                    onChange={(e) => handlePreferenceChange('reducedMotion', e.target.checked,
                      e.target.checked ? 'Reduced motion enabled' : 'Reduced motion disabled')}
                  />
                  Reduce Motion
                </label>
              </fieldset>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
