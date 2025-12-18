<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: http://localhost:3000');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

$diagnostics = [
    'timestamp' => date('Y-m-d H:i:s'),
    'server_info' => [
        'server_name' => $_SERVER['SERVER_NAME'] ?? 'unknown',
        'server_port' => $_SERVER['SERVER_PORT'] ?? 'unknown',
        'document_root' => $_SERVER['DOCUMENT_ROOT'] ?? 'unknown',
        'script_name' => $_SERVER['SCRIPT_NAME'] ?? 'unknown'
    ],
    'php_info' => [
        'version' => phpversion(),
        'extensions' => [
            'pdo' => extension_loaded('pdo'),
            'pdo_mysql' => extension_loaded('pdo_mysql'),
            'json' => extension_loaded('json')
        ]
    ],
    'database' => [
        'connection' => false,
        'error' => null,
        'tables' => []
    ],
    'directories' => [
        'uploads' => [
            'exists' => is_dir('../uploads/videos/'),
            'writable' => is_writable('../uploads/videos/'),
            'path' => realpath('../uploads/videos/') ?: 'not found'
        ]
    ]
];

// Test database connection
try {
    $pdo = new PDO("mysql:host=localhost;dbname=inclusive_learning;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $diagnostics['database']['connection'] = true;
    
    // Check tables
    $stmt = $pdo->query("SHOW TABLES");
    $diagnostics['database']['tables'] = $stmt->fetchAll(PDO::FETCH_COLUMN);
    
} catch(PDOException $e) {
    $diagnostics['database']['error'] = $e->getMessage();
}

echo json_encode($diagnostics, JSON_PRETTY_PRINT);
?>