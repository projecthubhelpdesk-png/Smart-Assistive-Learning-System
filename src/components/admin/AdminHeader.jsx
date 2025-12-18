import React from 'react'
import { useLocation } from 'react-router-dom'

const AdminHeader = ({ onLogout }) => {
  const location = useLocation()
  
  const getPageTitle = () => {
    const path = location.pathname
    if (path.includes('videos')) return 'Video Management'
    if (path.includes('upload')) return 'Upload Content'
    if (path.includes('features')) return 'Feature Management'
    if (path.includes('analytics')) return 'User Analytics'
    return 'Dashboard'
  }

  const getCurrentTime = () => {
    return new Date().toLocaleString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <header className="admin-header" style={{
      padding: 'var(--spacing-4) var(--spacing-6)',
      borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
    }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        maxWidth: '1400px',
        margin: '0 auto'
      }}>
        {/* Left Section */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--spacing-3)'
          }}>
            <div style={{
              width: '40px',
              height: '40px',
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.5rem'
            }}>
              🛠️
            </div>
            <div>
              <h1 style={{
                fontSize: 'var(--font-size-xl)',
                fontWeight: 'bold',
                margin: 0,
                color: 'white'
              }}>
                Admin Portal
              </h1>
              <div style={{
                fontSize: 'var(--font-size-sm)',
                color: 'rgba(255, 255, 255, 0.8)',
                margin: 0
              }}>
                Inclusive Learning Platform
              </div>
            </div>
          </div>

          <div style={{
            height: '40px',
            width: '1px',
            backgroundColor: 'rgba(255, 255, 255, 0.2)'
          }} />

          <div>
            <div style={{
              fontSize: 'var(--font-size-lg)',
              fontWeight: '600',
              color: 'white',
              marginBottom: '2px'
            }}>
              {getPageTitle()}
            </div>
            <div style={{
              fontSize: 'var(--font-size-xs)',
              color: 'rgba(255, 255, 255, 0.7)'
            }}>
              {getCurrentTime()}
            </div>
          </div>
        </div>

        {/* Right Section */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--spacing-4)'
        }}>
          {/* Status Indicators */}
          <div style={{
            display: 'flex',
            gap: 'var(--spacing-3)',
            alignItems: 'center'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--spacing-1)',
              padding: 'var(--spacing-1) var(--spacing-2)',
              backgroundColor: 'rgba(34, 197, 94, 0.2)',
              borderRadius: '12px',
              fontSize: 'var(--font-size-xs)',
              color: '#22c55e'
            }}>
              <div style={{
                width: '6px',
                height: '6px',
                backgroundColor: '#22c55e',
                borderRadius: '50%'
              }} />
              System Online
            </div>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--spacing-1)',
              padding: 'var(--spacing-1) var(--spacing-2)',
              backgroundColor: 'rgba(59, 130, 246, 0.2)',
              borderRadius: '12px',
              fontSize: 'var(--font-size-xs)',
              color: '#3b82f6'
            }}>
              👥 89 Active Users
            </div>
          </div>

          {/* Admin Profile */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--spacing-3)',
            padding: 'var(--spacing-2)',
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
            borderRadius: '8px'
          }}>
            <div style={{
              width: '32px',
              height: '32px',
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 'var(--font-size-sm)'
            }}>
              👤
            </div>
            <div>
              <div style={{
                fontSize: 'var(--font-size-sm)',
                fontWeight: '600',
                color: 'white'
              }}>
                Admin User
              </div>
              <div style={{
                fontSize: 'var(--font-size-xs)',
                color: 'rgba(255, 255, 255, 0.7)'
              }}>
                Administrator
              </div>
            </div>
          </div>

          {/* Logout Button */}
          <button
            onClick={onLogout}
            style={{
              padding: 'var(--spacing-2) var(--spacing-3)',
              backgroundColor: 'rgba(239, 68, 68, 0.2)',
              color: '#ef4444',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: '6px',
              fontSize: 'var(--font-size-sm)',
              fontWeight: '500',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--spacing-1)'
            }}
            onMouseEnter={(e) => {
              e.target.style.backgroundColor = 'rgba(239, 68, 68, 0.3)'
            }}
            onMouseLeave={(e) => {
              e.target.style.backgroundColor = 'rgba(239, 68, 68, 0.2)'
            }}
          >
            🚪 Logout
          </button>
        </div>
      </div>
    </header>
  )
}

export default AdminHeader