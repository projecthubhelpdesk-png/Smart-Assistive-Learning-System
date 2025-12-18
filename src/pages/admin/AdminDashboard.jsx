import React, { useState } from 'react'
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom'
import VideoUpload from '../../components/admin/VideoUpload'
import VideoManager from '../../components/admin/VideoManager'
import UserAnalytics from '../../components/admin/UserAnalytics'
import FeatureManager from '../../components/admin/FeatureManager'

const AdminDashboard = () => {
  const navigate = useNavigate()
  const location = useLocation()
  
  const getCurrentTab = () => {
    const path = location.pathname
    if (path.includes('videos')) return 'videos'
    if (path.includes('upload')) return 'upload'
    if (path.includes('features')) return 'features'
    if (path.includes('analytics')) return 'analytics'
    return 'overview'
  }

  const navigateToTab = (tabId) => {
    navigate(`/admin/dashboard/${tabId}`)
  }

  const tabs = [
    { id: 'overview', label: '📊 Overview', icon: '📊' },
    { id: 'videos', label: '📹 Video Management', icon: '📹' },
    { id: 'upload', label: '⬆️ Upload Content', icon: '⬆️' },
    { id: 'features', label: '⚙️ Feature Management', icon: '⚙️' },
    { id: 'analytics', label: '📈 User Analytics', icon: '📈' }
  ]

  return (
    <div style={{ 
      minHeight: 'calc(100vh - 80px)',
      backgroundColor: '#f8fafc'
    }}>
      {/* Navigation Tabs */}
      <nav style={{
        backgroundColor: 'white',
        borderBottom: '1px solid #e5e7eb',
        padding: '0 var(--spacing-6)',
        position: 'sticky',
        top: '0',
        zIndex: 10
      }}>
        <div style={{
          maxWidth: '1400px',
          margin: '0 auto',
          display: 'flex',
          gap: 'var(--spacing-1)'
        }}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => navigateToTab(tab.id)}
              style={{
                padding: 'var(--spacing-3) var(--spacing-4)',
                fontSize: 'var(--font-size-sm)',
                fontWeight: '500',
                border: 'none',
                backgroundColor: 'transparent',
                color: getCurrentTab() === tab.id ? 'var(--primary-color)' : '#6b7280',
                borderBottom: getCurrentTab() === tab.id ? '2px solid var(--primary-color)' : '2px solid transparent',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                whiteSpace: 'nowrap'
              }}
              onMouseEnter={(e) => {
                if (getCurrentTab() !== tab.id) {
                  e.target.style.color = '#374151'
                  e.target.style.backgroundColor = '#f9fafb'
                }
              }}
              onMouseLeave={(e) => {
                if (getCurrentTab() !== tab.id) {
                  e.target.style.color = '#6b7280'
                  e.target.style.backgroundColor = 'transparent'
                }
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </nav>

      {/* Main Content */}
      <main style={{
        maxWidth: '1400px',
        margin: '0 auto',
        padding: 'var(--spacing-6)'
      }}>
        <Routes>
          <Route path="/" element={<DashboardOverview />} />
          <Route path="/overview" element={<DashboardOverview />} />
          <Route path="/videos" element={<VideoManager />} />
          <Route path="/upload" element={<VideoUpload />} />
          <Route path="/features" element={<FeatureManager />} />
          <Route path="/analytics" element={<UserAnalytics />} />
        </Routes>
      </main>
    </div>
  )
}

// Dashboard Overview Component
const DashboardOverview = () => {
  const navigate = useNavigate()

  const quickStats = [
    { label: 'Total Videos', value: '24', change: '+3 this week', color: '#3b82f6' },
    { label: 'Active Users', value: '1,247', change: '+89 today', color: '#10b981' },
    { label: 'Features Active', value: '4/4', change: 'All enabled', color: '#8b5cf6' },
    { label: 'Total Views', value: '15.2K', change: '+1.2K today', color: '#f59e0b' }
  ]

  const quickActions = [
    { 
      title: 'Upload New Video', 
      description: 'Add educational content for students',
      icon: '⬆️',
      action: () => navigate('/admin/dashboard/upload'),
      color: '#3b82f6'
    },
    { 
      title: 'Manage Features', 
      description: 'Enable or disable learning preferences',
      icon: '⚙️',
      action: () => navigate('/admin/dashboard/features'),
      color: '#8b5cf6'
    },
    { 
      title: 'View Analytics', 
      description: 'Check user engagement and statistics',
      icon: '📈',
      action: () => navigate('/admin/dashboard/analytics'),
      color: '#10b981'
    },
    { 
      title: 'Manage Videos', 
      description: 'Edit, delete, or organize video content',
      icon: '📹',
      action: () => navigate('/admin/dashboard/videos'),
      color: '#f59e0b'
    }
  ]

  return (
    <div>
      <div style={{
        marginBottom: 'var(--spacing-8)'
      }}>
        <h1 style={{
          fontSize: 'var(--font-size-3xl)',
          fontWeight: 'bold',
          color: '#1f2937',
          marginBottom: 'var(--spacing-2)'
        }}>
          Welcome back, Admin! 👋
        </h1>
        <p style={{
          fontSize: 'var(--font-size-lg)',
          color: '#6b7280'
        }}>
          Here's what's happening with your inclusive learning platform today.
        </p>
      </div>

      {/* Quick Stats */}
      <div style={{
        display: 'grid',
        gap: 'var(--spacing-6)',
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
        marginBottom: 'var(--spacing-8)'
      }}>
        {quickStats.map((stat, index) => (
          <div
            key={index}
            className="admin-card"
            style={{
              padding: 'var(--spacing-6)',
              borderLeft: `4px solid ${stat.color}`
            }}
          >
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              marginBottom: 'var(--spacing-3)'
            }}>
              <div>
                <div style={{
                  fontSize: 'var(--font-size-sm)',
                  color: '#6b7280',
                  marginBottom: 'var(--spacing-1)'
                }}>
                  {stat.label}
                </div>
                <div style={{
                  fontSize: 'var(--font-size-3xl)',
                  fontWeight: 'bold',
                  color: '#1f2937'
                }}>
                  {stat.value}
                </div>
              </div>
            </div>
            <div style={{
              fontSize: 'var(--font-size-sm)',
              color: stat.color,
              fontWeight: '500'
            }}>
              {stat.change}
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div style={{ marginBottom: 'var(--spacing-8)' }}>
        <h2 style={{
          fontSize: 'var(--font-size-xl)',
          fontWeight: 'bold',
          color: '#1f2937',
          marginBottom: 'var(--spacing-4)'
        }}>
          Quick Actions
        </h2>
        
        <div style={{
          display: 'grid',
          gap: 'var(--spacing-4)',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))'
        }}>
          {quickActions.map((action, index) => (
            <button
              key={index}
              onClick={action.action}
              className="admin-card"
              style={{
                padding: 'var(--spacing-6)',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.2s ease',
                backgroundColor: 'white'
              }}
              onMouseEnter={(e) => {
                e.target.style.transform = 'translateY(-2px)'
                e.target.style.boxShadow = '0 8px 25px rgba(0, 0, 0, 0.1)'
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = 'translateY(0)'
                e.target.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.05)'
              }}
            >
              <div style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 'var(--spacing-4)'
              }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  backgroundColor: `${action.color}20`,
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.5rem',
                  flexShrink: 0
                }}>
                  {action.icon}
                </div>
                <div>
                  <h3 style={{
                    fontSize: 'var(--font-size-lg)',
                    fontWeight: '600',
                    color: '#1f2937',
                    marginBottom: 'var(--spacing-1)'
                  }}>
                    {action.title}
                  </h3>
                  <p style={{
                    fontSize: 'var(--font-size-sm)',
                    color: '#6b7280',
                    margin: 0
                  }}>
                    {action.description}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="admin-card" style={{ padding: 'var(--spacing-6)' }}>
        <h2 style={{
          fontSize: 'var(--font-size-xl)',
          fontWeight: 'bold',
          color: '#1f2937',
          marginBottom: 'var(--spacing-4)'
        }}>
          Recent Activity
        </h2>
        
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--spacing-3)'
        }}>
          {[
            { action: 'New video uploaded', detail: 'Introduction to Plant Biology', time: '2 hours ago', type: 'upload' },
            { action: 'Feature disabled', detail: 'AI Tutor Support temporarily disabled', time: '4 hours ago', type: 'feature' },
            { action: 'User milestone', detail: '1,000+ active users reached', time: '1 day ago', type: 'milestone' },
            { action: 'Video updated', detail: 'Math Fundamentals - improved subtitles', time: '2 days ago', type: 'update' }
          ].map((activity, index) => (
            <div
              key={index}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--spacing-3)',
                padding: 'var(--spacing-3)',
                backgroundColor: '#f9fafb',
                borderRadius: '8px'
              }}
            >
              <div style={{
                width: '8px',
                height: '8px',
                backgroundColor: activity.type === 'upload' ? '#10b981' : 
                                activity.type === 'feature' ? '#f59e0b' :
                                activity.type === 'milestone' ? '#8b5cf6' : '#3b82f6',
                borderRadius: '50%'
              }} />
              <div style={{ flex: 1 }}>
                <div style={{
                  fontSize: 'var(--font-size-sm)',
                  fontWeight: '500',
                  color: '#1f2937'
                }}>
                  {activity.action}
                </div>
                <div style={{
                  fontSize: 'var(--font-size-xs)',
                  color: '#6b7280'
                }}>
                  {activity.detail}
                </div>
              </div>
              <div style={{
                fontSize: 'var(--font-size-xs)',
                color: '#9ca3af'
              }}>
                {activity.time}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default AdminDashboard