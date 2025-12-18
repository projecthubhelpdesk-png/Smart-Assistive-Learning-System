<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Inclusive Learning Platform - XAMPP Backend</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f5f5f5;
        }
        .container {
            background: white;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            color: #2563eb;
            margin-bottom: 30px;
        }
        .status {
            padding: 15px;
            border-radius: 5px;
            margin: 10px 0;
        }
        .success { background-color: #d4edda; color: #155724; border: 1px solid #c3e6cb; }
        .error { background-color: #f8d7da; color: #721c24; border: 1px solid #f5c6cb; }
        .info { background-color: #d1ecf1; color: #0c5460; border: 1px solid #bee5eb; }
        .btn {
            background-color: #2563eb;
            color: white;
            padding: 10px 20px;
            border: none;
            border-radius: 5px;
            cursor: pointer;
            text-decoration: none;
            display: inline-block;
            margin: 5px;
        }
        .btn:hover { background-color: #1d4ed8; }
        .api-list {
            background-color: #f8f9fa;
            padding: 20px;
            border-radius: 5px;
            margin: 20px 0;
        }
        .api-endpoint {
            font-family: monospace;
            background-color: #e9ecef;
            padding: 5px 10px;
            border-radius: 3px;
            margin: 5px 0;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🎓 Inclusive Learning Platform</h1>
            <h2>XAMPP Backend Server</h2>
        </div>

        <?php
        // Check database connection
        try {
            $pdo = new PDO("mysql:host=localhost;dbname=inclusive_learning;charset=utf8", 'root', '');
            $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
            echo '<div class="status success">✅ Database connection successful</div>';
            
            // Check if tables exist
            $stmt = $pdo->query("SHOW TABLES LIKE 'videos'");
            if ($stmt->rowCount() > 0) {
                echo '<div class="status success">✅ Database tables are set up</div>';
                
                // Get video count
                $stmt = $pdo->query("SELECT COUNT(*) FROM videos");
                $videoCount = $stmt->fetchColumn();
                echo '<div class="status info">📹 Total videos in database: ' . $videoCount . '</div>';
            } else {
                echo '<div class="status error">❌ Database tables not found</div>';
                echo '<a href="api/setup-database.php" class="btn">Setup Database</a>';
            }
            
        } catch(PDOException $e) {
            echo '<div class="status error">❌ Database connection failed: ' . $e->getMessage() . '</div>';
            echo '<div class="status info">💡 Make sure MySQL is running in XAMPP and create a database named "inclusive_learning"</div>';
        }
        
        // Check upload directories
        $uploadDir = 'uploads/videos/';
        $thumbnailDir = 'uploads/thumbnails/';
        
        if (is_dir($uploadDir) && is_writable($uploadDir)) {
            echo '<div class="status success">✅ Video upload directory is ready</div>';
        } else {
            echo '<div class="status error">❌ Video upload directory not found or not writable</div>';
        }
        
        if (is_dir($thumbnailDir) && is_writable($thumbnailDir)) {
            echo '<div class="status success">✅ Thumbnail directory is ready</div>';
        } else {
            echo '<div class="status error">❌ Thumbnail directory not found or not writable</div>';
        }
        ?>

        <div class="api-list">
            <h3>📡 Available API Endpoints</h3>
            <div class="api-endpoint">GET /api/get-videos.php - Get all videos</div>
            <div class="api-endpoint">POST /api/upload-video.php - Upload new video</div>
            <div class="api-endpoint">PUT /api/update-video.php - Update video</div>
            <div class="api-endpoint">DELETE /api/delete-video.php - Delete video</div>
            <div class="api-endpoint">GET/POST /api/admin-settings.php - Admin settings</div>
            <div class="api-endpoint">GET /api/setup-database.php - Setup database</div>
        </div>

        <div class="status info">
            <h3>🚀 Next Steps:</h3>
            <ol>
                <li>Make sure XAMPP Apache and MySQL are running</li>
                <li>Place this project in <code>C:\xampp\htdocs\inclusive-learning\</code></li>
                <li>Create database "inclusive_learning" in phpMyAdmin</li>
                <li>Click "Setup Database" if tables don't exist</li>
                <li>Update your React app to use these API endpoints</li>
                <li>Your React app should run on <code>http://localhost:3001</code></li>
            </ol>
        </div>

        <div style="text-align: center; margin-top: 30px;">
            <a href="http://localhost/phpmyadmin" class="btn" target="_blank">Open phpMyAdmin</a>
            <a href="api/setup-database.php" class="btn">Setup Database</a>
        </div>
    </div>
</body>
</html>