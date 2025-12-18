<?php
require_once 'config.php';

// Clear all videos from the database
try {
    // Delete all videos
    $stmt = $pdo->prepare("DELETE FROM videos");
    $stmt->execute();
    
    $deletedCount = $stmt->rowCount();
    
    echo json_encode([
        'success' => true,
        'message' => "Deleted $deletedCount videos from database",
        'deleted_count' => $deletedCount
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>