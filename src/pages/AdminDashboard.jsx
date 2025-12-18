import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import VideoUpload from '../components/admin/VideoUpload'
import VideoManager from '../components/admin/VideoManager'
import UserAnalytics from '../components/admin/UserAnalytics'
import FeatureManager from '../components/admin/FeatureManager'
import CategoryManager from '../components/admin/CategoryManager'

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('videos')
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [adminCredentials, setAdminCredentials] = useState({ username: '', password: '' })
  const navigate = useNavigate()

  // Simple admin authentication (in real app, use proper auth)
  const handleLogin = (e) => {
    e.preventDefault()
    if (adminCredentials.username === 'admin' && adminCredentials.password === 'admin123') {
      setIsAuthenticated(true)
      localStorage.setItem('adminAuth', 'true')
    } else {
      alert('Invalid credentials. Use username: admin, password: admin123')
    }
  }

  useEffect(() => {
    // Check if admin is already logged in
    const authStatus = localStorage.getItem('adminAuth')
    if (authStatus === 'true') {
      setIsAuthenticated(true)
    }
  }, [])

  const handleLogout = () => {
    setIsAuthenticated(false)
    localStorage.removeItem('adminAuth')
    navigate('/')
  }

  if (!isAuthenticated) {
    return (
      <div className="container" style={{ paddingTop: 'var(--spacing-8)' }}>
        <div style={{
          maxWidth: '400px',
          margin: '0 auto',
          backgroundColor: 'var(--background-secondary)',
          padding: 'var(--spacing-8)',
          borderRadius: '12px',
          border: '2px solid var(--border-color)'
        }}>
          <h1 style={{
            fontSize: 'var(--font-size-2xl)',
            marginBottom: 'var(--spacing-6)',
            textAlign: 'center',
            color: 'var(--primary-color)'
          }}>
            Admin Login
          </h1>
          
          <form onSubmit={handleLogin}>
            <div style={{ marginBottom: 'var(--spacing-4)' }}>
              <label style={{
                display: 'block',
                fontSize: 'var(--font-size-base)',
                fontWeight: '500',
                marginBottom: 'var(--spacing-2)'
              }}>
                Username
              </label>
              <input
                type="text"
                value={adminCredentials.username}
                onChange={(e) => setAdminCredentials({...adminCredentials, username: e.target.value})}
                style={{
                  width: '100%',
                  padding: 'var(--spacing-3)',
                  fontSize: 'var(--font-size-base)',
                  border: '2px solid var(--border-color)',
                  borderRadius: '6px',
                  backgroundColor: 'var(--background-primary)'
                }}
                required
              />
            </div>
            
            <div style={{ marginBottom: 'var(--spacing-6)' }}>
              <label style={{
                display: 'block',
                fontSize: 'var(--font-size-base)',
                fontWeight: '500',
                marginBottom: 'var(--spacing-2)'
              }}>
                Password
              </label>
              <input
                type="password"
                value={adminCredentials.password}
                onChange={(e) => setAdminCredentials({...adminCredentials, password: e.target.value})}
                style={{
                  width: '100%',
                  padding: 'var(--spacing-3)',
                  fontSize: 'var(--font-size-base)',
                  border: '2px solid var(--border-color)',
                  borderRadius: '6px',
                  backgroundColor: 'var(--background-primary)'
                }}
                required
              />
            </div>
            
            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', fontSize: 'var(--font-size-lg)' }}
            >
              Login to Admin Dashboard
            </button>
          </form>
          
          <div style={{
            marginTop: 'var(--spacing-4)',
            padding: 'var(--spacing-3)',
            backgroundColor: 'var(--background-primary)',
            borderRadius: '6px',
            fontSize: 'var(--font-size-sm)',
            color: 'var(--text-secondary)'
          }}>
            <strong>Demo Credentials:</strong><br />
            Username: admin<br />
            Password: admin123
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container" style={{ paddingTop: 'var(--spacing-6)' }}>
      {/* Admin Header */}
      <header style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 'var(--spacing-6)',
        padding: 'var(--spacing-4)',
        backgroundColor: 'var(--background-secondary)',
        borderRadius: '8px',
        border: '2px solid var(--border-color)'
      }}>
        <h1 style={{
          fontSize: 'var(--font-size-2xl)',
          color: 'var(--primary-color)',
          margin: 0
        }}>
          🛠️ Admin Dashboard
        </h1>
        
        <div style={{ display: 'flex', gap: 'var(--spacing-3)', alignItems: 'center' }}>
          <span style={{ color: 'var(--text-secondary)' }}>Welcome, Admin</span>
          <button
            onClick={handleLogout}
            className="btn btn-secondary"
          >
            Logout
          </button>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav style={{
        display: 'flex',
        gap: 'var(--spacing-2)',
        marginBottom: 'var(--spacing-6)',
        borderBottom: '2px solid var(--border-color)',
        flexWrap: 'wrap'
      }}>
        {[
          { id: 'videos', label: '📹 Video Management' },
          { id: 'upload', label: '⬆️ Upload Content' },
          { id: 'categories', label: '📁 Categories' },
          { id: 'features', label: '⚙️ Feature Management' },
          { id: 'analytics', label: '📊 User Analytics' }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`btn ${activeTab === tab.id ? 'btn-primary' : 'btn-secondary'}`}
            style={{
              padding: 'var(--spacing-3) var(--spacing-4)',
              fontSize: 'var(--font-size-base)',
              borderRadius: '8px 8px 0 0'
            }}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {/* Tab Content */}
      <main style={{
        backgroundColor: 'var(--background-secondary)',
        borderRadius: '12px',
        padding: 'var(--spacing-6)',
        border: '2px solid var(--border-color)',
        minHeight: '500px'
      }}>
        {activeTab === 'videos' && <VideoManager />}
        {activeTab === 'upload' && <VideoUpload />}
        {activeTab === 'categories' && <CategoryManager />}
        {activeTab === 'features' && <FeatureManager />}
        {activeTab === 'analytics' && <UserAnalytics />}
      </main>
    </div>
  )
}

export default AdminDashboard