import React, { useState, useEffect } from 'react'
import VideoPlayer from './VideoPlayer'
import { useAccessibility } from '../contexts/AccessibilityContext'

const VideoShowcase = () => {
  const [selectedVideo, setSelectedVideo] = useState(null)
  const [videoList, setVideoList] = useState([])
  const { preferences, speakText } = useAccessibility()

  useEffect(() => {
    // Load videos ONLY from database
    const loadVideos = async () => {
      try {
        const response = await fetch('http://localhost/blind%20student/api/get-videos.php')
        const result = await response.json()
        
        if (result.success && result.videos.length > 0) {
          const dbVideos = result.videos
            .filter(video => video.status === 'active')
            .map(video => ({
              id: video.id,
              title: video.title,
              duration: parseInt(video.duration) * 60, // Convert minutes to seconds
              subtitles: video.subtitles || video.description,
              audioDescription: video.audio_description,
              url: video.file_path ? `http://localhost/blind%20student/${video.file_path}` : video.url
            }))
          
          setVideoList(dbVideos)
          
          if (dbVideos.length > 0) {
            setSelectedVideo(dbVideos[0].id)
          }
          console.log('Loaded videos from database:', dbVideos.length)
        } else {
          // No videos in database - show empty state
          setVideoList([])
          setSelectedVideo(null)
          console.log('No videos found in database')
        }
      } catch (error) {
        console.error('Failed to load videos from database:', error)
        setVideoList([])
        setSelectedVideo(null)
      }
    }
    loadVideos()

    // Listen for video data changes
    const handleVideoDataChange = () => {
      loadVideos()
    }
    window.addEventListener('videoDataChanged', handleVideoDataChange)
    
    return () => {
      window.removeEventListener('videoDataChanged', handleVideoDataChange)
    }
  }, [])

  const handleVideoSelect = (videoId) => {
    setSelectedVideo(videoId)
    const video = videoList.find(v => v.id === videoId)
    if (video && preferences.voiceEnabled) {
      speakText(`Selected video: ${video.title}`)
    }
  }

  return (
    <div style={{ padding: 'var(--spacing-6)' }}>
      <h2 style={{ 
        fontSize: 'var(--font-size-2xl)', 
        marginBottom: 'var(--spacing-6)',
        textAlign: 'center',
        color: 'var(--primary-color)'
      }}>
        Educational Videos
      </h2>

      {/* Video selection list */}
      {videoList.length > 1 && (
        <div style={{
          maxWidth: '800px',
          margin: '0 auto var(--spacing-6)',
          padding: 'var(--spacing-4)',
          backgroundColor: 'var(--background-primary)',
          borderRadius: '8px',
          border: '1px solid var(--border-color)'
        }}>
          <h3 style={{
            fontSize: 'var(--font-size-lg)',
            marginBottom: 'var(--spacing-3)',
            color: 'var(--primary-color)'
          }}>
            Available Videos
          </h3>
          <div style={{
            display: 'grid',
            gap: 'var(--spacing-2)',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))'
          }}>
            {videoList.map((video) => (
              <button
                key={video.id}
                onClick={() => handleVideoSelect(video.id)}
                style={{
                  padding: 'var(--spacing-3)',
                  textAlign: 'left',
                  backgroundColor: selectedVideo === video.id ? 'var(--primary-color)' : 'var(--background-secondary)',
                  color: selectedVideo === video.id ? 'white' : 'var(--text-primary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  if (selectedVideo !== video.id) {
                    e.target.style.backgroundColor = 'var(--background-secondary)'
                  }
                }}
                onMouseLeave={(e) => {
                  if (selectedVideo !== video.id) {
                    e.target.style.backgroundColor = 'var(--background-secondary)'
                  }
                }}
              >
                <div style={{ fontWeight: '500', marginBottom: 'var(--spacing-1)' }}>
                  {video.title}
                </div>
                <div style={{ 
                  fontSize: 'var(--font-size-sm)', 
                  opacity: 0.8,
                  display: 'flex',
                  justifyContent: 'space-between'
                }}>
                  <span>⏱️ {Math.floor(video.duration / 60)}:{(video.duration % 60).toString().padStart(2, '0')}</span>
                  {selectedVideo === video.id && <span>▶️ Playing</span>}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}



      {/* Selected video player */}
      {selectedVideo && videoList.length > 0 ? (
        <div style={{ 
          maxWidth: '800px', 
          margin: '0 auto',
          backgroundColor: 'var(--background-secondary)',
          borderRadius: '12px',
          padding: 'var(--spacing-4)',
          border: '2px solid var(--border-color)'
        }}>
          <VideoPlayer
            content={{
              videoId: selectedVideo,
              title: videoList.find(v => v.id === selectedVideo)?.title || 'Video',
              url: videoList.find(v => v.id === selectedVideo)?.url,
              subtitles: videoList.find(v => v.id === selectedVideo)?.subtitles,
              audioDescription: videoList.find(v => v.id === selectedVideo)?.audioDescription,
              duration: videoList.find(v => v.id === selectedVideo)?.duration
            }}
            userPreferences={preferences}
          />
        </div>
      ) : (
        <div style={{
          maxWidth: '600px',
          margin: '0 auto',
          backgroundColor: 'var(--background-secondary)',
          border: '2px dashed var(--border-color)',
          borderRadius: '12px',
          padding: 'var(--spacing-8)',
          textAlign: 'center',
          color: 'var(--text-secondary)'
        }}>
          <div style={{ fontSize: '4rem', marginBottom: 'var(--spacing-4)' }}>📹</div>
          <h3 style={{ 
            marginBottom: 'var(--spacing-2)', 
            color: 'var(--text-primary)',
            fontSize: 'var(--font-size-xl)'
          }}>
            No Videos Available
          </h3>
          <p style={{ margin: 0, lineHeight: '1.6' }}>
            No educational videos have been uploaded yet. Videos will appear here once added by the administrator.
          </p>
        </div>
      )}

      {/* Video information */}
      {selectedVideo && videoList.length > 0 && (
        <div style={{ 
          maxWidth: '800px', 
          margin: 'var(--spacing-6) auto 0',
          padding: 'var(--spacing-4)',
          backgroundColor: 'var(--background-primary)',
          borderRadius: '8px',
          border: '1px solid var(--border-color)'
        }}>
          {(() => {
            const video = videoList.find(v => v.id === selectedVideo)
            return video ? (
              <>
                <h3 style={{ 
                  fontSize: 'var(--font-size-lg)', 
                  marginBottom: 'var(--spacing-3)',
                  color: 'var(--primary-color)'
                }}>
                  About This Video
                </h3>
                <p style={{ 
                  marginBottom: 'var(--spacing-3)',
                  lineHeight: '1.6'
                }}>
                  <strong>Duration:</strong> {Math.floor(video.duration / 60)}:{(video.duration % 60).toString().padStart(2, '0')}
                </p>
                <p style={{ 
                  marginBottom: 'var(--spacing-3)',
                  lineHeight: '1.6'
                }}>
                  <strong>Description:</strong> {video.subtitles}
                </p>
                {video.audioDescription && (
                  <p style={{ 
                    fontStyle: 'italic',
                    color: 'var(--text-secondary)',
                    lineHeight: '1.6'
                  }}>
                    <strong>Audio Description:</strong> {video.audioDescription}
                  </p>
                )}
              </>
            ) : null
          })()}
        </div>
      )}
    </div>
  )
}

export default VideoShowcase