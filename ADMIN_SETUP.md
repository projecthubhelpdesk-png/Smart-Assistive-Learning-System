# Admin Portal Setup Guide

## 🎯 Overview
The Inclusive Learning Platform now has a **separate admin portal** with its own URL structure, completely independent from the user-facing application.

## 🌐 URL Structure

### User Application
- **URL**: `http://localhost:3000/` (main application)
- **Features**: Learning modules, video showcase, accessibility features
- **Users**: Students and learners

### Admin Portal  
- **URL**: `http://localhost:3000/admin.html` (separate admin app)
- **Features**: Video management, feature controls, user analytics
- **Users**: Administrators only

## 🚀 How to Access

### Development Mode
1. **Start the development server**:
   ```bash
   npm run dev
   ```

2. **Access User Application**:
   - Open: `http://localhost:3000/`
   - Main learning platform for students

3. **Access Admin Portal**:
   - Open: `http://localhost:3000/admin.html`
   - Complete admin dashboard

### Production Mode
1. **Build the application**:
   ```bash
   npm run build
   ```

2. **Deploy both applications**:
   - User app: `dist/index.html` → `yoursite.com/`
   - Admin app: `dist/admin.html` → `yoursite.com/admin.html`

## 🔐 Admin Portal Features

### Authentication
- **Username**: `admin`
- **Password**: `admin123`
- **Session**: 24-hour auto-logout
- **Security**: Separate authentication from user app

### Dashboard Sections
1. **📊 Overview** - Quick stats and recent activity
2. **📹 Video Management** - Manage all uploaded videos
3. **⬆️ Upload Content** - Add new educational videos
4. **⚙️ Feature Management** - Enable/disable user features
5. **📈 User Analytics** - View usage statistics

## 🎛️ Feature Management
Admins can control which learning preferences are available to users:

- **Visual Support** - Voice navigation and audio descriptions
- **Hearing Support** - Subtitles and visual indicators  
- **AI Tutor Support** - Intelligent tutoring system
- **Standard Learning** - Traditional learning experience

When disabled, users see "🚧 Coming Soon!" messages.

## 📁 File Structure
```
src/
├── AdminApp.jsx              # Separate admin application
├── admin.jsx                 # Admin entry point
├── pages/admin/              # Admin-specific pages
│   ├── AdminLogin.jsx        # Admin authentication
│   └── AdminDashboard.jsx    # Main admin dashboard
├── components/admin/         # Admin-specific components
│   ├── AdminHeader.jsx       # Admin navigation header
│   ├── VideoUpload.jsx       # Video upload functionality
│   ├── VideoManager.jsx      # Video management interface
│   ├── FeatureManager.jsx    # Feature toggle controls
│   └── UserAnalytics.jsx     # Analytics dashboard
└── App.jsx                   # Main user application
```

## 🔄 Data Synchronization
- **Shared Storage**: Both apps use localStorage for data sharing
- **Real-time Updates**: Changes in admin portal immediately affect user app
- **Feature Toggles**: Admin changes instantly update user interface
- **Video Management**: Admin uploads appear immediately in user app

## 🛠️ Development Tips

### Running Both Apps
- **Single Command**: `npm run dev` serves both applications
- **User App**: `localhost:3000/` 
- **Admin App**: `localhost:3000/admin.html`

### Testing Feature Management
1. Open admin portal → Feature Management
2. Disable a feature (e.g., "Visual Support")
3. Open user app in another tab
4. Try clicking the disabled feature
5. Should see "Coming Soon" message

### Video Upload Testing
1. Admin portal → Upload Content
2. Fill form and upload video file
3. Check user app → Videos page
4. New video should appear automatically

## 🚀 Deployment Notes

### Separate Domains (Recommended)
- **User App**: `learn.yoursite.com`
- **Admin App**: `admin.yoursite.com`

### Same Domain (Current Setup)
- **User App**: `yoursite.com/`
- **Admin App**: `yoursite.com/admin.html`

### Security Considerations
- Use proper authentication in production
- Implement HTTPS for admin portal
- Add rate limiting for admin login
- Use environment variables for credentials

## 📞 Support
- **User Issues**: Main application support
- **Admin Issues**: Technical administrator support
- **Feature Requests**: Development team

The admin portal is now completely separate and provides full control over the learning platform! 🎉