<?php
require_once 'config.php';

try {
    // Create videos table
    $sql = "CREATE TABLE IF NOT EXISTS videos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        category VARCHAR(100),
        duration INT,
        difficulty VARCHAR(50),
        subtitles TEXT,
        audio_description TEXT,
        file_name VARCHAR(255),
        file_path VARCHAR(500),
        file_size BIGINT,
        file_type VARCHAR(100),
        status ENUM('active', 'inactive') DEFAULT 'active',
        views INT DEFAULT 0,
        upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )";
    
    $pdo->exec($sql);
    
    // Create admin settings table
    $sql = "CREATE TABLE IF NOT EXISTS admin_settings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        setting_key VARCHAR(100) UNIQUE,
        setting_value JSON,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )";
    
    $pdo->exec($sql);
    
    // Create user analytics table
    $sql = "CREATE TABLE IF NOT EXISTS user_analytics (
        id INT AUTO_INCREMENT PRIMARY KEY,
        video_id INT,
        user_type VARCHAR(50),
        action VARCHAR(100),
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE
    )";
    
    $pdo->exec($sql);
    
    echo json_encode(['success' => true, 'message' => 'Database tables created successfully']);
    
} catch(PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database setup failed: ' . $e->getMessage()]);
}
?>