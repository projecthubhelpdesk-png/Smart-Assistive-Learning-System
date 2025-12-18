import React, { useState, useEffect } from 'react'
import { fetchCategories, getCategoryLabel } from '../../utils/categories'

const VideoManager = () => {
  const [videos, setVideos] = useState([])
  const [filteredVideos, setFilteredVideos] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [filterCategory, setFilterCategory] = useState('all')
  const [sortBy, setSortBy] = useState('uploadDate')
  const [categories, setCategories] = useState([])

  // Load categories
  useEffect(() => {
    const loadCategories = async () => {
      const cats = await fetchCategories()
      setCategories([{ id: 'all', label: 'All Categories' }, ...cats])
    }
    loadCategories()

    const handleCategoriesChanged = () => loadCategories()
    window.addEventListener('categoriesChanged', handleCategoriesChanged)
    return () => window.removeEventListener('categoriesChanged', handleCategoriesChanged)
  }, [])

  useEffect(() => {
    const loadVideosFromDB = async () => {
      try {
        const response = await fetch('http://localhost/blind%20student/api/get-videos.php')
        const result = await response.json()
        
        if (result.success) {
          setVideos(result.videos)
        } else {
          setVideos([])
        }
      } catch (error) {
        console.error('Database connection error:', error.message)
        setVideos([])
      }
    }
    
    loadVideosFromDB()
  }, [])

  useEffect(() => {
    let filtered = videos.filter(video => {
      const matchesSearch = video.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           video.description.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesCategory = filterCategory === 'all' || video.category === filterCategory
      return matchesSearch && matchesCategory
    })

    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'title':
          return a.title.localeCompare(b.title)
        case 'views':
          return b.views - a.views
        case 'uploadDate':
        default:
          return new Date(b.uploadDate) - new Date(a.uploadDate)
      }
    })

    setFilteredVideos(filtered)
  }, [videos, searchTerm, filterCategory, sortBy])

  const handleDeleteVideo = async (videoId) => {
    if (window.confirm('Are you sure you want to delete this video?')) {
      try {
        const response = await fetch('http://localhost/blind%20student/api/delete-video.php', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: videoId })
        })
        
        const result = await response.json()
        
        if (result.success) {
          const deletedVideo = videos.find(video => video.id == videoId)
          setVideos(videos.filter(video => video.id != videoId))
          window.dispatchEvent(new CustomEvent('videoDataChanged', {
            detail: { action: 'delete', category: deletedVideo?.category }
          }))
        } else {
          alert('Failed to delete video: ' + result.error)
        }
      } catch (error) {
        alert('Error deleting video. Make sure XAMPP is running.')
      }
    }
  }

  const handleToggleStatus = async (videoId) => {
    const video = videos.find(v => v.id == videoId)
    const newStatus = video.status === 'active' ? 'inactive' : 'active'
    
    try {
      const response = await fetch('http://localhost/blind%20student/api/update-video.php', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: videoId, status: newStatus })
      })
      
      const result = await response.json()
      
      if (result.success) {
        setVideos(videos.map(v => v.id == videoId ? { ...v, status: newStatus } : v))
        window.dispatchEvent(new CustomEvent('videoDataChanged', {
          detail: { action: 'statusChange', category: video?.category }
        }))
      }
    } catch (error) {
      alert('Error updating video. Make sure XAMPP is running.')
    }
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric'
    })
  }

  const getLabel = (categoryId) => getCategoryLabel(categoryId, categories)

  const styles = {
    container: {
      animation: 'fadeIn 0.4s ease-out'
    },
    header: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: '28px'
    },
    title: {
      fontSize: '24px',
      fontWeight: '700',
      background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      backgroundClip: 'text',
      margin: 0
    },
    badge: {
      padding: '10px 20px',
      background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      color: 'white',
      borderRadius: '25px',
      fontSize: '14px',
      fontWeight: '600',
      boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)'
    },
    filterSection: {
      display: 'grid',
      gap: '20px',
      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
      marginBottom: '32px',
      padding: '24px',
      background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
      borderRadius: '16px',
      border: '1px solid #e2e8f0'
    },
    filterLabel: {
      display: 'block',
      fontSize: '13px',
      fontWeight: '600',
      color: '#475569',
      marginBottom: '8px',
      textTransform: 'uppercase',
      letterSpacing: '0.5px'
    },
    input: {
      width: '100%',
      padding: '12px 16px',
      fontSize: '14px',
      border: '2px solid #e2e8f0',
      borderRadius: '10px',
      outline: 'none',
      transition: 'all 0.2s ease',
      background: 'white'
    },
    videoGrid: {
      display: 'grid',
      gap: '24px',
      gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))'
    },
    videoCard: {
      background: 'white',
      borderRadius: '20px',
      overflow: 'hidden',
      border: '1px solid #e2e8f0',
      transition: 'all 0.3s ease',
      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)'
    },
    cardThumbnail: {
      height: '120px',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)',
      position: 'relative',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    },
    playIcon: {
      width: '50px',
      height: '50px',
      background: 'rgba(255, 255, 255, 0.9)',
      borderRadius: '50%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: '20px',
      color: '#6366f1',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)'
    },
    statusBadge: (status) => ({
      position: 'absolute',
      top: '12px',
      right: '12px',
      padding: '6px 14px',
      background: status === 'active' 
        ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' 
        : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
      color: 'white',
      borderRadius: '20px',
      fontSize: '11px',
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: '0.5px',
      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)'
    }),
    cardContent: {
      padding: '20px'
    },
    videoTitle: {
      fontSize: '18px',
      fontWeight: '700',
      color: '#1e293b',
      marginBottom: '8px',
      lineHeight: '1.3'
    },
    videoDesc: {
      fontSize: '13px',
      color: '#64748b',
      marginBottom: '16px',
      lineHeight: '1.5',
      display: '-webkit-box',
      WebkitLineClamp: 2,
      WebkitBoxOrient: 'vertical',
      overflow: 'hidden'
    },
    metaGrid: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: '10px',
      marginBottom: '20px',
      padding: '16px',
      background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
      borderRadius: '12px'
    },
    metaItem: {
      fontSize: '12px',
      color: '#64748b'
    },
    metaLabel: {
      fontWeight: '600',
      color: '#475569'
    },
    actionButtons: {
      display: 'flex',
      gap: '10px',
      flexWrap: 'wrap'
    },
    btn: (type) => ({
      padding: '10px 16px',
      fontSize: '12px',
      fontWeight: '600',
      border: 'none',
      borderRadius: '10px',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
      transition: 'all 0.2s ease',
      outline: 'none',
      ...(type === 'deactivate' && {
        background: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)',
        color: '#475569',
        border: '2px solid #e2e8f0'
      }),
      ...(type === 'activate' && {
        background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
        color: 'white'
      }),
      ...(type === 'preview' && {
        background: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)',
        color: '#475569',
        border: '2px solid #e2e8f0'
      }),
      ...(type === 'delete' && {
        background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
        color: 'white'
      })
    }),
    emptyState: {
      textAlign: 'center',
      padding: '80px 40px',
      background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
      borderRadius: '20px',
      border: '2px dashed #c7d2fe'
    },
    emptyIcon: {
      fontSize: '64px',
      marginBottom: '20px'
    },
    emptyTitle: {
      fontSize: '20px',
      fontWeight: '700',
      color: '#1e293b',
      marginBottom: '8px'
    },
    emptyText: {
      color: '#64748b',
      fontSize: '14px'
    }
  }

  return (
    <div style={styles.container}>
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .video-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 20px 40px -12px rgba(99, 102, 241, 0.2);
          border-color: #6366f1;
        }
        .filter-input:focus {
          border-color: #6366f1;
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
        }
        .action-btn:hover {
          transform: translateY(-2px);
        }
      `}</style>

      <div style={styles.header}>
        <h2 style={styles.title}>📹 Video Management</h2>
        <div style={styles.badge}>
          {videos.length} Total Videos
        </div>
      </div>

      {/* Filters */}
      <div style={styles.filterSection}>
        <div>
          <label style={styles.filterLabel}>🔍 Search Videos</label>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by title or description..."
            style={styles.input}
            className="filter-input"
          />
        </div>

        <div>
          <label style={styles.filterLabel}>📁 Filter by Category</label>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            style={styles.input}
            className="filter-input"
          >
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label style={styles.filterLabel}>↕️ Sort by</label>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            style={styles.input}
            className="filter-input"
          >
            <option value="uploadDate">Upload Date</option>
            <option value="title">Title</option>
            <option value="views">Views</option>
          </select>
        </div>
      </div>

      {/* Videos Grid */}
      <div style={styles.videoGrid}>
        {filteredVideos.map((video) => (
          <div key={video.id} style={styles.videoCard} className="video-card">
            {/* Thumbnail */}
            <div style={styles.cardThumbnail}>
              <div style={styles.playIcon}>▶</div>
              <div style={styles.statusBadge(video.status)}>
                {video.status === 'active' ? '● Active' : '○ Inactive'}
              </div>
            </div>

            {/* Content */}
            <div style={styles.cardContent}>
              <h3 style={styles.videoTitle}>{video.title}</h3>
              <p style={styles.videoDesc}>{video.description}</p>

              {/* Meta Info */}
              <div style={styles.metaGrid}>
                <div style={styles.metaItem}>
                  <span style={styles.metaLabel}>📂 Category:</span><br/>
                  {getLabel(video.category)}
                </div>
                <div style={styles.metaItem}>
                  <span style={styles.metaLabel}>⏱️ Duration:</span><br/>
                  {video.duration} min
                </div>
                <div style={styles.metaItem}>
                  <span style={styles.metaLabel}>📊 Difficulty:</span><br/>
                  {video.difficulty}
                </div>
                <div style={styles.metaItem}>
                  <span style={styles.metaLabel}>👁️ Views:</span><br/>
                  {video.views}
                </div>
              </div>

              {/* Actions */}
              <div style={styles.actionButtons}>
                <button
                  onClick={() => handleToggleStatus(video.id)}
                  style={styles.btn(video.status === 'active' ? 'deactivate' : 'activate')}
                  className="action-btn"
                >
                  {video.status === 'active' ? '⏸️ Deactivate' : '▶️ Activate'}
                </button>
                
                <button
                  onClick={() => window.open(video.url, '_blank')}
                  style={styles.btn('preview')}
                  className="action-btn"
                >
                  👁️ Preview
                </button>
                
                <button
                  onClick={() => handleDeleteVideo(video.id)}
                  style={styles.btn('delete')}
                  className="action-btn"
                >
                  🗑️ Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredVideos.length === 0 && (
        <div style={styles.emptyState}>
          <div style={styles.emptyIcon}>📹</div>
          <h3 style={styles.emptyTitle}>No videos found</h3>
          <p style={styles.emptyText}>Try adjusting your search or filter criteria</p>
        </div>
      )}
    </div>
  )
}

export default VideoManager
