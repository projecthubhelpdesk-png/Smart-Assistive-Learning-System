import React, { useState } from 'react'

const AdminLogin = ({ onLogin }) => {
  const [credentials, setCredentials] = useState({ username: '', password: '' })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000))

    const success = onLogin(credentials)
    
    if (!success) {
      setError('Invalid credentials. Please try again.')
      setIsLoading(false)
    }
  }

  const handleInputChange = (field, value) => {
    setCredentials(prev => ({
      ...prev,
      [field]: value
    }))
    if (error) setError('') // Clear error when user types
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: 'var(--spacing-4)'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '400px',
        backgroundColor: 'white',
        borderRadius: '16px',
        padding: 'var(--spacing-8)',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
      }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 'var(--spacing-6)' }}>
          <div style={{
            width: '80px',
            height: '80px',
            backgroundColor: 'var(--primary-color)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto var(--spacing-4)',
            fontSize: '2rem'
          }}>
            🛠️
          </div>
          <h1 style={{
            fontSize: 'var(--font-size-2xl)',
            fontWeight: 'bold',
            color: '#1f2937',
            marginBottom: 'var(--spacing-2)'
          }}>
            Admin Portal
          </h1>
          <p style={{
            color: '#6b7280',
            fontSize: 'var(--font-size-base)'
          }}>
            Sign in to access the admin dashboard
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit}>
          {error && (
            <div style={{
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#dc2626',
              padding: 'var(--spacing-3)',
              borderRadius: '8px',
              marginBottom: 'var(--spacing-4)',
              fontSize: 'var(--font-size-sm)',
              textAlign: 'center'
            }}>
              {error}
            </div>
          )}

          <div style={{ marginBottom: 'var(--spacing-4)' }}>
            <label style={{
              display: 'block',
              fontSize: 'var(--font-size-sm)',
              fontWeight: '600',
              color: '#374151',
              marginBottom: 'var(--spacing-2)'
            }}>
              Username
            </label>
            <input
              type="text"
              value={credentials.username}
              onChange={(e) => handleInputChange('username', e.target.value)}
              placeholder="Enter your username"
              disabled={isLoading}
              style={{
                width: '100%',
                padding: 'var(--spacing-3)',
                fontSize: 'var(--font-size-base)',
                border: '2px solid #d1d5db',
                borderRadius: '8px',
                backgroundColor: isLoading ? '#f9fafb' : 'white',
                transition: 'border-color 0.2s ease',
                outline: 'none'
              }}
              onFocus={(e) => e.target.style.borderColor = 'var(--primary-color)'}
              onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
              required
            />
          </div>

          <div style={{ marginBottom: 'var(--spacing-6)' }}>
            <label style={{
              display: 'block',
              fontSize: 'var(--font-size-sm)',
              fontWeight: '600',
              color: '#374151',
              marginBottom: 'var(--spacing-2)'
            }}>
              Password
            </label>
            <input
              type="password"
              value={credentials.password}
              onChange={(e) => handleInputChange('password', e.target.value)}
              placeholder="Enter your password"
              disabled={isLoading}
              style={{
                width: '100%',
                padding: 'var(--spacing-3)',
                fontSize: 'var(--font-size-base)',
                border: '2px solid #d1d5db',
                borderRadius: '8px',
                backgroundColor: isLoading ? '#f9fafb' : 'white',
                transition: 'border-color 0.2s ease',
                outline: 'none'
              }}
              onFocus={(e) => e.target.style.borderColor = 'var(--primary-color)'}
              onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
              required
            />
          </div>

          <button
            type="submit"
            disabled={isLoading || !credentials.username || !credentials.password}
            style={{
              width: '100%',
              padding: 'var(--spacing-3)',
              fontSize: 'var(--font-size-base)',
              fontWeight: '600',
              color: 'white',
              backgroundColor: isLoading ? '#9ca3af' : 'var(--primary-color)',
              border: 'none',
              borderRadius: '8px',
              cursor: isLoading ? 'not-allowed' : 'pointer',
              transition: 'background-color 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 'var(--spacing-2)'
            }}
          >
            {isLoading ? (
              <>
                <div style={{
                  width: '16px',
                  height: '16px',
                  border: '2px solid transparent',
                  borderTop: '2px solid white',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite'
                }} />
                Signing in...
              </>
            ) : (
              <>
                🔐 Sign In
              </>
            )}
          </button>
        </form>

        {/* Demo Credentials */}
        <div style={{
          marginTop: 'var(--spacing-6)',
          padding: 'var(--spacing-4)',
          backgroundColor: '#f3f4f6',
          borderRadius: '8px',
          border: '1px solid #e5e7eb'
        }}>
          <h3 style={{
            fontSize: 'var(--font-size-sm)',
            fontWeight: '600',
            color: '#374151',
            marginBottom: 'var(--spacing-2)'
          }}>
            Demo Credentials
          </h3>
          <div style={{
            fontSize: 'var(--font-size-sm)',
            color: '#6b7280',
            lineHeight: '1.5'
          }}>
            <div><strong>Username:</strong> admin</div>
            <div><strong>Password:</strong> admin123</div>
          </div>
        </div>

        {/* Footer */}
        <div style={{
          marginTop: 'var(--spacing-6)',
          textAlign: 'center',
          fontSize: 'var(--font-size-xs)',
          color: '#9ca3af'
        }}>
          Inclusive Learning Platform - Admin Portal v1.0
        </div>
      </div>

      {/* CSS Animation */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}

export default AdminLogin