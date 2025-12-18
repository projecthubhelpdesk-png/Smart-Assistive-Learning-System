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

try {
    $data = json_decode(file_get_contents('php://input'), true);

    if (!isset($data['id']) || !isset($data['label'])) {
        throw new Exception('Subcategory ID and label are required');
    }

    // Check if subcategories table exists, create if not
    $tableCheck = $conn->query("SHOW TABLES LIKE 'subcategories'");
    if ($tableCheck->num_rows == 0) {
        $createTable = "CREATE TABLE subcategories (
            id VARCHAR(100) PRIMARY KEY,
            label VARCHAR(255) NOT NULL,
            parent_categories TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci";
        $conn->query($createTable);
    }

    $id = $conn->real_escape_string($data['id']);
    $label = $conn->real_escape_string($data['label']);
    $parentCategories = isset($data['parentCategories']) ? json_encode($data['parentCategories']) : '[]';

    // Check if subcategory already exists
    $checkSql = "SELECT id FROM subcategories WHERE id = '$id'";
    $checkResult = $conn->query($checkSql);
    
    if ($checkResult && $checkResult->num_rows > 0) {
        throw new Exception('Subcategory already exists');
    }

    $sql = "INSERT INTO subcategories (id, label, parent_categories) VALUES ('$id', '$label', '$parentCategories')";
    
    if ($conn->query($sql) === TRUE) {
        echo json_encode([
            'success' => true,
            'message' => 'Subcategory added successfully',
            'subcategory' => [
                'id' => $id,
                'label' => $label,
                'parentCategories' => json_decode($parentCategories, true)
            ]
        ]);
    } else {
        throw new Exception('Failed to add subcategory: ' . $conn->error);
    }

} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}

if (isset($conn)) $conn->close();
?>
