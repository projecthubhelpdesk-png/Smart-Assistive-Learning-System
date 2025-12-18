import React, { useState, useRef, useEffect } from 'react'
import { useAccessibility } from '../contexts/AccessibilityContext'
import VideoControls from './VideoControls'
import AccessibleVideoPlayer from './AccessibleVideoPlayer'

const VideoPlayer = ({ content, userPreferences, currentUserType }) => {
  // Use AccessibleVideoPlayer for hearing support users
  const isHearingSupport = currentUserType === 'hearing-impairment' || userPreferences.subtitlesEnabled
  const [isPlaying, setIsPlaying] = useState(false)
  const [showSubtitles, setShowSubtitles] = useState(userPreferences.subtitlesEnabled)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(1)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [videoData, setVideoData] = useState(null)
  const videoRef = useRef(null)
  const { speakText, announceToScreenReader } = useAccessibility()

  // Load video data - only from database/content, no sample videos
  useEffect(() => {
    const loadVideoData = async () => {
      console.log('VideoPlayer loading data for:', content)
      
      // Reset video state when content changes
      setCurrentTime(0)
      setIsPlaying(false)
      
      // Only use video if URL is provided in content
      if (content.url) {
        console.log('Using video URL from content:', content.url)
        setVideoData({
          url: content.url,
          title: content.title || 'Video',
          duration: content.duration || 300,
          subtitles: content.subtitles || '',
          audioDescription: content.audioDescription || ''
        })
      } else {
        // No video URL provided - set to null to show "No video" message
        console.log('No video URL provided')
        setVideoData(null)
      }
    }
    loadVideoData()
  }, [content])

  // Reset video when videoData changes
  useEffect(() => {
    if (videoRef.current && videoData) {
      videoRef.current.currentTime = 0
      videoRef.current.pause()
      setCurrentTime(0)
      setIsPlaying(false)
    }
  }, [videoData])

  // Listen for voice command to change playback rate
  useEffect(() => {
    const handlePlaybackRateChange = (event) => {
      const { rate } = event.detail
      if (videoRef.current && rate) {
        videoRef.current.playbackRate = rate
        setPlaybackRate(rate)
        announceToScreenReader(`Video playback speed set to ${rate}x`)
      }
    }

    window.addEventListener('videoPlaybackRateChange', handlePlaybackRateChange)
    
    return () => {
      window.removeEventListener('videoPlaybackRateChange', handlePlaybackRateChange)
    }
  }, [])

  useEffect(() => {
    // Auto-describe video content for visually impaired users
    if (userPreferences.voiceEnabled && videoData?.audioDescription) {
      setTimeout(() => {
        speakText(`Video: ${videoData.title}. ${videoData.audioDescription}`)
      }, 1000)
    }
  }, [videoData, userPreferences.voiceEnabled])

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause()
        announceToScreenReader('Video paused')
      } else {
        videoRef.current.play()
        announceToScreenReader('Video playing')
      }
      setIsPlaying(!isPlaying)
    }
  }

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime)
    }
  }

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration)
    }
  }

  const formatTime = (time) => {
    const minutes = Math.floor(time / 60)
    const seconds = Math.floor(time % 60)
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }

  const handleSeek = (newTime) => {
    if (videoRef.current) {
      videoRef.current.currentTime = newTime
      setCurrentTime(newTime)
      announceToScreenReader(`Seeking to ${formatTime(newTime)}`)
    }
  }

  const handleVolumeChange = (newVolume) => {
    if (videoRef.current) {
      videoRef.current.volume = newVolume
      setVolume(newVolume)
      announceToScreenReader(`Volume set to ${Math.round(newVolume * 100)}%`)
    }
  }

  const handlePlaybackRateChange = (newRate) => {
    if (videoRef.current) {
      videoRef.current.playbackRate = newRate
      setPlaybackRate(newRate)
      announceToScreenReader(`Playback speed set to ${newRate}x`)
    }
  }

  // For hearing support users, use the enhanced AccessibleVideoPlayer
  if (isHearingSupport && videoData) {
    return (
      <AccessibleVideoPlayer
        videoUrl={videoData.url}
        videoId={content.videoId || 'video'}
        title={videoData.title}
        existingSubtitleUrl={content.subtitleUrl || null}
        userPreferences={{
          subtitleFontSize: 'large',
          subtitleColor: '#ffffff',
          subtitleBg: 'rgba(0, 0, 0, 0.8)'
        }}
        onSubtitlesGenerated={(subtitles) => {
          console.log('Subtitles generated:', subtitles)
        }}
      />
    )
  }

  return (
    <div style={{ width: '100%' }}>
      {/* Video container */}
      <div
        style={{
          position: 'relative',
          backgroundColor: '#000',
          borderRadius: '8px',
          overflow: 'hidden',
          marginBottom: 'var(--spacing-4)'
        }}
      >
        {/* Actual video element */}
        {videoData ? (
          <video
            ref={videoRef}
            style={{
              width: '100%',
              height: '400px',
              backgroundColor: '#000'
            }}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            aria-label={`Video: ${videoData.title}`}
            controls={false} // We'll use custom controls
          >
            <source src={videoData.url} type="video/mp4" />
            <track
              kind="captions"
              src="#"
              srcLang="en"
              label="English"
              default={showSubtitles}
            />
            Your browser does not support the video tag.
          </video>
        ) : (
          <div
            style={{
              width: '100%',
              height: '400px',
              backgroundColor: '#1a1a1a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              fontSize: 'var(--font-size-lg)'
            }}
          >
            Loading video...
          </div>
        )}

        {/* Subtitles overlay */}
        {showSubtitles && videoData && (
          <div
            style={{
              position: 'absolute',
              bottom: '60px',
              left: '50%',
              transform: 'translateX(-50%)',
              backgroundColor: 'rgba(0, 0, 0, 0.8)',
              color: 'white',
              padding: 'var(--spacing-2) var(--spacing-4)',
              borderRadius: '4px',
              fontSize: 'var(--font-size-base)',
              maxWidth: '80%',
              textAlign: 'center',
              zIndex: 10
            }}
            aria-live="polite"
          >
            {videoData.subtitles}
          </div>
        )}
        {/* Video controls */}
        <VideoControls
          isPlaying={isPlaying}
          currentTime={currentTime}
          duration={duration || (videoData?.duration || 300)}
          onPlayPause={togglePlay}
          onSeek={handleSeek}
          onVolumeChange={handleVolumeChange}
          volume={volume}
          playbackRate={playbackRate}
          onPlaybackRateChange={handlePlaybackRateChange}
          showSubtitles={showSubtitles}
          onToggleSubtitles={() => {
            setShowSubtitles(!showSubtitles)
            announceToScreenReader(showSubtitles ? 'Subtitles disabled' : 'Subtitles enabled')
          }}
          onAudioDescription={() => {
            if (videoData?.audioDescription) {
              speakText(videoData.audioDescription)
            }
          }}
          hasAudioDescription={!!(userPreferences.audioDescriptions && videoData?.audioDescription)}
        />
      </div>

      {/* Video transcript for accessibility */}
      {userPreferences.subtitlesEnabled && (
        <details style={{ marginTop: 'var(--spacing-4)' }}>
          <summary style={{ 
            fontSize: 'var(--font-size-lg)', 
            fontWeight: '500',
            cursor: 'pointer',
            padding: 'var(--spacing-2)',
            backgroundColor: 'var(--background-secondary)',
            borderRadius: '4px'
          }}>
            Video Transcript
          </summary>
          <div style={{ 
            padding: 'var(--spacing-4)',
            backgroundColor: 'var(--background-primary)',
            border: '1px solid var(--border-color)',
            borderRadius: '4px',
            marginTop: 'var(--spacing-2)'
          }}>
            <p>{videoData?.subtitles}</p>
            {videoData?.audioDescription && (
              <div style={{ marginTop: 'var(--spacing-3)' }}>
                <h4>Audio Description:</h4>
                <p style={{ fontStyle: 'italic', color: 'var(--text-secondary)' }}>
                  {videoData.audioDescription}
                </p>
              </div>
            )}
          </div>
        </details>
      )}
    </div>
  )
}

export default VideoPlayer