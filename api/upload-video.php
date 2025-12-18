<?php
error_reporting(0);
ini_set('display_errors', 0);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit();
}

try {
    // Validate required fields
    if (empty($_POST['title'])) {
        throw new Exception('Title is required');
    }
    
    // Check if file was uploaded
    if (!isset($_FILES['video']) || $_FILES['video']['error'] !== UPLOAD_ERR_OK) {
        throw new Exception('Video file upload failed');
    }
    
    $file = $_FILES['video'];
    
    // Validate file type
    $allowedTypes = ['video/mp4', 'video/webm', 'video/avi', 'video/mov', 'video/quicktime', 'video/x-msvideo'];
    if (!in_array($file['type'], $allowedTypes)) {
        throw new Exception('Invalid file type. Only MP4, WebM, AVI, and MOV files are allowed');
    }
    
    // Validate file size (100MB max)
    $maxSize = 100 * 1024 * 1024;
    if ($file['size'] > $maxSize) {
        throw new Exception('File size too large. Maximum 100MB allowed');
    }
    
    // Generate unique filename
    $fileExtension = pathinfo($file['name'], PATHINFO_EXTENSION);
    $fileName = uniqid('video_') . '.' . $fileExtension;
    $filePath = $uploadDir . $fileName;
    
    // Move uploaded file
    if (!move_uploaded_file($file['tmp_name'], $filePath)) {
        throw new Exception('Failed to save uploaded file');
    }
    
    // Handle multiple categories (JSON string or single category)
    $categories = isset($_POST['categories']) ? $_POST['categories'] : '';
    if (is_string($categories) && substr($categories, 0, 1) === '[') {
        // It's a JSON array
        $categoriesArray = json_decode($categories, true);
        $category = is_array($categoriesArray) && count($categoriesArray) > 0 ? $categoriesArray[0] : 'standard-learning';
        $allCategories = json_encode($categoriesArray);
    } else {
        // Single category (backward compatibility)
        $category = !empty($_POST['category']) ? $_POST['category'] : 'standard-learning';
        $allCategories = json_encode([$category]);
    }
    
    $subcategory = isset($_POST['subcategory']) ? $_POST['subcategory'] : '';
    
    // Check if videos table has categories column, add if not
    $checkCol = $conn->query("SHOW COLUMNS FROM videos LIKE 'categories'");
    if ($checkCol->num_rows == 0) {
        $conn->query("ALTER TABLE videos ADD COLUMN categories TEXT AFTER category");
    }
    
    // Check if videos table has subcategory column, add if not
    $checkSubCol = $conn->query("SHOW COLUMNS FROM videos LIKE 'subcategory'");
    if ($checkSubCol->num_rows == 0) {
        $conn->query("ALTER TABLE videos ADD COLUMN subcategory VARCHAR(100) AFTER categories");
    }
    
    // Insert video record into database using mysqli
    $title = $conn->real_escape_string($_POST['title']);
    $description = $conn->real_escape_string($_POST['description'] ?? '');
    $category = $conn->real_escape_string($category);
    $allCategoriesEsc = $conn->real_escape_string($allCategories);
    $subcategoryEsc = $conn->real_escape_string($subcategory);
    $duration = (int)($_POST['duration'] ?? 0);
    $difficulty = $conn->real_escape_string($_POST['difficulty'] ?? 'Beginner');
    $subtitles = $conn->real_escape_string($_POST['subtitles'] ?? '');
    $audioDescription = $conn->real_escape_string($_POST['audioDescription'] ?? '');
    $fileNameEsc = $conn->real_escape_string($fileName);
    $filePathEsc = $conn->real_escape_string('uploads/videos/' . $fileName);
    $fileSize = (int)$file['size'];
    $fileType = $conn->real_escape_string($file['type']);
    
    // Check and add upload_date column if needed
    $checkDateCol = $conn->query("SHOW COLUMNS FROM videos LIKE 'upload_date'");
    $hasUploadDate = $checkDateCol && $checkDateCol->num_rows > 0;
    
    if ($hasUploadDate) {
        $sql = "INSERT INTO videos (title, description, category, categories, subcategory, duration, difficulty, subtitles, audio_description, file_name, file_path, file_size, file_type, status, views, upload_date) 
                VALUES ('$title', '$description', '$category', '$allCategoriesEsc', '$subcategoryEsc', $duration, '$difficulty', '$subtitles', '$audioDescription', '$fileNameEsc', '$filePathEsc', $fileSize, '$fileType', 'active', 0, NOW())";
    } else {
        $sql = "INSERT INTO videos (title, description, category, categories, subcategory, duration, difficulty, subtitles, audio_description, file_name, file_path, file_size, file_type, status, views) 
                VALUES ('$title', '$description', '$category', '$allCategoriesEsc', '$subcategoryEsc', $duration, '$difficulty', '$subtitles', '$audioDescription', '$fileNameEsc', '$filePathEsc', $fileSize, '$fileType', 'active', 0)";
    }
    
    if ($conn->query($sql) === TRUE) {
        $videoId = $conn->insert_id;
        
        echo json_encode([
            'success' => true,
            'message' => 'Video uploaded successfully',
            'video' => [
                'id' => $videoId,
                'title' => $_POST['title'],
                'categories' => json_decode($allCategories, true),
                'subcategory' => $subcategory,
                'file_path' => 'uploads/videos/' . $fileName,
                'url' => 'http://localhost/blind%20student/uploads/videos/' . $fileName
            ]
        ]);
    } else {
        throw new Exception('Database error: ' . $conn->error);
    }
    
} catch (Exception $e) {
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}

if (isset($conn)) $conn->close();
?>