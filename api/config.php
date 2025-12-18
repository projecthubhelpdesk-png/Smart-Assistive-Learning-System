<?php
// Suppress PHP errors from being output as HTML
error_reporting(0);
ini_set('display_errors', 0);

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Database configuration
$host = 'localhost';
$dbname = 'inclusive_learning';
$username = 'root';
$password = '';

// MySQLi connection (used by most API files)
$conn = new mysqli($host, $username, $password, $dbname);
if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Database connection failed: ' . $conn->connect_error]);
    exit();
}
$conn->set_charset("utf8mb4");

// PDO connection (alternative)
try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch(PDOException $e) {
    // PDO is optional, mysqli is primary
}

// Create uploads directory if it doesn't exist
$uploadDir = '../uploads/videos/';
if (!file_exists($uploadDir)) {
    @mkdir($uploadDir, 0777, true);
}

$thumbnailDir = '../uploads/thumbnails/';
if (!file_exists($thumbnailDir)) {
    @mkdir($thumbnailDir, 0777, true);
}
?>