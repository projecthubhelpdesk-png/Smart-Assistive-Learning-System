import React, { useState, useEffect } from 'react'

const CategoryManager = () => {
  const [categories, setCategories] = useState([])
  const [newCategory, setNewCategory] = useState({ id: '', label: '', description: '', icon: '📚' })
  const [isAdding, setIsAdding] = useState(false)

  // Default categories - matching the 4 main features
  const defaultCategories = [
    { id: 'visual-support', label: 'Visual Support', description: 'Videos with audio descriptions for visually impaired users', icon: '👁️', isDefault: true },
    { id: 'hearing-support', label: 'Hearing Support', description: 'Videos with subtitles for hearing impaired users', icon: '👂', isDefault: true },
    { id: 'ai-tutor-support', label: 'AI Tutor Support', description: 'AI-assisted learning with structured content', icon: '🤖', isDefault: true },
    { id: 'standard-learning', label: 'Standard Learning', description: 'Standard educational videos for all users', icon: '🎓', isDefault: true }
  ]

  const iconOptions = ['📚', '🔬', '🔢', '📖', '🎨', '🎵', '🌍', '💻', '🏃', '🎭', '📐', '🧪', '🌱', '🔧', '📝', '🎯', '💡', '🎮', '🏛️', '🚀']

  useEffect(() => {
    loadCategories()
  }, [])

  const loadCategories = async () => {
    try {
      const response = await fetch('http://localhost/blind%20student/api/get-categories.php')
      const result = await response.json()
      
      if (result.success && result.categories.length > 0) {
        // Merge default categories with custom ones from database
        const customCategories = result.categories.map(cat => ({ ...cat, isDefault: false }))
        const allCategories = [...defaultCategories, ...customCategories.filter(
          custom => !defaultCategories.find(def => def.id === custom.id)
        )]
        setCategories(allCategories)
      } else {
        setCategories(defaultCategories)
      }
    } catch (error) {
      console.log('Using default categories:', error.message)
      setCategories(defaultCategories)
    }
  }

  const generateId = (label) => {
    return label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
  }

  const handleAddCategory = async () => {
    if (!newCategory.label.trim()) {
      alert('Please enter a category name')
      return
    }

    const categoryId = generateId(newCategory.label)
    
    // Check if category already exists
    if (categories.find(cat => cat.id === categoryId)) {
      alert('A category with this name already exists')
      return
    }

    const categoryToAdd = {
      id: categoryId,
      label: newCategory.label.trim(),
      description: newCategory.description.trim() || `Videos about ${newCategory.label}`,
      icon: newCategory.icon,
      isDefault: false
    }

    try {
      const response = await fetch('http://localhost/blind%20student/api/add-category.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(categoryToAdd)
      })
      
      const result = await response.json()
      
      if (result.success) {
        setCategories([...categories, categoryToAdd])
        setNewCategory({ id: '', label: '', description: '', icon: '📚' })
        setIsAdding(false)
        
        // Notify other components
        window.dispatchEvent(new CustomEvent('categoriesChanged', { detail: { action: 'add' } }))
        alert('Category added successfully!')
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.error('Failed to save to database, saving locally:', error)
      // Save to localStorage as fallback
      const savedCategories = JSON.parse(localStorage.getItem('customCategories') || '[]')
      savedCategories.push(categoryToAdd)
      localStorage.setItem('customCategories', JSON.stringify(savedCategories))
      
      setCategories([...categories, categoryToAdd])
      setNewCategory({ id: '', label: '', description: '', icon: '📚' })
      setIsAdding(false)
      
      window.dispatchEvent(new CustomEvent('categoriesChanged', { detail: { action: 'add' } }))
      alert('Category added (saved locally)')
    }
  }

  const handleDeleteCategory = async (categoryId) => {
    const category = categories.find(cat => cat.id === categoryId)
    
    if (category?.isDefault) {
      alert('Cannot delete default categories')
      return
    }

    if (!window.confirm(`Are you sure you want to delete "${category.label}"?`)) {
      return
    }

    try {
      const response = await fetch('http://localhost/blind%20student/api/delete-category.php', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: categoryId })
      })
      
      const result = await response.json()
      
      if (result.success) {
        setCategories(categories.filter(cat => cat.id !== categoryId))
        window.dispatchEvent(new CustomEvent('categoriesChanged', { detail: { action: 'delete' } }))
        alert('Category deleted successfully!')
      }
    } catch (error) {
      // Remove from localStorage fallback
      const savedCategories = JSON.parse(localStorage.getItem('customCategories') || '[]')
      const updated = savedCategories.filter(cat => cat.id !== categoryId)
      localStorage.setItem('customCategories', JSON.stringify(updated))
      
      setCategories(categories.filter(cat => cat.id !== categoryId))
      window.dispatchEvent(new CustomEvent('categoriesChanged', { detail: { action: 'delete' } }))
    }
  }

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
          Category Management
        </h2>
        
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="btn btn-primary"
        >
          {isAdding ? '✕ Cancel' : '+ Add New Category'}
        </button>
      </div>

      {/* Add New Category Form */}
      {isAdding && (
        <div style={{
          backgroundColor: 'var(--background-primary)',
          border: '2px solid var(--primary-color)',
          borderRadius: '8px',
          padding: 'var(--spacing-4)',
          marginBottom: 'var(--spacing-6)'
        }}>
          <h3 style={{ marginBottom: 'var(--spacing-4)', color: 'var(--primary-color)' }}>
            Add New Category
          </h3>
          
          <div style={{
            display: 'grid',
            gap: 'var(--spacing-4)',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))'
          }}>
            <div>
              <label style={{ display: 'block', marginBottom: 'var(--spacing-1)', fontWeight: '500' }}>
                Category Name *
              </label>
              <input
                type="text"
                value={newCategory.label}
                onChange={(e) => setNewCategory({ ...newCategory, label: e.target.value })}
                placeholder="e.g., History"
                style={{
                  width: '100%',
                  padding: 'var(--spacing-2)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '4px'
                }}
              />
            </div>
            
            <div>
              <label style={{ display: 'block', marginBottom: 'var(--spacing-1)', fontWeight: '500' }}>
                Icon
              </label>
              <select
                value={newCategory.icon}
                onChange={(e) => setNewCategory({ ...newCategory, icon: e.target.value })}
                style={{
                  width: '100%',
                  padding: 'var(--spacing-2)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '4px',
                  fontSize: 'var(--font-size-lg)'
                }}
              >
                {iconOptions.map(icon => (
                  <option key={icon} value={icon}>{icon}</option>
                ))}
              </select>
            </div>
            
            <div style={{ gridColumn: 'span 2' }}>
              <label style={{ display: 'block', marginBottom: 'var(--spacing-1)', fontWeight: '500' }}>
                Description
              </label>
              <input
                type="text"
                value={newCategory.description}
                onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })}
                placeholder="Brief description of this category"
                style={{
                  width: '100%',
                  padding: 'var(--spacing-2)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '4px'
                }}
              />
            </div>
          </div>
          
          <button
            onClick={handleAddCategory}
            className="btn btn-primary"
            style={{ marginTop: 'var(--spacing-4)' }}
          >
            ✓ Save Category
          </button>
        </div>
      )}

      {/* Categories List */}
      <div style={{
        display: 'grid',
        gap: 'var(--spacing-3)',
        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))'
      }}>
        {categories.map((category) => (
          <div
            key={category.id}
            style={{
              backgroundColor: 'var(--background-primary)',
              border: `2px solid ${category.isDefault ? 'var(--border-color)' : 'var(--primary-color)'}`,
              borderRadius: '8px',
              padding: 'var(--spacing-4)',
              position: 'relative'
            }}
          >
            {category.isDefault && (
              <span style={{
                position: 'absolute',
                top: 'var(--spacing-2)',
                right: 'var(--spacing-2)',
                fontSize: 'var(--font-size-xs)',
                backgroundColor: 'var(--text-secondary)',
                color: 'white',
                padding: '2px 6px',
                borderRadius: '4px'
              }}>
                Default
              </span>
            )}
            
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)', marginBottom: 'var(--spacing-2)' }}>
              <span style={{ fontSize: '1.5rem' }}>{category.icon}</span>
              <h3 style={{ margin: 0, fontSize: 'var(--font-size-lg)', color: 'var(--primary-color)' }}>
                {category.label}
              </h3>
            </div>
            
            <p style={{ 
              fontSize: 'var(--font-size-sm)', 
              color: 'var(--text-secondary)',
              marginBottom: 'var(--spacing-2)'
            }}>
              {category.description}
            </p>
            
            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>
              ID: <code>{category.id}</code>
            </div>
            
            {!category.isDefault && (
              <button
                onClick={() => handleDeleteCategory(category.id)}
                style={{
                  marginTop: 'var(--spacing-3)',
                  padding: 'var(--spacing-1) var(--spacing-2)',
                  backgroundColor: 'var(--error-color)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: 'var(--font-size-xs)'
                }}
              >
                🗑️ Delete
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export default CategoryManager
