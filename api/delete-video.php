<?php
require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'DELETE') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit();
}

try {
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!isset($input['id'])) {
        throw new Exception('Video ID is required');
    }
    
    $videoId = (int)$input['id'];
    
    // Get video file path before deletion
    $stmt = $pdo->prepare("SELECT file_path FROM videos WHERE id = ?");
    $stmt->execute([$videoId]);
    $video = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$video) {
        throw new Exception('Video not found');
    }
    
    // Delete video record from database
    $stmt = $pdo->prepare("DELETE FROM videos WHERE id = ?");
    $stmt->execute([$videoId]);
    
    // Delete physical file
    $fullPath = '../' . $video['file_path'];
    if (file_exists($fullPath)) {
        unlink($fullPath);
    }
    
    echo json_encode([
        'success' => true,
        'message' => 'Video deleted successfully'
    ]);
    
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode(['error' => $e->getMessage()]);
}
?>