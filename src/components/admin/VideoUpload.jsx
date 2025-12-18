import React, { useState, useEffect } from 'react'
import { fetchCategories } from '../../utils/categories'

const VideoUpload = () => {
  const [files, setFiles] = useState([]) // Multiple files
  const [sharedData, setSharedData] = useState({
    categories: [],
    subcategory: '',
    difficulty: 'Beginner'
  })
  const [fileDetails, setFileDetails] = useState({}) // Per-file details: { fileIndex: { title, description, duration } }
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState({})
  const [categories, setCategories] = useState([])
  const [subcategories, setSubcategories] = useState([])
  const [showAddSubcategory, setShowAddSubcategory] = useState(false)
  const [newSubcategoryName, setNewSubcategoryName] = useState('')

  useEffect(() => {
    const loadCategories = async () => {
      const cats = await fetchCategories()
      setCategories(cats)
    }
    loadCategories()
    loadSubcategories()

    const handleCategoriesChanged = () => {
      loadCategories()
      loadSubcategories()
    }
    window.addEventListener('categoriesChanged', handleCategoriesChanged)
    return () => window.removeEventListener('categoriesChanged', handleCategoriesChanged)
  }, [])

  const loadSubcategories = async () => {
    try {
      const response = await fetch('http://localhost/blind%20student/api/get-subcategories.php')
      const result = await response.json()
      if (result.success) setSubcategories(result.subcategories || [])
    } catch (error) {
      setSubcategories([])
    }
  }

  const difficulties = ['Beginner', 'Intermediate', 'Advanced']

  const handleCategoryToggle = (categoryId) => {
    setSharedData(prev => ({
      ...prev,
      categories: prev.categories.includes(categoryId)
        ? prev.categories.filter(id => id !== categoryId)
        : [...prev.categories, categoryId]
    }))
  }

  const handleFilesSelect = (e) => {
    const selectedFiles = Array.from(e.target.files)
    const validFiles = selectedFiles.filter(file => {
      if (!file.type.startsWith('video/')) {
        alert(`${file.name} is not a valid video file`)
        return false
      }
      if (file.size > 100 * 1024 * 1024) {
        alert(`${file.name} is too large (max 100MB)`)
        return false
      }
      return true
    })

    setFiles(prev => [...prev, ...validFiles])
    
    // Initialize details for new files
    const newDetails = { ...fileDetails }
    validFiles.forEach((file, idx) => {
      const fileIndex = files.length + idx
      newDetails[fileIndex] = {
        title: file.name.replace(/\.[^/.]+$/, ''), // Remove extension
        description: '',
        duration: ''
      }
    })
    setFileDetails(newDetails)
  }

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index))
    const newDetails = { ...fileDetails }
    delete newDetails[index]
    // Reindex remaining files
    const reindexed = {}
    Object.keys(newDetails).forEach((key, i) => {
      if (parseInt(key) > index) {
        reindexed[parseInt(key) - 1] = newDetails[key]
      } else {
        reindexed[key] = newDetails[key]
      }
    })
    setFileDetails(reindexed)
  }

  const updateFileDetail = (index, field, value) => {
    setFileDetails(prev => ({
      ...prev,
      [index]: { ...prev[index], [field]: value }
    }))
  }

  const saveNewSubcategory = async () => {
    if (!newSubcategoryName.trim()) return alert('Please enter a subcategory name')

    try {
      const response = await fetch('http://localhost/blind%20student/api/add-subcategory.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: newSubcategoryName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          label: newSubcategoryName.trim(),
          parentCategories: sharedData.categories
        })
      })
      const result = await response.json()
      if (result.success) {
        await loadSubcategories()
        setSharedData(prev => ({ ...prev, subcategory: result.subcategory.id }))
        setNewSubcategoryName('')
        setShowAddSubcategory(false)
      } else throw new Error(result.error)
    } catch (error) {
      alert('Failed: ' + error.message)
    }
  }

  const uploadAllFiles = async () => {
    if (files.length === 0) return alert('Please select at least one video file')
    if (sharedData.categories.length === 0) return alert('Please select at least one category')

    setIsUploading(true)
    const progress = {}
    files.forEach((_, i) => progress[i] = 0)
    setUploadProgress(progress)

    let successCount = 0
    let failCount = 0

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const details = fileDetails[i] || {}

      try {
        const formData = new FormData()
        formData.append('video', file)
        formData.append('title', details.title || file.name)
        formData.append('description', details.description || '')
        formData.append('categories', JSON.stringify(sharedData.categories))
        formData.append('subcategory', sharedData.subcategory)
        formData.append('duration', details.duration || '0')
        formData.append('difficulty', sharedData.difficulty)
        formData.append('subtitles', '')
        formData.append('audioDescription', '')

        // Simulate progress
        const interval = setInterval(() => {
          setUploadProgress(prev => ({
            ...prev,
            [i]: Math.min((prev[i] || 0) + 20, 90)
          }))
        }, 300)

        const response = await fetch('http://localhost/blind%20student/api/upload-video.php', {
          method: 'POST',
          body: formData
        })

        clearInterval(interval)
        const result = await response.json()

        if (result.success) {
          setUploadProgress(prev => ({ ...prev, [i]: 100 }))
          successCount++
        } else {
          throw new Error(result.error)
        }
      } catch (error) {
        setUploadProgress(prev => ({ ...prev, [i]: -1 })) // -1 indicates error
        failCount++
        console.error(`Failed to upload ${file.name}:`, error)
      }
    }

    setTimeout(() => {
      setIsUploading(false)
      alert(`Upload complete!\n✓ Success: ${successCount}\n✗ Failed: ${failCount}`)
      
      if (successCount > 0) {
        window.dispatchEvent(new CustomEvent('videoDataChanged', { detail: { action: 'upload' } }))
        setFiles([])
        setFileDetails({})
        setUploadProgress({})
      }
    }, 500)
  }

  const filteredSubcategories = subcategories.filter(sub =>
    !sub.parentCategories?.length || sub.parentCategories.some(pc => sharedData.categories.includes(pc))
  )

  return (
    <div>
      <h2 style={{ fontSize: 'var(--font-size-xl)', marginBottom: 'var(--spacing-4)', color: 'var(--primary-color)' }}>
        Upload Videos (Multiple)
      </h2>

      <div style={{ backgroundColor: '#e8f5e8', border: '1px solid #4caf50', borderRadius: '8px', padding: 'var(--spacing-4)', marginBottom: 'var(--spacing-6)' }}>
        <p style={{ margin: 0, color: '#2e7d32' }}>🗄️ You can upload multiple videos at once. They will share the same categories and subcategory.</p>
      </div>

      {/* Categories Selection */}
      <div style={{ marginBottom: 'var(--spacing-4)' }}>
        <label style={{ display: 'block', fontWeight: '600', marginBottom: 'var(--spacing-2)' }}>
          Categories * <span style={{ fontWeight: 'normal', color: 'var(--text-secondary)' }}>(Select one or more)</span>
        </label>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--spacing-2)', padding: 'var(--spacing-3)', backgroundColor: 'var(--background-secondary)', borderRadius: '8px' }}>
          {categories.map(cat => (
            <label key={cat.id} style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)', padding: 'var(--spacing-2)', backgroundColor: sharedData.categories.includes(cat.id) ? 'var(--primary-color)' : 'white', color: sharedData.categories.includes(cat.id) ? 'white' : 'inherit', borderRadius: '6px', cursor: 'pointer' }}>
              <input type="checkbox" checked={sharedData.categories.includes(cat.id)} onChange={() => handleCategoryToggle(cat.id)} />
              <span>{cat.icon} {cat.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Subcategory */}
      <div style={{ marginBottom: 'var(--spacing-4)' }}>
        <label style={{ display: 'block', fontWeight: '600', marginBottom: 'var(--spacing-2)' }}>Subcategory (Optional)</label>
        <div style={{ display: 'flex', gap: 'var(--spacing-2)' }}>
          <select value={sharedData.subcategory} onChange={(e) => setSharedData(prev => ({ ...prev, subcategory: e.target.value }))} style={{ flex: 1, padding: 'var(--spacing-3)', border: '2px solid var(--border-color)', borderRadius: '6px' }}>
            <option value="">-- No Subcategory --</option>
            {filteredSubcategories.map(sub => <option key={sub.id} value={sub.id}>{sub.label}</option>)}
          </select>
          <button type="button" onClick={() => setShowAddSubcategory(!showAddSubcategory)} style={{ padding: 'var(--spacing-2) var(--spacing-3)', backgroundColor: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>➕</button>
        </div>
        {showAddSubcategory && (
          <div style={{ marginTop: 'var(--spacing-2)', display: 'flex', gap: 'var(--spacing-2)' }}>
            <input type="text" value={newSubcategoryName} onChange={(e) => setNewSubcategoryName(e.target.value)} placeholder="New subcategory name" style={{ flex: 1, padding: 'var(--spacing-2)', border: '1px solid var(--border-color)', borderRadius: '4px' }} />
            <button type="button" onClick={saveNewSubcategory} style={{ padding: 'var(--spacing-2)', backgroundColor: 'var(--success-color)', color: 'white', border: 'none', borderRadius: '4px' }}>Save</button>
          </div>
        )}
      </div>

      {/* Difficulty */}
      <div style={{ marginBottom: 'var(--spacing-4)' }}>
        <label style={{ display: 'block', fontWeight: '600', marginBottom: 'var(--spacing-2)' }}>Difficulty Level</label>
        <select value={sharedData.difficulty} onChange={(e) => setSharedData(prev => ({ ...prev, difficulty: e.target.value }))} style={{ width: '200px', padding: 'var(--spacing-3)', border: '2px solid var(--border-color)', borderRadius: '6px' }}>
          {difficulties.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>

      {/* File Selection */}
      <div style={{ marginBottom: 'var(--spacing-4)' }}>
        <label style={{ display: 'block', fontWeight: '600', marginBottom: 'var(--spacing-2)' }}>Video Files *</label>
        <div style={{ border: '2px dashed var(--border-color)', borderRadius: '8px', padding: 'var(--spacing-6)', textAlign: 'center', backgroundColor: 'var(--background-secondary)' }}>
          <input type="file" accept="video/*" multiple onChange={handleFilesSelect} style={{ display: 'none' }} id="video-upload-multi" />
          <label htmlFor="video-upload-multi" style={{ cursor: 'pointer', display: 'inline-block', padding: 'var(--spacing-3) var(--spacing-4)', backgroundColor: 'var(--primary-color)', color: 'white', borderRadius: '6px', fontSize: 'var(--font-size-lg)' }}>
            📁 Select Multiple Videos
          </label>
          <p style={{ marginTop: 'var(--spacing-2)', color: 'var(--text-secondary)' }}>MP4, WebM, AVI, MOV (Max 100MB each)</p>
        </div>
      </div>

      {/* Selected Files List */}
      {files.length > 0 && (
        <div style={{ marginBottom: 'var(--spacing-4)' }}>
          <h3 style={{ marginBottom: 'var(--spacing-3)' }}>Selected Videos ({files.length})</h3>
          {files.map((file, index) => (
            <div key={index} style={{ padding: 'var(--spacing-3)', marginBottom: 'var(--spacing-2)', backgroundColor: 'var(--background-secondary)', borderRadius: '8px', border: uploadProgress[index] === 100 ? '2px solid var(--success-color)' : uploadProgress[index] === -1 ? '2px solid var(--error-color)' : '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-2)' }}>
                <span style={{ fontWeight: '500' }}>📹 {file.name} ({(file.size / 1024 / 1024).toFixed(1)} MB)</span>
                {!isUploading && (
                  <button onClick={() => removeFile(index)} style={{ background: 'var(--error-color)', color: 'white', border: 'none', borderRadius: '4px', padding: '4px 8px', cursor: 'pointer' }}>✕</button>
                )}
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--spacing-2)' }}>
                <input type="text" value={fileDetails[index]?.title || ''} onChange={(e) => updateFileDetail(index, 'title', e.target.value)} placeholder="Video title" style={{ padding: 'var(--spacing-2)', border: '1px solid var(--border-color)', borderRadius: '4px' }} disabled={isUploading} />
                <input type="number" value={fileDetails[index]?.duration || ''} onChange={(e) => updateFileDetail(index, 'duration', e.target.value)} placeholder="Duration (min)" style={{ padding: 'var(--spacing-2)', border: '1px solid var(--border-color)', borderRadius: '4px' }} disabled={isUploading} />
              </div>

              {isUploading && uploadProgress[index] !== undefined && (
                <div style={{ marginTop: 'var(--spacing-2)' }}>
                  <div style={{ height: '6px', backgroundColor: '#ddd', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{ width: `${Math.max(0, uploadProgress[index])}%`, height: '100%', backgroundColor: uploadProgress[index] === -1 ? 'var(--error-color)' : 'var(--success-color)', transition: 'width 0.3s' }} />
                  </div>
                  <span style={{ fontSize: 'var(--font-size-xs)', color: uploadProgress[index] === -1 ? 'var(--error-color)' : 'var(--success-color)' }}>
                    {uploadProgress[index] === -1 ? '✗ Failed' : uploadProgress[index] === 100 ? '✓ Done' : `${uploadProgress[index]}%`}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Upload Button */}
      <button onClick={uploadAllFiles} disabled={isUploading || files.length === 0} style={{ padding: 'var(--spacing-4) var(--spacing-6)', fontSize: 'var(--font-size-lg)', backgroundColor: isUploading ? 'var(--text-secondary)' : 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '8px', cursor: isUploading ? 'not-allowed' : 'pointer' }}>
        {isUploading ? '⏳ Uploading...' : `🚀 Upload ${files.length} Video${files.length !== 1 ? 's' : ''}`}
      </button>
    </div>
  )
}

export default VideoUpload
