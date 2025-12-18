import React from 'react'

const VideoControls = ({ 
  isPlaying, 
  currentTime, 
  duration, 
  onPlayPause, 
  onSeek, 
  onVolumeChange,
  volume = 1,
  showSubtitles,
  onToggleSubtitles,
  onAudioDescription,
  hasAudioDescription = false,
  playbackRate = 1,
  onPlaybackRateChange
}) => {
  
  const formatTime = (time) => {
    const minutes = Math.floor(time / 60)
    const seconds = Math.floor(time % 60)
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }

  const handleSeekClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const pos = (e.clientX - rect.left) / rect.width
    const newTime = pos * duration
    onSeek(newTime)
  }

  return (
    <div
      style={{
        backgroundColor: 'var(--background-primary)',
        padding: 'var(--spacing-3)',
        borderTop: '1px solid var(--border-color)'
      }}
    >
      {/* Progress bar */}
      <div
        onClick={handleSeekClick}
        style={{
          width: '100%',
          height: '6px',
          backgroundColor: 'var(--background-secondary)',
          borderRadius: '3px',
          marginBottom: 'var(--spacing-3)',
          cursor: 'pointer',
          position: 'relative'
        }}
        role="slider"
        aria-label="Video progress"
        aria-valuenow={currentTime}
        aria-valuemin="0"
        aria-valuemax={duration}
        tabIndex="0"
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            onSeek(Math.max(0, currentTime - 10))
          } else if (e.key === 'ArrowRight') {
            onSeek(Math.min(duration, currentTime + 10))
          }
        }}
      >
        <div
          style={{
            width: `${duration ? (currentTime / duration) * 100 : 0}%`,
            height: '100%',
            backgroundColor: 'var(--primary-color)',
            borderRadius: '3px'
          }}
        />
        {/* Progress handle */}
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: `${duration ? (currentTime / duration) * 100 : 0}%`,
            transform: 'translate(-50%, -50%)',
            width: '16px',
            height: '16px',
            backgroundColor: 'var(--primary-color)',
            borderRadius: '50%',
            border: '2px solid white',
            boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
          }}
        />
      </div>

      {/* Control buttons */}
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 'var(--spacing-2)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)' }}>
          {/* Play/Pause button */}
          <button
            onClick={onPlayPause}
            className="btn btn-primary"
            style={{ 
              minWidth: '100px',
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--spacing-2)'
            }}
            aria-label={isPlaying ? 'Pause video' : 'Play video'}
          >
            <span style={{ fontSize: '1.2rem' }}>
              {isPlaying ? '⏸️' : '▶️'}
            </span>
            {isPlaying ? 'Pause' : 'Play'}
          </button>

          {/* Time display */}
          <span 
            style={{ 
              fontSize: 'var(--font-size-sm)', 
              color: 'var(--text-secondary)',
              minWidth: '80px'
            }}
            aria-label={`Current time: ${formatTime(currentTime)} of ${formatTime(duration)}`}
          >
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>

          {/* Volume control */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
            <span style={{ fontSize: '1rem' }}>🔊</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={volume}
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              style={{ width: '80px' }}
              aria-label="Volume control"
            />
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
          {/* Subtitle toggle */}
          <button
            onClick={onToggleSubtitles}
            className={`btn ${showSubtitles ? 'btn-primary' : 'btn-secondary'}`}
            aria-pressed={showSubtitles}
            aria-label="Toggle subtitles"
            style={{ 
              minWidth: '60px',
              fontSize: 'var(--font-size-sm)'
            }}
          >
            CC
          </button>

          {/* Audio description button */}
          {hasAudioDescription && (
            <button
              onClick={onAudioDescription}
              className="btn btn-secondary"
              aria-label="Play audio description"
              style={{ 
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--spacing-1)',
                fontSize: 'var(--font-size-sm)'
              }}
            >
              🔊 Describe
            </button>
          )}

          {/* Playback speed */}
          <select
            value={playbackRate}
            onChange={(e) => {
              const newRate = parseFloat(e.target.value)
              if (onPlaybackRateChange) {
                onPlaybackRateChange(newRate)
              }
            }}
            style={{
              padding: 'var(--spacing-2)',
              border: '1px solid var(--border-color)',
              borderRadius: '4px',
              backgroundColor: 'var(--background-primary)',
              fontSize: 'var(--font-size-sm)'
            }}
            aria-label="Playback speed"
          >
            <option value="0.5">0.5x</option>
            <option value="0.75">0.75x</option>
            <option value="1">1x</option>
            <option value="1.25">1.25x</option>
            <option value="1.5">1.5x</option>
            <option value="2">2x</option>
          </select>
        </div>
      </div>
    </div>
  )
}

export default VideoControls