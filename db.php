<?php
header('Content-Type: application/json');

set_exception_handler(function ($e) {
    error_log($e->getMessage());
    respond(['success' => false, 'error' => 'Server error'], 500);
});

function respond($data, $code = 200) {
    http_response_code($code);
    echo json_encode($data);
    exit;
}

function fail($message, $code = 422) {
    respond(['success' => false, 'error' => $message], $code);
}

function db() {
    static $pdo;
    if (!$pdo) {
        $c = require __DIR__ . (file_exists(__DIR__ . '/config.local.php') ? '/config.local.php' : '/config.sample.php');
        $pdo = new PDO("mysql:host={$c['host']};dbname={$c['name']};charset=utf8mb4", $c['user'], $c['pass'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
    }
    return $pdo;
}

function query($sql, $params = []) {
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    return $stmt;
}

function input() {
    if ($_POST) return $_POST;
    return json_decode(file_get_contents('php://input'), true) ?: [];
}

function text($data, $key, $max) {
    $v = trim(is_scalar($data[$key] ?? null) ? (string) $data[$key] : '');
    if ($v === '' || mb_strlen($v) > $max) fail("Invalid $key");
    return $v;
}

function mobile($data) {
    $m = text($data, 'mobile', 10);
    if (!preg_match('/^[6-9]\d{9}$/', $m)) fail('Invalid mobile number');
    return $m;
}

function requirePost() {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Method not allowed', 405);
}
