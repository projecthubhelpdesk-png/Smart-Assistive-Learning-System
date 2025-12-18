<?php
/**
 * Analytics API
 * Tracks user activity and provides analytics for admin dashboard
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
    case 'track_watch':
        trackWatchTime($pdo);
        break;
    case 'track_video_start':
        trackVideoStart($pdo);
        break;
    case 'track_video_complete':
        trackVideoComplete($pdo);
        break;
    case 'get_user_stats':
        getUserStats($pdo);
        break;
    case 'get_admin_analytics':
        getAdminAnalytics($pdo);
        break;
    case 'get_user_activity':
        getUserActivity($pdo);
        break;
    default:
        echo json_encode(['success' => false, 'error' => 'Invalid action']);
}

// Track watch time for a video
function trackWatchTime($pdo) {
    $data = json_decode(file_get_contents('php://input'), true);
    
    $token = $data['token'] ?? '';
    $videoId = $data['video_id'] ?? 0;
    $watchTime = $data['watch_time'] ?? 0;
    
    $userId = getUserIdFromToken($pdo, $token);
    if (!$userId) {
        echo json_encode(['success' => false, 'error' => 'Not authenticated']);
        return;
    }
    
    // Update or insert watch history
    $stmt = $pdo->prepare("
        INSERT INTO user_watch_history (user_id, video_id, watch_time, last_watched) 
        VALUES (?, ?, ?, NOW())
        ON DUPLICATE KEY UPDATE 
            watch_time = watch_time + VALUES(watch_time),
            last_watched = NOW()
    ");
    $stmt->execute([$userId, $videoId, $watchTime]);
    
    echo json_encode(['success' => true]);
}

// Track when user starts watching a video
function trackVideoStart($pdo) {
    $data = json_decode(file_get_contents('php://input'), true);
    
    $token = $data['token'] ?? '';
    $videoId = $data['video_id'] ?? 0;
    
    $userId = getUserIdFromToken($pdo, $token);
    if (!$userId) {
        echo json_encode(['success' => false, 'error' => 'Not authenticated']);
        return;
    }
    
    // Log activity
    $stmt = $pdo->prepare("INSERT INTO user_activity_log (user_id, action, details, created_at) VALUES (?, 'video_start', ?, NOW())");
    $stmt->execute([$userId, "Started video ID: $videoId"]);
    
    // Update video view count
    $stmt = $pdo->prepare("UPDATE videos SET views = views + 1 WHERE id = ?");
    $stmt->execute([$videoId]);
    
    echo json_encode(['success' => true]);
}

// Track when user completes a video
function trackVideoComplete($pdo) {
    $data = json_decode(file_get_contents('php://input'), true);
    
    $token = $data['token'] ?? '';
    $videoId = $data['video_id'] ?? 0;
    
    $userId = getUserIdFromToken($pdo, $token);
    if (!$userId) {
        echo json_encode(['success' => false, 'error' => 'Not authenticated']);
        return;
    }
    
    // Mark as completed
    $stmt = $pdo->prepare("
        UPDATE user_watch_history 
        SET completed = 1, completed_at = NOW() 
        WHERE user_id = ? AND video_id = ?
    ");
    $stmt->execute([$userId, $videoId]);
    
    // Log activity
    $stmt = $pdo->prepare("INSERT INTO user_activity_log (user_id, action, details, created_at) VALUES (?, 'video_complete', ?, NOW())");
    $stmt->execute([$userId, "Completed video ID: $videoId"]);
    
    echo json_encode(['success' => true]);
}

// Get stats for a specific user
function getUserStats($pdo) {
    $token = $_GET['token'] ?? '';
    
    $userId = getUserIdFromToken($pdo, $token);
    if (!$userId) {
        echo json_encode(['success' => false, 'error' => 'Not authenticated']);
        return;
    }
    
    // Get user stats
    $stmt = $pdo->prepare("
        SELECT 
            COUNT(DISTINCT video_id) as videos_watched,
            SUM(watch_time) as total_watch_time,
            SUM(completed) as videos_completed
        FROM user_watch_history 
        WHERE user_id = ?
    ");
    $stmt->execute([$userId]);
    $stats = $stmt->fetch(PDO::FETCH_ASSOC);
    
    // Get recent activity
    $stmt = $pdo->prepare("
        SELECT action, details, created_at 
        FROM user_activity_log 
        WHERE user_id = ? 
        ORDER BY created_at DESC 
        LIMIT 10
    ");
    $stmt->execute([$userId]);
    $activity = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode([
        'success' => true,
        'stats' => [
            'videos_watched' => (int)($stats['videos_watched'] ?? 0),
            'total_watch_time' => (int)($stats['total_watch_time'] ?? 0),
            'videos_completed' => (int)($stats['videos_completed'] ?? 0)
        ],
        'recent_activity' => $activity
    ]);
}

// Get analytics for admin dashboard
function getAdminAnalytics($pdo) {
    // Total users
    $stmt = $pdo->query("SELECT COUNT(*) as total FROM users");
    $totalUsers = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    // Users by preference
    $stmt = $pdo->query("SELECT preference, COUNT(*) as count FROM users GROUP BY preference");
    $usersByPreference = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Active users (logged in last 7 days)
    $stmt = $pdo->query("SELECT COUNT(*) as total FROM users WHERE last_login > DATE_SUB(NOW(), INTERVAL 7 DAY)");
    $activeUsers = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    // Total watch time
    $stmt = $pdo->query("SELECT SUM(watch_time) as total FROM user_watch_history");
    $totalWatchTime = $stmt->fetch(PDO::FETCH_ASSOC)['total'] ?? 0;
    
    // Videos watched today
    $stmt = $pdo->query("SELECT COUNT(*) as total FROM user_watch_history WHERE DATE(last_watched) = CURDATE()");
    $videosToday = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    // New users this week
    $stmt = $pdo->query("SELECT COUNT(*) as total FROM users WHERE created_at > DATE_SUB(NOW(), INTERVAL 7 DAY)");
    $newUsersWeek = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    // Most watched videos
    $stmt = $pdo->query("
        SELECT v.id, v.title, v.views, COUNT(wh.id) as unique_viewers
        FROM videos v
        LEFT JOIN user_watch_history wh ON v.id = wh.video_id
        GROUP BY v.id
        ORDER BY v.views DESC
        LIMIT 10
    ");
    $topVideos = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // User registrations over time (last 30 days)
    $stmt = $pdo->query("
        SELECT DATE(created_at) as date, COUNT(*) as count 
        FROM users 
        WHERE created_at > DATE_SUB(NOW(), INTERVAL 30 DAY)
        GROUP BY DATE(created_at)
        ORDER BY date
    ");
    $registrationTrend = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Recent user activity
    $stmt = $pdo->query("
        SELECT u.name, u.email, a.action, a.details, a.created_at
        FROM user_activity_log a
        JOIN users u ON a.user_id = u.id
        ORDER BY a.created_at DESC
        LIMIT 20
    ");
    $recentActivity = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Users list with stats
    $stmt = $pdo->query("
        SELECT 
            u.id, u.name, u.email, u.preference, u.created_at, u.last_login,
            COUNT(DISTINCT wh.video_id) as videos_watched,
            COALESCE(SUM(wh.watch_time), 0) as total_watch_time
        FROM users u
        LEFT JOIN user_watch_history wh ON u.id = wh.user_id
        GROUP BY u.id
        ORDER BY u.created_at DESC
        LIMIT 50
    ");
    $usersList = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode([
        'success' => true,
        'analytics' => [
            'total_users' => (int)$totalUsers,
            'active_users' => (int)$activeUsers,
            'new_users_week' => (int)$newUsersWeek,
            'total_watch_time' => (int)$totalWatchTime,
            'videos_watched_today' => (int)$videosToday,
            'users_by_preference' => $usersByPreference,
            'top_videos' => $topVideos,
            'registration_trend' => $registrationTrend,
            'recent_activity' => $recentActivity,
            'users_list' => $usersList
        ]
    ]);
}

// Get activity for a specific user (admin view)
function getUserActivity($pdo) {
    $userId = $_GET['user_id'] ?? 0;
    
    if (!$userId) {
        echo json_encode(['success' => false, 'error' => 'User ID required']);
        return;
    }
    
    // Get user info
    $stmt = $pdo->prepare("SELECT id, name, email, preference, created_at, last_login FROM users WHERE id = ?");
    $stmt->execute([$userId]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$user) {
        echo json_encode(['success' => false, 'error' => 'User not found']);
        return;
    }
    
    // Get watch history
    $stmt = $pdo->prepare("
        SELECT wh.*, v.title as video_title
        FROM user_watch_history wh
        JOIN videos v ON wh.video_id = v.id
        WHERE wh.user_id = ?
        ORDER BY wh.last_watched DESC
    ");
    $stmt->execute([$userId]);
    $watchHistory = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get activity log
    $stmt = $pdo->prepare("
        SELECT * FROM user_activity_log 
        WHERE user_id = ? 
        ORDER BY created_at DESC 
        LIMIT 50
    ");
    $stmt->execute([$userId]);
    $activityLog = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode([
        'success' => true,
        'user' => $user,
        'watch_history' => $watchHistory,
        'activity_log' => $activityLog
    ]);
}

function getUserIdFromToken($pdo, $token) {
    if (empty($token)) return null;
    
    $stmt = $pdo->prepare("SELECT user_id FROM user_sessions WHERE token = ? AND expires_at > NOW()");
    $stmt->execute([$token]);
    $session = $stmt->fetch(PDO::FETCH_ASSOC);
    
    return $session ? $session['user_id'] : null;
}
?>
