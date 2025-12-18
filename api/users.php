<?php
/**
 * User Authentication API
 * Handles login, register, and session management
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once 'config.php';

$action = $_GET['action'] ?? $_POST['action'] ?? '';

switch ($action) {
    case 'register':
        registerUser($pdo);
        break;
    case 'login':
        loginUser($pdo);
        break;
    case 'logout':
        logoutUser($pdo);
        break;
    case 'check':
        checkSession($pdo);
        break;
    case 'profile':
        getProfile($pdo);
        break;
    default:
        echo json_encode(['success' => false, 'error' => 'Invalid action']);
}

function registerUser($pdo) {
    $data = json_decode(file_get_contents('php://input'), true);
    
    $name = trim($data['name'] ?? '');
    $email = trim($data['email'] ?? '');
    $password = $data['password'] ?? '';
    $preference = $data['preference'] ?? 'general';
    
    if (empty($name) || empty($email) || empty($password)) {
        echo json_encode(['success' => false, 'error' => 'All fields are required']);
        return;
    }
    
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        echo json_encode(['success' => false, 'error' => 'Invalid email format']);
        return;
    }
    
    if (strlen($password) < 6) {
        echo json_encode(['success' => false, 'error' => 'Password must be at least 6 characters']);
        return;
    }
    
    // Check if email exists
    $stmt = $pdo->prepare("SELECT id FROM users WHERE email = ?");
    $stmt->execute([$email]);
    if ($stmt->fetch()) {
        echo json_encode(['success' => false, 'error' => 'Email already registered']);
        return;
    }
    
    // Create user
    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
    $stmt = $pdo->prepare("INSERT INTO users (name, email, password, preference, created_at) VALUES (?, ?, ?, ?, NOW())");
    
    try {
        $stmt->execute([$name, $email, $hashedPassword, $preference]);
        $userId = $pdo->lastInsertId();
        
        // Create session token
        $token = bin2hex(random_bytes(32));
        $stmt = $pdo->prepare("INSERT INTO user_sessions (user_id, token, created_at, expires_at) VALUES (?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 7 DAY))");
        $stmt->execute([$userId, $token]);
        
        // Log registration
        logActivity($pdo, $userId, 'register', 'User registered');
        
        echo json_encode([
            'success' => true,
            'user' => [
                'id' => $userId,
                'name' => $name,
                'email' => $email,
                'preference' => $preference
            ],
            'token' => $token
        ]);
    } catch (Exception $e) {
        echo json_encode(['success' => false, 'error' => 'Registration failed']);
    }
}

function loginUser($pdo) {
    $data = json_decode(file_get_contents('php://input'), true);
    
    $email = trim($data['email'] ?? '');
    $password = $data['password'] ?? '';
    
    if (empty($email) || empty($password)) {
        echo json_encode(['success' => false, 'error' => 'Email and password required']);
        return;
    }
    
    $stmt = $pdo->prepare("SELECT * FROM users WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$user || !password_verify($password, $user['password'])) {
        echo json_encode(['success' => false, 'error' => 'Invalid email or password']);
        return;
    }
    
    // Create session token
    $token = bin2hex(random_bytes(32));
    $stmt = $pdo->prepare("INSERT INTO user_sessions (user_id, token, created_at, expires_at) VALUES (?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 7 DAY))");
    $stmt->execute([$user['id'], $token]);
    
    // Update last login
    $stmt = $pdo->prepare("UPDATE users SET last_login = NOW() WHERE id = ?");
    $stmt->execute([$user['id']]);
    
    // Log login
    logActivity($pdo, $user['id'], 'login', 'User logged in');
    
    echo json_encode([
        'success' => true,
        'user' => [
            'id' => $user['id'],
            'name' => $user['name'],
            'email' => $user['email'],
            'preference' => $user['preference']
        ],
        'token' => $token
    ]);
}

function logoutUser($pdo) {
    $data = json_decode(file_get_contents('php://input'), true);
    $token = $data['token'] ?? '';
    
    if ($token) {
        // Get user ID before deleting session
        $stmt = $pdo->prepare("SELECT user_id FROM user_sessions WHERE token = ?");
        $stmt->execute([$token]);
        $session = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($session) {
            logActivity($pdo, $session['user_id'], 'logout', 'User logged out');
        }
        
        $stmt = $pdo->prepare("DELETE FROM user_sessions WHERE token = ?");
        $stmt->execute([$token]);
    }
    
    echo json_encode(['success' => true]);
}

function checkSession($pdo) {
    $token = $_GET['token'] ?? '';
    
    if (empty($token)) {
        echo json_encode(['success' => false, 'error' => 'No token provided']);
        return;
    }
    
    $stmt = $pdo->prepare("
        SELECT u.* FROM users u 
        JOIN user_sessions s ON u.id = s.user_id 
        WHERE s.token = ? AND s.expires_at > NOW()
    ");
    $stmt->execute([$token]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($user) {
        echo json_encode([
            'success' => true,
            'user' => [
                'id' => $user['id'],
                'name' => $user['name'],
                'email' => $user['email'],
                'preference' => $user['preference']
            ]
        ]);
    } else {
        echo json_encode(['success' => false, 'error' => 'Invalid or expired session']);
    }
}

function getProfile($pdo) {
    $token = $_GET['token'] ?? '';
    
    $stmt = $pdo->prepare("
        SELECT u.*, 
            (SELECT COUNT(*) FROM user_watch_history WHERE user_id = u.id) as videos_watched,
            (SELECT SUM(watch_time) FROM user_watch_history WHERE user_id = u.id) as total_watch_time
        FROM users u 
        JOIN user_sessions s ON u.id = s.user_id 
        WHERE s.token = ? AND s.expires_at > NOW()
    ");
    $stmt->execute([$token]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($user) {
        echo json_encode([
            'success' => true,
            'profile' => [
                'id' => $user['id'],
                'name' => $user['name'],
                'email' => $user['email'],
                'preference' => $user['preference'],
                'created_at' => $user['created_at'],
                'videos_watched' => (int)$user['videos_watched'],
                'total_watch_time' => (int)$user['total_watch_time']
            ]
        ]);
    } else {
        echo json_encode(['success' => false, 'error' => 'Not authenticated']);
    }
}

function logActivity($pdo, $userId, $action, $details = '') {
    $stmt = $pdo->prepare("INSERT INTO user_activity_log (user_id, action, details, created_at) VALUES (?, ?, ?, NOW())");
    $stmt->execute([$userId, $action, $details]);
}
?>
