import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

// Clear old localStorage video data - now using database only
localStorage.removeItem('adminVideos')
localStorage.removeItem('selectedVideoId')
localStorage.removeItem('uploadedVideoFiles')

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)