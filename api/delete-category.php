<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once 'config.php';

try {
    $data = json_decode(file_get_contents('php://input'), true);

    if (!isset($data['id'])) {
        throw new Exception('Category ID is required');
    }

    $id = $conn->real_escape_string($data['id']);

    // Check if any videos are using this category
    $checkVideos = "SELECT COUNT(*) as count FROM videos WHERE category = '$id'";
    $videoResult = $conn->query($checkVideos);
    $videoCount = $videoResult->fetch_assoc()['count'];

    if ($videoCount > 0) {
        throw new Exception("Cannot delete category. $videoCount video(s) are using this category.");
    }

    $sql = "DELETE FROM categories WHERE id = '$id'";
    
    if ($conn->query($sql) === TRUE) {
        if ($conn->affected_rows > 0) {
            echo json_encode([
                'success' => true,
                'message' => 'Category deleted successfully'
            ]);
        } else {
            throw new Exception('Category not found');
        }
    } else {
        throw new Exception('Failed to delete category: ' . $conn->error);
    }

} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}

$conn->close();
?>
