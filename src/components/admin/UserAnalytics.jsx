import React, { useState, useEffect } from 'react'

const API_BASE = 'http://localhost/blind%20student/api'

const UserAnalytics = () => {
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
        setError(null)
      } else {
        setError(data.error || 'Failed to load analytics')
      }
    } catch (err) {
      setError('Failed to connect to analytics API')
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

  const getPreferenceIcon = (pref) => {
    switch (pref) {
      case 'blind': return '👁️'
      case 'deaf': return '👂'
      case 'autism': return '🧩'
      default: return '👤'
    }
  }

  const getPreferenceLabel = (pref) => {
    switch (pref) {
      case 'blind': return 'Visual Support'
      case 'deaf': return 'Hearing Support'
      case 'autism': return 'Autism Friendly'
      default: return 'General'
    }
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '60px' }}>
        <div style={{
          width: '40px',
          height: '40px',
          border: '4px solid #e5e7eb',
          borderTopColor: '#2563eb',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
          margin: '0 auto 20px'
        }}></div>
        <p>Loading analytics...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    )
  }

  if (error || !analytics) {
    return (
      <div style={{ textAlign: 'center', padding: '60px' }}>
        <p style={{ color: '#dc2626', marginBottom: '16px' }}>❌ {error || 'No data available'}</p>
        <p style={{ color: '#6b7280', marginBottom: '16px' }}>
          Make sure to run the database setup first:
          <br />
          <code style={{ background: '#f3f4f6', padding: '4px 8px', borderRadius: '4px' }}>
            http://localhost/blind%20student/api/setup-users.php
          </code>
        </p>
        <button 
          onClick={fetchAnalytics}
          style={{
            padding: '10px 20px',
            background: '#2563eb',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer'
          }}
        >
          Retry
        </button>
      </div>
    )
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '24px', color: '#1f2937', margin: 0 }}>
          📊 User Analytics Dashboard
        </h2>
        <button 
          onClick={fetchAnalytics}
          style={{
            padding: '8px 16px',
            background: '#f3f4f6',
            border: '1px solid #e5e7eb',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '14px'
          }}
        >
          🔄 Refresh
        </button>
      </div>

      {/* Stats Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '16px',
        marginBottom: '32px'
      }}>
        <StatCard icon="👥" value={analytics.total_users} label="Total Users" color="#2563eb" />
        <StatCard icon="🟢" value={analytics.active_users} label="Active (7 days)" color="#059669" />
        <StatCard icon="🆕" value={analytics.new_users_week} label="New This Week" color="#7c3aed" />
        <StatCard icon="⏱️" value={formatTime(analytics.total_watch_time)} label="Total Watch Time" color="#0891b2" />
        <StatCard icon="▶️" value={analytics.videos_watched_today} label="Videos Today" color="#ea580c" />
      </div>

      {/* Users by Preference */}
      <div style={{
        background: 'white',
        border: '1px solid #e5e7eb',
        borderRadius: '12px',
        padding: '20px',
        marginBottom: '24px'
      }}>
        <h3 style={{ fontSize: '16px', marginBottom: '16px', color: '#374151' }}>
          👤 Users by Preference
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {analytics.users_by_preference?.map(pref => (
            <div key={pref.preference} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ width: '140px', fontSize: '14px' }}>
                {getPreferenceIcon(pref.preference)} {getPreferenceLabel(pref.preference)}
              </span>
              <div style={{ flex: 1, height: '24px', background: '#e5e7eb', borderRadius: '12px', overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  width: `${(pref.count / analytics.total_users) * 100}%`,
                  background: 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
                  borderRadius: '12px',
                  minWidth: '20px'
                }}></div>
              </div>
              <span style={{ width: '40px', textAlign: 'right', fontWeight: '600' }}>{pref.count}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
        {/* Recent Activity */}
        <div style={{
          background: 'white',
          border: '1px solid #e5e7eb',
          borderRadius: '12px',
          padding: '20px'
        }}>
          <h3 style={{ fontSize: '16px', marginBottom: '16px', color: '#374151' }}>
            📋 Recent Activity
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '300px', overflowY: 'auto' }}>
            {analytics.recent_activity?.slice(0, 10).map((activity, idx) => (
              <div key={idx} style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '10px',
                background: '#f9fafb',
                borderRadius: '8px'
              }}>
                <span style={{ fontSize: '18px' }}>
                  {activity.action === 'login' && '🔑'}
                  {activity.action === 'logout' && '🚪'}
                  {activity.action === 'register' && '✨'}
                  {activity.action === 'video_start' && '▶️'}
                  {activity.action === 'video_complete' && '✅'}
                </span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: '500', fontSize: '13px' }}>{activity.name}</div>
                  <div style={{ fontSize: '12px', color: '#6b7280' }}>{activity.details || activity.action}</div>
                </div>
                <span style={{ fontSize: '11px', color: '#9ca3af' }}>{formatDate(activity.created_at)}</span>
              </div>
            ))}
            {(!analytics.recent_activity || analytics.recent_activity.length === 0) && (
              <p style={{ color: '#6b7280', textAlign: 'center', padding: '20px' }}>No recent activity</p>
            )}
          </div>
        </div>

        {/* Top Videos */}
        <div style={{
          background: 'white',
          border: '1px solid #e5e7eb',
          borderRadius: '12px',
          padding: '20px'
        }}>
          <h3 style={{ fontSize: '16px', marginBottom: '16px', color: '#374151' }}>
            📈 Top Videos
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {analytics.top_videos?.slice(0, 5).map((video, idx) => (
              <div key={idx} style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px',
                background: '#f9fafb',
                borderRadius: '8px'
              }}>
                <div>
                  <div style={{ fontWeight: '500', fontSize: '13px' }}>{video.title}</div>
                  <div style={{ fontSize: '12px', color: '#6b7280' }}>{video.unique_viewers} unique viewers</div>
                </div>
                <span style={{ fontWeight: '600', color: '#2563eb' }}>{video.views} views</span>
              </div>
            ))}
            {(!analytics.top_videos || analytics.top_videos.length === 0) && (
              <p style={{ color: '#6b7280', textAlign: 'center', padding: '20px' }}>No video data</p>
            )}
          </div>
        </div>
      </div>

      {/* Users List */}
      <div style={{
        background: 'white',
        border: '1px solid #e5e7eb',
        borderRadius: '12px',
        padding: '20px'
      }}>
        <h3 style={{ fontSize: '16px', marginBottom: '16px', color: '#374151' }}>
          👥 All Users
        </h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                <th style={{ padding: '12px', textAlign: 'left', fontSize: '13px', color: '#6b7280' }}>Name</th>
                <th style={{ padding: '12px', textAlign: 'left', fontSize: '13px', color: '#6b7280' }}>Email</th>
                <th style={{ padding: '12px', textAlign: 'left', fontSize: '13px', color: '#6b7280' }}>Preference</th>
                <th style={{ padding: '12px', textAlign: 'left', fontSize: '13px', color: '#6b7280' }}>Videos</th>
                <th style={{ padding: '12px', textAlign: 'left', fontSize: '13px', color: '#6b7280' }}>Watch Time</th>
                <th style={{ padding: '12px', textAlign: 'left', fontSize: '13px', color: '#6b7280' }}>Last Login</th>
                <th style={{ padding: '12px', textAlign: 'left', fontSize: '13px', color: '#6b7280' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {analytics.users_list?.map(user => (
                <tr key={user.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                  <td style={{ padding: '12px', fontSize: '14px' }}>{user.name}</td>
                  <td style={{ padding: '12px', fontSize: '14px', color: '#6b7280' }}>{user.email}</td>
                  <td style={{ padding: '12px' }}>
                    <span style={{
                      display: 'inline-block',
                      padding: '4px 8px',
                      borderRadius: '4px',
                      fontSize: '12px',
                      background: user.preference === 'blind' ? '#dbeafe' :
                                 user.preference === 'deaf' ? '#fef3c7' :
                                 user.preference === 'autism' ? '#d1fae5' : '#e5e7eb',
                      color: user.preference === 'blind' ? '#1d4ed8' :
                             user.preference === 'deaf' ? '#92400e' :
                             user.preference === 'autism' ? '#065f46' : '#374151'
                    }}>
                      {getPreferenceIcon(user.preference)} {user.preference}
                    </span>
                  </td>
                  <td style={{ padding: '12px', fontSize: '14px' }}>{user.videos_watched}</td>
                  <td style={{ padding: '12px', fontSize: '14px' }}>{formatTime(user.total_watch_time)}</td>
                  <td style={{ padding: '12px', fontSize: '13px', color: '#6b7280' }}>{formatDate(user.last_login)}</td>
                  <td style={{ padding: '12px' }}>
                    <button
                      onClick={() => fetchUserDetails(user.id)}
                      style={{
                        padding: '6px 12px',
                        background: '#2563eb',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        fontSize: '12px',
                        cursor: 'pointer'
                      }}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {(!analytics.users_list || analytics.users_list.length === 0) && (
            <p style={{ color: '#6b7280', textAlign: 'center', padding: '40px' }}>
              No users registered yet. Users will appear here after they sign up.
            </p>
          )}
        </div>
      </div>

      {/* User Details Modal */}
      {selectedUser && userDetails && (
        <div 
          onClick={() => setSelectedUser(null)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}
        >
          <div 
            onClick={e => e.stopPropagation()}
            style={{
              background: 'white',
              borderRadius: '16px',
              padding: '24px',
              maxWidth: '600px',
              width: '90%',
              maxHeight: '80vh',
              overflowY: 'auto'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '20px' }}>
              <div>
                <h2 style={{ margin: '0 0 4px 0' }}>👤 {userDetails.user.name}</h2>
                <p style={{ margin: 0, color: '#6b7280' }}>{userDetails.user.email}</p>
              </div>
              <button 
                onClick={() => setSelectedUser(null)}
                style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer' }}
              >
                ×
              </button>
            </div>
            
            <div style={{ display: 'flex', gap: '16px', marginBottom: '20px' }}>
              <span style={{
                padding: '4px 12px',
                background: '#f3f4f6',
                borderRadius: '20px',
                fontSize: '13px'
              }}>
                {getPreferenceIcon(userDetails.user.preference)} {getPreferenceLabel(userDetails.user.preference)}
              </span>
              <span style={{ fontSize: '13px', color: '#6b7280' }}>
                Joined: {formatDate(userDetails.user.created_at)}
              </span>
            </div>

            <h3 style={{ fontSize: '14px', marginBottom: '12px' }}>📺 Watch History</h3>
            {userDetails.watch_history?.length > 0 ? (
              <div style={{ marginBottom: '20px' }}>
                {userDetails.watch_history.map((item, idx) => (
                  <div key={idx} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '10px',
                    background: '#f9fafb',
                    borderRadius: '6px',
                    marginBottom: '8px'
                  }}>
                    <span>{item.video_title}</span>
                    <span style={{ color: '#6b7280' }}>
                      {formatTime(item.watch_time)}
                      {item.completed && ' ✅'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: '#6b7280', marginBottom: '20px' }}>No videos watched yet</p>
            )}

            <h3 style={{ fontSize: '14px', marginBottom: '12px' }}>📋 Activity Log</h3>
            {userDetails.activity_log?.slice(0, 10).map((log, idx) => (
              <div key={idx} style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '8px',
                borderBottom: '1px solid #e5e7eb',
                fontSize: '13px'
              }}>
                <span>{log.action}: {log.details}</span>
                <span style={{ color: '#9ca3af' }}>{formatDate(log.created_at)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// Stat Card Component
const StatCard = ({ icon, value, label, color }) => (
  <div style={{
    background: 'white',
    border: '1px solid #e5e7eb',
    borderRadius: '12px',
    padding: '20px',
    display: 'flex',
    alignItems: 'center',
    gap: '16px'
  }}>
    <span style={{ fontSize: '28px' }}>{icon}</span>
    <div>
      <div style={{ fontSize: '24px', fontWeight: '700', color }}>{value}</div>
      <div style={{ fontSize: '13px', color: '#6b7280' }}>{label}</div>
    </div>
  </div>
)

export default UserAnalytics
