// Default categories - matching the 4 main features on homepage
export const defaultCategories = [
  { id: 'visual-support', label: 'Visual Support', description: 'Videos with audio descriptions for visually impaired users', icon: '👁️' },
  { id: 'hearing-support', label: 'Hearing Support', description: 'Videos with subtitles for hearing impaired users', icon: '👂' },
  { id: 'ai-tutor-support', label: 'AI Tutor Support', description: 'AI-assisted learning with structured content', icon: '🤖' },
  { id: 'standard-learning', label: 'Standard Learning', description: 'Standard educational videos for all users', icon: '🎓' }
]

// Fetch all categories (default + custom from database)
export const fetchCategories = async () => {
  try {
    const response = await fetch('http://localhost/blind%20student/api/get-categories.php')
    const result = await response.json()
    
    if (result.success && result.categories.length > 0) {
      // Merge default categories with custom ones from database
      const customCategories = result.categories.map(cat => ({ ...cat, isCustom: true }))
      const allCategories = [
        ...defaultCategories.map(cat => ({ ...cat, isCustom: false })),
        ...customCategories.filter(custom => !defaultCategories.find(def => def.id === custom.id))
      ]
      return allCategories
    }
  } catch (error) {
    console.log('Using default categories:', error.message)
  }
  
  // Also check localStorage for custom categories (fallback)
  try {
    const localCategories = JSON.parse(localStorage.getItem('customCategories') || '[]')
    if (localCategories.length > 0) {
      return [
        ...defaultCategories.map(cat => ({ ...cat, isCustom: false })),
        ...localCategories.map(cat => ({ ...cat, isCustom: true }))
      ]
    }
  } catch (e) {
    // Ignore localStorage errors
  }
  
  return defaultCategories.map(cat => ({ ...cat, isCustom: false }))
}

// Get category label by ID
export const getCategoryLabel = (categoryId, categories = defaultCategories) => {
  const category = categories.find(cat => cat.id === categoryId)
  return category ? category.label : categoryId
}

// Get category icon by ID
export const getCategoryIcon = (categoryId, categories = defaultCategories) => {
  const category = categories.find(cat => cat.id === categoryId)
  return category ? category.icon : '📚'
}
