import React, { useState, useEffect } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { useAccessibility } from '../contexts/AccessibilityContext'
import VideoPlayer from '../components/VideoPlayer'
import InteractiveContent from '../components/InteractiveContent'
import QuizComponent from '../components/QuizComponent'
import { fetchCategories, getCategoryLabel } from '../utils/categories'
import './LearningModule.css'

const LearningModule = ({ currentUser }) => {
  const { moduleId } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const subcategoryFilter = searchParams.get('subcategory')
  const { preferences, speakText, announceToScreenReader } = useAccessibility()
  const [currentSection, setCurrentSection] = useState(0)
  const [moduleData, setModuleData] = useState(null)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const loadModuleData = async () => {
      const categories = await fetchCategories()
      const category = categories.find(cat => cat.id === moduleId)
      
      const module = category 
        ? { title: category.label, description: category.description || `Videos in ${category.label}`, sections: [] }
        : { title: moduleId.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()), description: `Videos in this category`, sections: [] }

      try {
        const response = await fetch('http://localhost/blind%20student/api/get-videos.php')
        const result = await response.json()
        
        let adminVideos = []
        if (result.success) {
          adminVideos = result.videos.filter(video => {
            if (video.status !== 'active') return false
            const videoCategories = video.categoriesArray || [video.category]
            const belongsToCategory = videoCategories.includes(moduleId) || video.category === moduleId
            
            if (subcategoryFilter) {
              const normalizedFilter = subcategoryFilter.toLowerCase().replace(/-/g, ' ').trim()
              const normalizedVideoSubcat = (video.subcategory || '').toLowerCase().replace(/-/g, ' ').trim()
              return belongsToCategory && normalizedVideoSubcat === normalizedFilter
            }
            return belongsToCategory
          })
        }

        const enhancedModule = {
          ...module,
          sections: adminVideos.map(video => ({
            type: 'video',
            title: video.title,
            content: {
              videoId: video.id,
              title: video.title,
              url: video.file_path ? `http://localhost/blind%20student/${video.file_path}` : video.url,
              subtitles: video.subtitles || video.description,
              subtitleUrl: video.subtitle_url || null,
              audioDescription: video.audio_description
            }
          }))
        }

        setModuleData(enhancedModule)
        
        if (enhancedModule.sections.length > 0) {
          const announcement = `Starting ${enhancedModule.title}. This module has ${enhancedModule.sections.length} sections.`
          announceToScreenReader(announcement)
          if (preferences.voiceEnabled) setTimeout(() => speakText(announcement), 1000)
        }
      } catch (error) {
        console.error('Error loading module data:', error)
        setModuleData({ ...module, sections: [] })
      }
    }

    loadModuleData()

    const handleVideoDataChange = (event) => {
      const { action, category } = event.detail
      if (category === moduleId || action === 'upload') loadModuleData()
    }

    window.addEventListener('videoDataChanged', handleVideoDataChange)
    return () => window.removeEventListener('videoDataChanged', handleVideoDataChange)
  }, [moduleId, navigate, preferences.voiceEnabled, subcategoryFilter])

  useEffect(() => {
    const handleVoiceCommand = (event) => {
      const { action, sectionIndex, searchTerm } = event.detail
      
      switch (action) {
        case 'nextTopic': goToNextSection(); break
        case 'previousTopic': goToPreviousSection(); break
        case 'goToSection':
          if (moduleData && sectionIndex >= 0 && sectionIndex < moduleData.sections.length) {
            setCurrentSection(sectionIndex)
            updateProgress(sectionIndex)
            speakText(`Opening ${moduleData.sections[sectionIndex].title}`)
          }
          break
        case 'goToVideoByName':
          if (moduleData && searchTerm) {
            const foundIndex = moduleData.sections.findIndex(s => s.title.toLowerCase().includes(searchTerm.toLowerCase()))
            if (foundIndex !== -1) {
              setCurrentSection(foundIndex)
              updateProgress(foundIndex)
              speakText(`Opening ${moduleData.sections[foundIndex].title}`)
            }
          }
          break
      }
    }

    window.addEventListener('voiceCommand', handleVoiceCommand)
    return () => window.removeEventListener('voiceCommand', handleVoiceCommand)
  }, [currentSection, moduleData, speakText])

  const goToNextSection = () => {
    if (moduleData && currentSection < moduleData.sections.length - 1) {
      const nextSection = currentSection + 1
      setCurrentSection(nextSection)
      updateProgress(nextSection)
      speakText(`Next section: ${moduleData.sections[nextSection].title}`)
    } else {
      speakText('Congratulations! You have completed this module.')
    }
  }

  const goToPreviousSection = () => {
    if (currentSection > 0) {
      const prevSection = currentSection - 1
      setCurrentSection(prevSection)
      speakText(`Previous section: ${moduleData.sections[prevSection].title}`)
    }
  }

  const updateProgress = (sectionIndex) => {
    if (moduleData) setProgress(((sectionIndex + 1) / moduleData.sections.length) * 100)
  }

  if (!moduleData) {
    return (
      <div className="learning-module-loading">
        <div className="loading-spinner"></div>
        <p>Loading module...</p>
      </div>
    )
  }

  if (moduleData.sections.length === 0) {
    return (
      <div className="learning-module">
        <div className="module-header">
          <button onClick={() => navigate('/')} className="back-btn">
            <span>←</span> Back to Home
          </button>
          <h1 className="module-title">{moduleData.title}</h1>
        </div>
        <div className="empty-state">
          <div className="empty-icon">📹</div>
          <h3>No Videos Available</h3>
          <p>No videos have been uploaded for this category yet.</p>
        </div>
      </div>
    )
  }

  const currentSectionData = moduleData.sections[currentSection]

  return (
    <div className="learning-module">
      {/* Header */}
      <header className="module-header">
        <button onClick={() => navigate('/')} className="back-btn">
          <span>←</span> Back to Modules
        </button>
        
        <div className="module-info">
          <h1 className="module-title">
            {subcategoryFilter 
              ? `📂 ${subcategoryFilter.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}`
              : moduleData.title
            }
          </h1>
          {subcategoryFilter && (
            <span className="module-category">in {moduleData.title}</span>
          )}
          <span className="video-count">
            {moduleData.sections.length} video{moduleData.sections.length !== 1 ? 's' : ''} in this {subcategoryFilter ? 'subcategory' : 'module'}
          </span>
        </div>

        {/* Progress */}
        <div className="progress-section">
          <div className="progress-bar" role="progressbar" aria-valuenow={progress}>
            <div className="progress-fill" style={{ width: `${progress}%` }}></div>
          </div>
          <span className="progress-text">
            Section {currentSection + 1} of {moduleData.sections.length}
          </span>
        </div>
      </header>

      {/* Current Section Title */}
      <div className="section-header">
        <h2 className="section-title">{currentSectionData.title}</h2>
      </div>

      {/* Main Content */}
      <main className="module-content">
        {currentSectionData.type === 'video' && (
          <VideoPlayer 
            key={`video-${currentSection}-${currentSectionData.content.videoId}`}
            content={currentSectionData.content}
            userPreferences={preferences}
            currentUserType={currentUser?.type}
          />
        )}
        {currentSectionData.type === 'interactive' && (
          <InteractiveContent content={currentSectionData.content} userPreferences={preferences} />
        )}
        {currentSectionData.type === 'quiz' && (
          <QuizComponent content={currentSectionData.content} onAnswer={() => {}} userPreferences={preferences} />
        )}
      </main>

      {/* Navigation */}
      <nav className="module-navigation">
        <button
          onClick={goToPreviousSection}
          disabled={currentSection === 0}
          className={`nav-btn prev-btn ${currentSection === 0 ? 'disabled' : ''}`}
        >
          <span className="nav-icon">←</span>
          Previous Section
        </button>

        <div className="section-dots">
          {moduleData.sections.map((section, index) => (
            <button
              key={index}
              onClick={() => { setCurrentSection(index); updateProgress(index); }}
              className={`dot ${index === currentSection ? 'active' : ''} ${index < currentSection ? 'completed' : ''}`}
              aria-label={`Go to section ${index + 1}: ${section.title}`}
              title={section.title}
            />
          ))}
        </div>

        <button onClick={goToNextSection} className="nav-btn next-btn">
          {currentSection === moduleData.sections.length - 1 ? 'Complete Module' : 'Next Section'}
          <span className="nav-icon">→</span>
        </button>
      </nav>
    </div>
  )
}

export default LearningModule
