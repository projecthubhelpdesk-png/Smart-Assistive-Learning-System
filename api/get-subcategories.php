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

    $sql = "SELECT * FROM subcategories ORDER BY label ASC";
    $result = $conn->query($sql);

    $subcategories = [];
    if ($result && $result->num_rows > 0) {
        while ($row = $result->fetch_assoc()) {
            $row['parentCategories'] = $row['parent_categories'] ? json_decode($row['parent_categories'], true) : [];
            unset($row['parent_categories']);
            $subcategories[] = $row;
        }
    }

    echo json_encode([
        'success' => true,
        'subcategories' => $subcategories
    ]);

} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}

if (isset($conn)) $conn->close();
?>
