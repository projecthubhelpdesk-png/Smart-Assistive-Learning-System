/**
 * Admin Analytics Dashboard
 * Shows user statistics and activity
 */

import React, { useState, useEffect } from 'react'
import './AdminAnalytics.css'

const API_BASE = 'http://localhost/blind%20student/api'

export default function AdminAnalytics() {
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedUser, setSelectedUser] = useState(null)
  const [userDetails, setUserDetails] = useState(null)

  useEffect(() => {
    fetchAnalytics()
    // Refresh every 30 seconds
    const interval = setInterval(fetchAnalytics, 30000)
    return () => clearInterval(interval)
  }, [])

  const fetchAnalytics = async () => {
    try {
      const response = await fetch(`${API_BASE}/analytics.php?action=get_admin_analytics`)
      const data = await response.json()
      
      if (data.success) {
        setAnalytics(data.analytics)
      } else {
        setError(data.error)
      }
    } catch (err) {
      setError('Failed to load analytics')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const fetchUserDetails = async (userId) => {
    try {
      const response = await fetch(`${API_BASE}/analytics.php?action=get_user_activity&user_id=${userId}`)
      const data = await response.json()
      
      if (data.success) {
        setUserDetails(data)
        setSelectedUser(userId)
      }
    } catch (err) {
      console.error('Failed to load user details:', err)
    }
  }

  const formatTime = (seconds) => {
    if (!seconds) return '0m'
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    if (hours > 0) return `${hours}h ${minutes}m`
    return `${minutes}m`
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Never'
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (loading) {
    return (
      <div className="admin-analytics loading">
        <div className="spinner"></div>
        <p>Loading analytics...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="admin-analytics error">
        <p>❌ {error}</p>
        <button onClick={fetchAnalytics}>Retry</button>
      </div>
    )
  }

  return (
    <div className="admin-analytics">
      <h1>📊 User Analytics Dashboard</h1>
      
      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-icon">👥</span>
          <div className="stat-content">
            <span className="stat-value">{analytics.total_users}</span>
            <span className="stat-label">Total Users</span>
          </div>
        </div>
        
        <div className="stat-card">
          <span className="stat-icon">🟢</span>
          <div className="stat-content">
            <span className="stat-value">{analytics.active_users}</span>
            <span className="stat-label">Active (7 days)</span>
          </div>
        </div>
        
        <div className="stat-card">
          <span className="stat-icon">🆕</span>
          <div className="stat-content">
            <span className="stat-value">{analytics.new_users_week}</span>
            <span className="stat-label">New This Week</span>
          </div>
        </div>
        
        <div className="stat-card">
          <span className="stat-icon">⏱️</span>
          <div className="stat-content">
            <span className="stat-value">{formatTime(analytics.total_watch_time)}</span>
            <span className="stat-label">Total Watch Time</span>
          </div>
        </div>
        
        <div className="stat-card">
          <span className="stat-icon">▶️</span>
          <div className="stat-content">
            <span className="stat-value">{analytics.videos_watched_today}</span>
            <span className="stat-label">Videos Today</span>
          </div>
        </div>
      </div>

      {/* Users by Preference */}
      <div className="section">
        <h2>👤 Users by Preference</h2>
        <div className="preference-bars">
          {analytics.users_by_preference.map(pref => (
            <div key={pref.preference} className="preference-bar">
              <span className="pref-label">
                {pref.preference === 'blind' && '👁️ Visual Support'}
                {pref.preference === 'deaf' && '👂 Hearing Support'}
                {pref.preference === 'autism' && '🧩 Autism Friendly'}
                {pref.preference === 'general' && '👤 General'}
              </span>
              <div className="bar-container">
                <div 
                  className="bar-fill"
                  style={{ width: `${(pref.count / analytics.total_users) * 100}%` }}
                ></div>
              </div>
              <span className="pref-count">{pref.count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="section">
        <h2>📋 Recent Activity</h2>
        <div className="activity-list">
          {analytics.recent_activity.slice(0, 10).map((activity, idx) => (
            <div key={idx} className="activity-item">
              <span className="activity-icon">
                {activity.action === 'login' && '🔑'}
                {activity.action === 'logout' && '🚪'}
                {activity.action === 'register' && '✨'}
                {activity.action === 'video_start' && '▶️'}
                {activity.action === 'video_complete' && '✅'}
              </span>
              <div className="activity-content">
                <span className="activity-user">{activity.name}</span>
                <span className="activity-action">{activity.action}</span>
                <span className="activity-details">{activity.details}</span>
              </div>
              <span className="activity-time">{formatDate(activity.created_at)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Users List */}
      <div className="section">
        <h2>👥 All Users</h2>
        <div className="users-table-container">
          <table className="users-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Preference</th>
                <th>Videos</th>
                <th>Watch Time</th>
                <th>Last Login</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {analytics.users_list.map(user => (
                <tr key={user.id}>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td>
                    <span className={`preference-badge ${user.preference}`}>
                      {user.preference}
                    </span>
                  </td>
                  <td>{user.videos_watched}</td>
                  <td>{formatTime(user.total_watch_time)}</td>
                  <td>{formatDate(user.last_login)}</td>
                  <td>
                    <button 
                      className="view-btn"
                      onClick={() => fetchUserDetails(user.id)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Details Modal */}
      {selectedUser && userDetails && (
        <div className="modal-overlay" onClick={() => setSelectedUser(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedUser(null)}>×</button>
            
            <h2>👤 {userDetails.user.name}</h2>
            <p className="user-email">{userDetails.user.email}</p>
            <p className="user-pref">Preference: {userDetails.user.preference}</p>
            <p className="user-joined">Joined: {formatDate(userDetails.user.created_at)}</p>
            
            <h3>📺 Watch History</h3>
            {userDetails.watch_history.length > 0 ? (
              <ul className="watch-history">
                {userDetails.watch_history.map((item, idx) => (
                  <li key={idx}>
                    <span className="video-title">{item.video_title}</span>
                    <span className="watch-time">{formatTime(item.watch_time)}</span>
                    {item.completed && <span className="completed-badge">✅ Completed</span>}
                  </li>
                ))}
              </ul>
            ) : (
              <p>No videos watched yet</p>
            )}
            
            <h3>📋 Activity Log</h3>
            <ul className="activity-log">
              {userDetails.activity_log.slice(0, 10).map((log, idx) => (
                <li key={idx}>
                  <span className="log-action">{log.action}</span>
                  <span className="log-details">{log.details}</span>
                  <span className="log-time">{formatDate(log.created_at)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
