import React, { useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAccessibility } from '../contexts/AccessibilityContext'
import { fetchCategories, getCategoryLabel, getCategoryIcon } from '../utils/categories'
import './HomePage.css'

// Video Card Component
const VideoCard = ({ module, categories, userCategory }) => {
  const { preferences, speakText, announceToScreenReader } = useAccessibility()
  
  const navigationCategory = userCategory || module.category
  
  const buildUrl = () => {
    let url = `/learn/${navigationCategory}`
    if (module.subcategory) {
      const normalizedSubcat = module.subcategory.toLowerCase().replace(/\s+/g, '-').trim()
      url += `?subcategory=${encodeURIComponent(normalizedSubcat)}`
    }
    return url
  }

  // Get difficulty color
  const getDifficultyClass = () => {
    const diff = module.difficulty?.toLowerCase()
    if (diff === 'beginner') return 'beginner'
    if (diff === 'intermediate') return 'intermediate'
    if (diff === 'advanced') return 'advanced'
    return 'beginner'
  }
  
  return (
    <article className="video-card">
      <div className="video-card-thumbnail">
        <div className="play-icon">▶</div>
        <div className="video-duration-badge">{module.duration}</div>
      </div>
      <div className="video-card-content">
        <div className="video-card-header">
          <span className={`difficulty-badge ${getDifficultyClass()}`}>
            {module.difficulty}
          </span>
          {module.subcategory && (
            <span className="video-card-subcategory">
              {module.subcategory.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
            </span>
          )}
        </div>
        
        <h4 className="video-card-title">{module.title}</h4>
        <p className="video-card-description">{module.description}</p>
        
        <Link
          to={buildUrl()}
          className="watch-button"
          onClick={() => {
            announceToScreenReader(`Starting ${module.title} video`)
            if (preferences.voiceEnabled) {
              speakText(`Starting ${module.title}`)
            }
          }}
        >
          <span className="watch-icon">▶</span>
          Watch Now
        </Link>
      </div>
    </article>
  )
}

const HomePage = ({ setCurrentUser, currentUser }) => {
  const [userType, setUserType] = useState('')
  const [featureSettings, setFeatureSettings] = useState({})
  const { preferences, speakText, announceToScreenReader } = useAccessibility()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  useEffect(() => {
    // Load feature settings from admin
    const savedFeatures = localStorage.getItem('adminFeatureSettings')
    if (savedFeatures) {
      setFeatureSettings(JSON.parse(savedFeatures))
    } else {
      // Default all features enabled
      setFeatureSettings({
        visualSupport: { enabled: true },
        hearingSupport: { enabled: true },
        aiTutorSupport: { enabled: true },
        standardLearning: { enabled: true }
      })
    }

    // Auto-read page content for visually impaired users
    if (preferences.voiceEnabled) {
      const welcomeMessage = "Welcome to the Inclusive Learning Platform. Please select your learning preferences to get started."
      setTimeout(() => speakText(welcomeMessage), 1000)
    }
  }, [preferences.voiceEnabled])

  // Restore user preference from URL parameter on page load
  useEffect(() => {
    const preferenceFromUrl = searchParams.get('preference')
    if (preferenceFromUrl && !currentUser) {
      const validPreferences = ['visual-impairment', 'hearing-impairment', 'autism', 'general']
      if (validPreferences.includes(preferenceFromUrl)) {
        // Auto-setup user based on URL parameter
        const user = {
          name: 'Student',
          type: preferenceFromUrl,
          needsVoiceAssistant: preferenceFromUrl === 'visual-impairment',
          needsSubtitles: preferenceFromUrl === 'hearing-impairment'
        }
        setCurrentUser(user)
      }
    }
  }, [searchParams, currentUser, setCurrentUser])

  const handleUserSetup = (type) => {
    // Check if feature is enabled
    const featureMap = {
      'visual-impairment': 'visualSupport',
      'hearing-impairment': 'hearingSupport',
      'autism': 'aiTutorSupport',
      'general': 'standardLearning'
    }

    const featureKey = featureMap[type]
    if (featureSettings[featureKey] && !featureSettings[featureKey].enabled) {
      // Show coming soon message
      const featureNames = {
        'visual-impairment': 'Visual Support',
        'hearing-impairment': 'Hearing Support',
        'autism': 'AI Tutor Support',
        'general': 'Standard Learning'
      }
      
      const message = `${featureNames[type]} is coming soon! We're working hard to bring you this feature.`
      announceToScreenReader(message)
      speakText(message)
      
      // Show visual alert
      alert(`🚧 Coming Soon!\n\n${featureNames[type]} feature is currently under development. Please check back later!`)
      return
    }

    const user = {
      name: 'Student',
      type: type,
      needsVoiceAssistant: type === 'visual-impairment',
      needsSubtitles: type === 'hearing-impairment'
    }

    setCurrentUser(user)
    
    // Update URL with the selected preference
    navigate(`/?preference=${type}`, { replace: true })
    
    announceToScreenReader('Your learning preferences have been set up.')
    speakText('Your learning environment is now customized for you.')
  }

  const [learningModules, setLearningModules] = useState([])
  const [categories, setCategories] = useState([])

  // Load categories and videos from database
  useEffect(() => {
    const loadData = async () => {
      // Load categories
      const cats = await fetchCategories()
      setCategories(cats)

      // Load videos
      try {
        const response = await fetch('http://localhost/blind%20student/api/get-videos.php')
        const result = await response.json()
        
        if (result.success) {
          const dbVideos = result.videos
            .filter(video => video.status === 'active')
            .map(video => ({
              id: video.id,
              title: video.title,
              description: video.description,
              duration: `${video.duration} minutes`,
              difficulty: video.difficulty,
              type: 'uploaded',
              category: video.category,
              categories: video.categoriesArray || [video.category], // Support multiple categories
              subcategory: video.subcategory || '',
              url: video.file_path ? `http://localhost/blind%20student/${video.file_path}` : video.url
            }))
          console.log('Loaded videos from database for HomePage:', dbVideos.length)
          setLearningModules(dbVideos)
        } else {
          console.log('No videos in database')
          setLearningModules([])
        }
      } catch (error) {
        console.error('Failed to load videos from database:', error)
        setLearningModules([])
      }
    }

    loadData()

    // Listen for data changes
    const handleVideoDataChange = () => loadData()
    const handleCategoriesChanged = () => loadData()

    window.addEventListener('videoDataChanged', handleVideoDataChange)
    window.addEventListener('categoriesChanged', handleCategoriesChanged)
    
    return () => {
      window.removeEventListener('videoDataChanged', handleVideoDataChange)
      window.removeEventListener('categoriesChanged', handleCategoriesChanged)
    }
  }, [currentUser])

  // Map user preference to category
  const getUserCategory = () => {
    if (!currentUser) return null
    const mapping = {
      'visual-impairment': 'visual-support',
      'hearing-impairment': 'hearing-support',
      'autism': 'ai-tutor-support',
      'general': 'standard-learning'
    }
    return mapping[currentUser.type] || null
  }

  // Filter videos based on user's selected preference
  // Videos can belong to multiple categories, so check if userCategory is in the video's categories array
  const userCategory = getUserCategory()
  const filteredModules = userCategory 
    ? learningModules.filter(v => 
        v.categories?.includes(userCategory) || v.category === userCategory
      )
    : learningModules

  // Get unique categories that have videos (for filtered modules)
  const categoriesWithVideos = [...new Set(filteredModules.map(v => v.category))]

  return (
    <div className="home-page">
      {!currentUser && (
        <>
          {/* Hero Section */}
          <div className="hero-section">
            <h1 className="hero-title">Welcome to Inclusive Learning</h1>
            <p className="hero-subtitle">
              A personalized learning platform designed for students with different abilities and learning needs
            </p>
          </div>

          {/* Setup Section */}
          <div className="setup-section">
            <div className="setup-card">
              <h2 className="setup-title">Choose Your Learning Experience</h2>
              <p className="setup-subtitle">Select the option that best fits your learning needs</p>

              <div className="preference-grid">
                {/* Visual Support */}
                <button
                  onClick={() => handleUserSetup('visual-impairment')}
                  className={`preference-card ${featureSettings.visualSupport?.enabled === false ? 'disabled' : ''}`}
                  aria-describedby="visual-desc"
                >
                  {featureSettings.visualSupport?.enabled === false && (
                    <span className="coming-soon-badge">Coming Soon</span>
                  )}
                  <div className="card-icon visual">👁️</div>
                  <h3 className="card-title">Visual Support</h3>
                  <p id="visual-desc" className="card-description">
                    Voice-guided navigation, audio descriptions, and screen reader optimization
                  </p>
                </button>

                {/* Hearing Support */}
                <button
                  onClick={() => handleUserSetup('hearing-impairment')}
                  className={`preference-card ${featureSettings.hearingSupport?.enabled === false ? 'disabled' : ''}`}
                  aria-describedby="hearing-desc"
                >
                  {featureSettings.hearingSupport?.enabled === false && (
                    <span className="coming-soon-badge">Coming Soon</span>
                  )}
                  <div className="card-icon hearing">👂</div>
                  <h3 className="card-title">Hearing Support</h3>
                  <p id="hearing-desc" className="card-description">
                    Subtitles, visual indicators, and rich visual learning materials
                  </p>
                </button>

                {/* AI Tutor Support */}
                <button
                  onClick={() => handleUserSetup('autism')}
                  className={`preference-card ${featureSettings.aiTutorSupport?.enabled === false ? 'disabled' : ''}`}
                  aria-describedby="autism-desc"
                >
                  {featureSettings.aiTutorSupport?.enabled === false && (
                    <span className="coming-soon-badge">Coming Soon</span>
                  )}
                  <div className="card-icon autism">🤖</div>
                  <h3 className="card-title">AI Tutor Support</h3>
                  <p id="autism-desc" className="card-description">
                    Human-like AI tutor, structured routines, and calm learning environment
                  </p>
                </button>

                {/* Standard Learning */}
                <button
                  onClick={() => handleUserSetup('general')}
                  className={`preference-card ${featureSettings.standardLearning?.enabled === false ? 'disabled' : ''}`}
                  aria-describedby="general-desc"
                >
                  {featureSettings.standardLearning?.enabled === false && (
                    <span className="coming-soon-badge">Coming Soon</span>
                  )}
                  <div className="card-icon general">📚</div>
                  <h3 className="card-title">Standard Learning</h3>
                  <p id="general-desc" className="card-description">
                    Traditional learning experience with accessibility options available
                  </p>
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {currentUser && (
        <div className="feature-section">
          <button
            onClick={() => {
              setCurrentUser(null)
              navigate('/', { replace: true })
              announceToScreenReader('Returning to preference selection')
            }}
            className="back-button"
          >
            ← Back to Preferences
          </button>

          <div className="feature-header">
            <h2 className="feature-title">
              {userCategory ? getCategoryLabel(userCategory, categories) : 'Available Learning Modules'}
            </h2>
            <p className="feature-subtitle">
              {userCategory 
                ? `Videos optimized for ${getCategoryLabel(userCategory, categories).toLowerCase()}`
                : 'Choose a module to start your personalized learning journey'
              }
            </p>
          </div>

          {filteredModules.length > 0 ? (
            <div>
              {(() => {
                const subcategoryGroups = {}
                const noSubcategory = []
                
                filteredModules.forEach(video => {
                  const belongsToUserCategory = !userCategory || 
                    video.categories?.includes(userCategory) || 
                    video.category === userCategory
                  
                  if (!belongsToUserCategory) return
                  
                  if (video.subcategory) {
                    const groupKey = `${userCategory || video.category}_${video.subcategory}`
                    if (!subcategoryGroups[groupKey]) {
                      subcategoryGroups[groupKey] = {
                        subcategory: video.subcategory,
                        category: userCategory || video.category,
                        videos: []
                      }
                    }
                    subcategoryGroups[groupKey].videos.push(video)
                  } else {
                    noSubcategory.push(video)
                  }
                })

                return (
                  <>
                    {Object.entries(subcategoryGroups).map(([groupKey, group]) => (
                      <div key={groupKey} className="subcategory-section">
                        <div className="subcategory-header">
                          <span className="subcategory-title">
                            📂 {group.subcategory.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                          </span>
                          <span className="subcategory-count">
                            {group.videos.length} video{group.videos.length !== 1 ? 's' : ''}
                          </span>
                        </div>
                        
                        <div className="video-grid">
                          {group.videos.map((module) => (
                            <VideoCard key={module.id} module={module} categories={categories} userCategory={userCategory} />
                          ))}
                        </div>
                      </div>
                    ))}

                    {noSubcategory.length > 0 && (
                      <div className="subcategory-section">
                        {Object.keys(subcategoryGroups).length > 0 && (
                          <div className="subcategory-header">
                            <span className="subcategory-title">📹 Other Videos</span>
                          </div>
                        )}
                        <div className="video-grid">
                          {noSubcategory.map((module) => (
                            <VideoCard key={module.id} module={module} categories={categories} userCategory={userCategory} />
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )
              })()}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">📹</div>
              <h4 className="empty-state-title">No Videos Available</h4>
              <p className="empty-state-text">
                No videos have been uploaded yet. Videos will appear here once added by the administrator.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default HomePage