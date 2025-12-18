/**
 * Login/Register Page
 * User authentication with preference selection
 */

import React, { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './LoginPage.css'

const API_BASE = 'http://localhost/blind%20student/api'

export default function LoginPage() {
  const [isLogin, setIsLogin] = useState(true)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    preference: 'general'
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { login, user } = useAuth()

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      const redirect = searchParams.get('redirect') || '/'
      navigate(redirect)
    }
  }, [user, navigate, searchParams])

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      if (!isLogin) {
        // Register validation
        if (formData.password !== formData.confirmPassword) {
          setError('Passwords do not match')
          setLoading(false)
          return
        }
        if (formData.password.length < 6) {
          setError('Password must be at least 6 characters')
          setLoading(false)
          return
        }
      }

      const endpoint = isLogin ? 'login' : 'register'
      const response = await fetch(`${API_BASE}/users.php?action=${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      const data = await response.json()

      if (data.success) {
        // Save to auth context
        login(data.user, data.token)
        
        // Redirect based on preference or specified redirect
        const redirect = searchParams.get('redirect')
        if (redirect) {
          navigate(redirect)
        } else {
          // Redirect based on user preference with correct URL parameters
          switch (data.user.preference) {
            case 'blind':
              navigate('/?preference=visual-impairment')
              break
            case 'deaf':
              navigate('/?preference=hearing-impairment')
              break
            case 'autism':
              navigate('/?preference=autism')
              break
            default:
              navigate('/')
          }
        }
      } else {
        setError(data.error || 'Authentication failed')
      }
    } catch (err) {
      setError('Connection error. Please try again.')
      console.error('Auth error:', err)
    } finally {
      setLoading(false)
    }
  }

  const preferences = [
    { value: 'general', label: 'General', icon: '👤', desc: 'Standard learning experience' },
    { value: 'blind', label: 'Visual Support', icon: '👁️', desc: 'Audio descriptions & screen reader optimized' },
    { value: 'deaf', label: 'Hearing Support', icon: '👂', desc: 'Subtitles & visual cues' },
    { value: 'autism', label: 'Autism Friendly', icon: '🧩', desc: 'Calm interface & AI tutor support' }
  ]

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-header">
          <div className="logo-icon">🎓</div>
          <h1>Inclusive Learning</h1>
          <p>Education for Everyone</p>
        </div>

        <div className="login-tabs">
          <button 
            className={`tab ${isLogin ? 'active' : ''}`}
            onClick={() => setIsLogin(true)}
          >
            Sign In
          </button>
          <button 
            className={`tab ${!isLogin ? 'active' : ''}`}
            onClick={() => setIsLogin(false)}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          {!isLogin && (
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter your name"
                required={!isLogin}
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Enter your email"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div className="password-input-wrapper">
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter your password"
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          {!isLogin && (
            <>
              <div className="form-group">
                <label htmlFor="confirmPassword">Confirm Password</label>
                <div className="password-input-wrapper">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    id="confirmPassword"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Confirm your password"
                    required={!isLogin}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  >
                    {showConfirmPassword ? '🙈' : '👁️'}
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label>Learning Preference</label>
                <div className="preference-options">
                  {preferences.map(pref => (
                    <label 
                      key={pref.value} 
                      className={`preference-option ${formData.preference === pref.value ? 'selected' : ''}`}
                    >
                      <input
                        type="radio"
                        name="preference"
                        value={pref.value}
                        checked={formData.preference === pref.value}
                        onChange={handleChange}
                      />
                      <span className="pref-icon">{pref.icon}</span>
                      <span className="pref-label">{pref.label}</span>
                      <span className="pref-desc">{pref.desc}</span>
                    </label>
                  ))}
                </div>
              </div>
            </>
          )}

          {error && <div className="error-message">{error}</div>}

          <button type="submit" className="submit-btn" disabled={loading}>
            {loading ? (
              <span className="btn-loading">
                <span className="spinner"></span>
                Please wait...
              </span>
            ) : (
              isLogin ? '🔐 Sign In' : '🚀 Create Account'
            )}
          </button>
        </form>

        <div className="login-footer">
          <p>
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button 
              type="button" 
              className="link-btn"
              onClick={() => setIsLogin(!isLogin)}
            >
              {isLogin ? 'Create one now' : 'Sign in here'}
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}
