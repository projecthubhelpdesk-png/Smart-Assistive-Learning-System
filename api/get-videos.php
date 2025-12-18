<?php
error_reporting(0);
ini_set('display_errors', 0);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once 'config.php';

try {
    // Try with upload_date first, fallback to id if column doesn't exist
    $sql = "SELECT * FROM videos ORDER BY id DESC";
    $result = $conn->query($sql);
    
    $videos = [];
    if ($result && $result->num_rows > 0) {
        while ($row = $result->fetch_assoc()) {
            // Parse multiple categories if available
            if (isset($row['categories']) && !empty($row['categories'])) {
                $row['categoriesArray'] = json_decode($row['categories'], true);
            } else {
                $row['categoriesArray'] = [$row['category']];
            }
            
            $row['url'] = 'http://localhost/blind%20student/' . $row['file_path'];
            $row['duration_seconds'] = (int)$row['duration'] * 60;
            $videos[] = $row;
        }
    }
    
    echo json_encode([
        'success' => true,
        'videos' => $videos
    ]);
    
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}

if (isset($conn)) $conn->close();
?>