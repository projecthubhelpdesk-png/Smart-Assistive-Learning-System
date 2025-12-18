/**
 * Authentication Context
 * Manages user login state and session
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'

const AuthContext = createContext(null)

const API_BASE = 'http://localhost/blind%20student/api'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(localStorage.getItem('auth_token'))
  const [loading, setLoading] = useState(true)

  // Check session on mount
  useEffect(() => {
    const checkSession = async () => {
      const savedToken = localStorage.getItem('auth_token')
      if (savedToken) {
        try {
          const response = await fetch(`${API_BASE}/users.php?action=check&token=${savedToken}`)
          const data = await response.json()
          
          if (data.success) {
            setUser(data.user)
            setToken(savedToken)
          } else {
            // Invalid session, clear storage
            localStorage.removeItem('auth_token')
            localStorage.removeItem('user')
            setToken(null)
          }
        } catch (error) {
          console.error('Session check failed:', error)
        }
      }
      setLoading(false)
    }

    checkSession()
  }, [])

  const login = useCallback((userData, authToken) => {
    setUser(userData)
    setToken(authToken)
    localStorage.setItem('auth_token', authToken)
    localStorage.setItem('user', JSON.stringify(userData))
  }, [])

  const logout = useCallback(async () => {
    if (token) {
      try {
        await fetch(`${API_BASE}/users.php?action=logout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token })
        })
      } catch (error) {
        console.error('Logout error:', error)
      }
    }
    
    setUser(null)
    setToken(null)
    localStorage.removeItem('auth_token')
    localStorage.removeItem('user')
  }, [token])

  // Track video watch time
  const trackWatchTime = useCallback(async (videoId, watchTime) => {
    if (!token) return
    
    try {
      await fetch(`${API_BASE}/analytics.php?action=track_watch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, video_id: videoId, watch_time: watchTime })
      })
    } catch (error) {
      console.error('Track watch time error:', error)
    }
  }, [token])

  // Track video start
  const trackVideoStart = useCallback(async (videoId) => {
    if (!token) return
    
    try {
      await fetch(`${API_BASE}/analytics.php?action=track_video_start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, video_id: videoId })
      })
    } catch (error) {
      console.error('Track video start error:', error)
    }
  }, [token])

  // Track video complete
  const trackVideoComplete = useCallback(async (videoId) => {
    if (!token) return
    
    try {
      await fetch(`${API_BASE}/analytics.php?action=track_video_complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, video_id: videoId })
      })
    } catch (error) {
      console.error('Track video complete error:', error)
    }
  }, [token])

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!user,
    login,
    logout,
    trackWatchTime,
    trackVideoStart,
    trackVideoComplete
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export default AuthContext
