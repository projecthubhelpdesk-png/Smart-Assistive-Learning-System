<?php
// Suppress PHP errors from being output as HTML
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

try {
    $rawInput = file_get_contents('php://input');
    $data = json_decode($rawInput, true);

    if (json_last_error() !== JSON_ERROR_NONE) {
        throw new Exception('Invalid JSON input');
    }

    if (!isset($data['id']) || !isset($data['label'])) {
        throw new Exception('Category ID and label are required');
    }

    // Check if categories table exists, create if not
    $tableCheck = $conn->query("SHOW TABLES LIKE 'categories'");
    if ($tableCheck->num_rows == 0) {
        $createTable = "CREATE TABLE categories (
            id VARCHAR(100) PRIMARY KEY,
            label VARCHAR(255) NOT NULL,
            description TEXT,
            icon VARCHAR(50) DEFAULT '📚',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci";
        
        if (!$conn->query($createTable)) {
            throw new Exception('Failed to create categories table: ' . $conn->error);
        }
    }

    $id = $conn->real_escape_string($data['id']);
    $label = $conn->real_escape_string($data['label']);
    $description = $conn->real_escape_string($data['description'] ?? '');
    $icon = $conn->real_escape_string($data['icon'] ?? '📚');

    // Check if category already exists
    $checkSql = "SELECT id FROM categories WHERE id = '$id'";
    $checkResult = $conn->query($checkSql);
    
    if ($checkResult && $checkResult->num_rows > 0) {
        throw new Exception('Category with this ID already exists');
    }

    $sql = "INSERT INTO categories (id, label, description, icon) VALUES ('$id', '$label', '$description', '$icon')";
    
    if ($conn->query($sql) === TRUE) {
        echo json_encode([
            'success' => true,
            'message' => 'Category added successfully',
            'category' => [
                'id' => $id,
                'label' => $label,
                'description' => $description,
                'icon' => $icon
            ]
        ]);
    } else {
        throw new Exception('Failed to add category: ' . $conn->error);
    }

} catch (Exception $e) {
    http_response_code(200); // Still return 200 so JS can parse the error
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}

if (isset($conn)) {
    $conn->close();
}
?>
