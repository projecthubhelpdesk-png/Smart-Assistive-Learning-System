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
    // Get JSON input
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (empty($input['video_id'])) {
        throw new Exception('Video ID is required');
    }
    
    if (empty($input['subtitle_url'])) {
        throw new Exception('Subtitle URL is required');
    }
    
    $videoId = (int)$input['video_id'];
    $subtitleUrl = $conn->real_escape_string($input['subtitle_url']);
    
    // Check if subtitle_url column exists, add if not
    $checkCol = $conn->query("SHOW COLUMNS FROM videos LIKE 'subtitle_url'");
    if ($checkCol->num_rows == 0) {
        $conn->query("ALTER TABLE videos ADD COLUMN subtitle_url VARCHAR(500) AFTER subtitles");
    }
    
    // Update the video record with subtitle URL
    $sql = "UPDATE videos SET subtitle_url = '$subtitleUrl' WHERE id = $videoId";
    
    if ($conn->query($sql) === TRUE) {
        if ($conn->affected_rows > 0) {
            echo json_encode([
                'success' => true,
                'message' => 'Subtitle URL saved successfully',
                'video_id' => $videoId,
                'subtitle_url' => $input['subtitle_url']
            ]);
        } else {
            throw new Exception('Video not found');
        }
    } else {
        throw new Exception('Database error: ' . $conn->error);
    }
    
} catch (Exception $e) {
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}

if (isset($conn)) $conn->close();
?>
