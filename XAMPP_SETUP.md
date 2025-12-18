# 🚀 XAMPP Setup Guide for Inclusive Learning Platform

## Prerequisites
- XAMPP installed on your system
- React development server running on `http://localhost:3001`

## Step-by-Step Setup

### 1. Install XAMPP
- Download XAMPP from [https://www.apachefriends.org/](https://www.apachefriends.org/)
- Install and start Apache and MySQL services

### 2. Setup Project Files
1. Copy all the backend files to XAMPP directory:
   ```
   C:\xampp\htdocs\inclusive-learning\
   ```

2. Your folder structure should look like:
   ```
   C:\xampp\htdocs\inclusive-learning\
   ├── api/
   │   ├── config.php
   │   ├── setup-database.php
   │   ├── upload-video.php
   │   ├── get-videos.php
   │   ├── update-video.php
   │   ├── delete-video.php
   │   └── admin-settings.php
   ├── uploads/
   │   ├── videos/
   │   └── thumbnails/
   └── index.php
   ```

### 3. Create Database
1. Open phpMyAdmin: `http://localhost/phpmyadmin`
2. Create a new database named `inclusive_learning`
3. Or visit: `http://localhost/inclusive-learning/api/setup-database.php`

### 4. Test Backend
1. Visit: `http://localhost/inclusive-learning/`
2. You should see the backend status page
3. All status indicators should be green ✅

### 5. Update React App
Your React components have been updated to use the XAMPP backend:
- VideoUpload now uploads to XAMPP server
- VideoManager loads from MySQL database
- HomePage displays videos from backend

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/get-videos.php` | Get all videos |
| POST | `/api/upload-video.php` | Upload new video |
| PUT | `/api/update-video.php` | Update video |
| DELETE | `/api/delete-video.php` | Delete video |
| GET/POST | `/api/admin-settings.php` | Admin settings |

## File Storage
- Videos: `C:\xampp\htdocs\inclusive-learning\uploads\videos\`
- Thumbnails: `C:\xampp\htdocs\inclusive-learning\uploads\thumbnails\`
- Database: MySQL `inclusive_learning` database

## Benefits
✅ **Persistent Storage** - Videos survive browser refresh  
✅ **Large Files** - Support for 100MB+ videos  
✅ **Database Management** - Proper metadata storage  
✅ **File Organization** - Structured file system  
✅ **Multi-user Support** - Shared video library  

## Troubleshooting

### CORS Issues
If you get CORS errors, make sure:
- React app runs on `http://localhost:3001`
- XAMPP backend runs on `http://localhost`
- CORS headers are set in `config.php`

### Upload Issues
- Check folder permissions for `uploads/videos/`
- Verify PHP `upload_max_filesize` and `post_max_size`
- Ensure MySQL is running

### Database Connection
- Verify MySQL service is running in XAMPP
- Check database name is `inclusive_learning`
- Default credentials: username=`root`, password=`` (empty)

## Testing
1. Start XAMPP (Apache + MySQL)
2. Start React dev server: `npm run dev`
3. Go to admin panel: `http://localhost:3001/admin`
4. Upload a video - it should save to XAMPP
5. Check homepage - uploaded video should appear
6. Verify in phpMyAdmin - video record should be in database

Your inclusive learning platform now has a professional backend! 🎉