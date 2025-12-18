import React, { useState, useEffect } from 'react'

const FeatureManager = () => {
  const [features, setFeatures] = useState({
    visualSupport: {
      id: 'visualSupport',
      name: 'Visual Support',
      description: 'Voice-guided navigation, audio descriptions, and screen reader optimization',
      icon: '👁️',
      enabled: true
    },
    hearingSupport: {
      id: 'hearingSupport',
      name: 'Hearing Support',
      description: 'Subtitles, visual indicators, and rich visual learning materials',
      icon: '👂',
      enabled: true
    },
    aiTutorSupport: {
      id: 'aiTutorSupport',
      name: 'AI Tutor Support',
      description: 'Human-like AI tutor, structured routines, and calm learning environment',
      icon: '🤖',
      enabled: true
    },
    standardLearning: {
      id: 'standardLearning',
      name: 'Standard Learning',
      description: 'Traditional learning experience with accessibility options available',
      icon: '📚',
      enabled: true
    }
  })

  const [changeLog, setChangeLog] = useState([])

  useEffect(() => {
    // Load feature settings from localStorage
    const savedFeatures = localStorage.getItem('adminFeatureSettings')
    if (savedFeatures) {
      setFeatures(JSON.parse(savedFeatures))
    }

    // Load change log
    const savedChangeLog = localStorage.getItem('adminFeatureChangeLog')
    if (savedChangeLog) {
      setChangeLog(JSON.parse(savedChangeLog))
    }
  }, [])

  const toggleFeature = (featureId) => {
    const updatedFeatures = {
      ...features,
      [featureId]: {
        ...features[featureId],
        enabled: !features[featureId].enabled
      }
    }

    setFeatures(updatedFeatures)
    localStorage.setItem('adminFeatureSettings', JSON.stringify(updatedFeatures))

    // Add to change log
    const logEntry = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      action: updatedFeatures[featureId].enabled ? 'enabled' : 'disabled',
      feature: features[featureId].name,
      admin: 'Admin User'
    }

    const updatedChangeLog = [logEntry, ...changeLog.slice(0, 9)] // Keep last 10 entries
    setChangeLog(updatedChangeLog)
    localStorage.setItem('adminFeatureChangeLog', JSON.stringify(updatedChangeLog))
  }

  const toggleAllFeatures = (enable) => {
    const updatedFeatures = Object.keys(features).reduce((acc, key) => {
      acc[key] = {
        ...features[key],
        enabled: enable
      }
      return acc
    }, {})

    setFeatures(updatedFeatures)
    localStorage.setItem('adminFeatureSettings', JSON.stringify(updatedFeatures))

    // Add bulk change to log
    const logEntry = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      action: enable ? 'bulk_enabled' : 'bulk_disabled',
      feature: 'All Features',
      admin: 'Admin User'
    }

    const updatedChangeLog = [logEntry, ...changeLog.slice(0, 9)]
    setChangeLog(updatedChangeLog)
    localStorage.setItem('adminFeatureChangeLog', JSON.stringify(updatedChangeLog))
  }

  const formatTimestamp = (timestamp) => {
    return new Date(timestamp).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const enabledCount = Object.values(features).filter(f => f.enabled).length
  const totalCount = Object.values(features).length

  return (
    <div>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 'var(--spacing-6)'
      }}>
        <h2 style={{
          fontSize: 'var(--font-size-xl)',
          color: 'var(--primary-color)',
          margin: 0
        }}>
          Feature Management
        </h2>
        
        <div style={{
          display: 'flex',
          gap: 'var(--spacing-3)',
          alignItems: 'center'
        }}>
          <span style={{
            padding: 'var(--spacing-2) var(--spacing-3)',
            backgroundColor: enabledCount === totalCount ? 'var(--success-color)' : 'var(--primary-color)',
            color: 'white',
            borderRadius: '6px',
            fontSize: 'var(--font-size-sm)'
          }}>
            {enabledCount}/{totalCount} Features Active
          </span>
          
          <button
            onClick={() => toggleAllFeatures(true)}
            className="btn btn-primary"
            style={{ fontSize: 'var(--font-size-sm)' }}
          >
            Enable All
          </button>
          
          <button
            onClick={() => toggleAllFeatures(false)}
            className="btn btn-secondary"
            style={{ fontSize: 'var(--font-size-sm)' }}
          >
            Disable All
          </button>
        </div>
      </div>

      {/* Feature Cards */}
      <div style={{
        display: 'grid',
        gap: 'var(--spacing-4)',
        gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
        marginBottom: 'var(--spacing-6)'
      }}>
        {Object.values(features).map((feature) => (
          <div
            key={feature.id}
            style={{
              backgroundColor: 'var(--background-primary)',
              border: `2px solid ${feature.enabled ? 'var(--success-color)' : 'var(--error-color)'}`,
              borderRadius: '12px',
              padding: 'var(--spacing-4)',
              position: 'relative',
              transition: 'all 0.3s ease'
            }}
          >
            {/* Status Badge */}
            <div style={{
              position: 'absolute',
              top: 'var(--spacing-2)',
              right: 'var(--spacing-2)',
              padding: 'var(--spacing-1) var(--spacing-2)',
              backgroundColor: feature.enabled ? 'var(--success-color)' : 'var(--error-color)',
              color: 'white',
              borderRadius: '4px',
              fontSize: 'var(--font-size-xs)',
              fontWeight: '600'
            }}>
              {feature.enabled ? 'ACTIVE' : 'DISABLED'}
            </div>

            {/* Feature Icon and Info */}
            <div style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 'var(--spacing-3)',
              marginBottom: 'var(--spacing-4)'
            }}>
              <div style={{
                fontSize: '2.5rem',
                opacity: feature.enabled ? 1 : 0.5
              }}>
                {feature.icon}
              </div>
              
              <div style={{ flex: 1 }}>
                <h3 style={{
                  fontSize: 'var(--font-size-lg)',
                  marginBottom: 'var(--spacing-2)',
                  color: feature.enabled ? 'var(--primary-color)' : 'var(--text-secondary)'
                }}>
                  {feature.name}
                </h3>
                
                <p style={{
                  fontSize: 'var(--font-size-sm)',
                  color: 'var(--text-secondary)',
                  lineHeight: '1.4',
                  margin: 0
                }}>
                  {feature.description}
                </p>
              </div>
            </div>

            {/* Toggle Controls */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <div style={{
                fontSize: 'var(--font-size-sm)',
                color: feature.enabled ? 'var(--success-color)' : 'var(--error-color)',
                fontWeight: '600'
              }}>
                {feature.enabled ? '✅ Available to Users' : '🚫 Coming Soon Message'}
              </div>
              
              <button
                onClick={() => toggleFeature(feature.id)}
                className={`btn ${feature.enabled ? 'btn-secondary' : 'btn-primary'}`}
                style={{
                  fontSize: 'var(--font-size-sm)',
                  padding: 'var(--spacing-2) var(--spacing-3)'
                }}
              >
                {feature.enabled ? '🔴 Disable' : '🟢 Enable'}
              </button>
            </div>

            {/* User Impact Warning */}
            {!feature.enabled && (
              <div style={{
                marginTop: 'var(--spacing-3)',
                padding: 'var(--spacing-2)',
                backgroundColor: 'var(--error-color)',
                color: 'white',
                borderRadius: '4px',
                fontSize: 'var(--font-size-xs)',
                textAlign: 'center'
              }}>
                ⚠️ Users will see "Coming Soon" when clicking this option
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Change Log */}
      <div style={{
        backgroundColor: 'var(--background-primary)',
        border: '2px solid var(--border-color)',
        borderRadius: '8px',
        padding: 'var(--spacing-4)'
      }}>
        <h3 style={{
          fontSize: 'var(--font-size-lg)',
          marginBottom: 'var(--spacing-4)',
          color: 'var(--primary-color)'
        }}>
          📋 Recent Feature Changes
        </h3>
        
        {changeLog.length > 0 ? (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--spacing-2)'
          }}>
            {changeLog.map((entry) => (
              <div
                key={entry.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: 'var(--spacing-2)',
                  backgroundColor: 'var(--background-secondary)',
                  borderRadius: '4px',
                  borderLeft: `4px solid ${
                    entry.action.includes('enabled') ? 'var(--success-color)' : 'var(--error-color)'
                  }`
                }}
              >
                <div>
                  <span style={{
                    fontSize: 'var(--font-size-sm)',
                    fontWeight: '500'
                  }}>
                    {entry.admin} {entry.action.replace('_', ' ')} "{entry.feature}"
                  </span>
                </div>
                <span style={{
                  fontSize: 'var(--font-size-xs)',
                  color: 'var(--text-secondary)'
                }}>
                  {formatTimestamp(entry.timestamp)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div style={{
            textAlign: 'center',
            color: 'var(--text-secondary)',
            fontSize: 'var(--font-size-sm)',
            padding: 'var(--spacing-4)'
          }}>
            No feature changes recorded yet
          </div>
        )}
      </div>

      {/* Impact Summary */}
      <div style={{
        marginTop: 'var(--spacing-4)',
        padding: 'var(--spacing-4)',
        backgroundColor: 'var(--background-secondary)',
        borderRadius: '8px',
        border: '1px solid var(--border-color)'
      }}>
        <h4 style={{
          fontSize: 'var(--font-size-base)',
          marginBottom: 'var(--spacing-2)',
          color: 'var(--primary-color)'
        }}>
          💡 How Feature Management Works
        </h4>
        <ul style={{
          fontSize: 'var(--font-size-sm)',
          color: 'var(--text-secondary)',
          lineHeight: '1.6',
          paddingLeft: 'var(--spacing-4)'
        }}>
          <li><strong>Enabled Features:</strong> Users can select and use these learning preferences normally</li>
          <li><strong>Disabled Features:</strong> Users see "Coming Soon" message when clicking these options</li>
          <li><strong>Real-time Effect:</strong> Changes apply immediately to the user interface</li>
          <li><strong>Change Tracking:</strong> All feature toggles are logged with timestamps</li>
        </ul>
      </div>
    </div>
  )
}

export default FeatureManager