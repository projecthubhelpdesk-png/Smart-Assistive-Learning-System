<?php
require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // Get admin settings
    try {
        $stmt = $pdo->prepare("SELECT setting_key, setting_value FROM admin_settings");
        $stmt->execute();
        $settings = $stmt->fetchAll(PDO::FETCH_KEY_PAIR);
        
        // Decode JSON values
        foreach ($settings as $key => $value) {
            $settings[$key] = json_decode($value, true);
        }
        
        echo json_encode([
            'success' => true,
            'settings' => $settings
        ]);
        
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => $e->getMessage()]);
    }
    
} elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Save admin settings
    try {
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($input['settings'])) {
            throw new Exception('Settings data is required');
        }
        
        foreach ($input['settings'] as $key => $value) {
            $stmt = $pdo->prepare("
                INSERT INTO admin_settings (setting_key, setting_value) 
                VALUES (?, ?) 
                ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)
            ");
            $stmt->execute([$key, json_encode($value)]);
        }
        
        echo json_encode([
            'success' => true,
            'message' => 'Settings saved successfully'
        ]);
        
    } catch (Exception $e) {
        http_response_code(400);
        echo json_encode(['error' => $e->getMessage()]);
    }
    
} else {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
}
?>