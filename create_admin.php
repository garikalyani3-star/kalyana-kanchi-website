<?php
// Command line only: php api/create_admin.php USERNAME PASSWORD
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require __DIR__ . '/db.php';

[, $username, $password] = array_pad($argv, 3, '');
if ($username === '' || strlen($password) < 8) {
    exit("Usage: php api/create_admin.php USERNAME PASSWORD (min 8 characters)\n");
}
query('INSERT INTO admins (username, password_hash) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), failed = 0, locked_until = NULL',
    [$username, password_hash($password, PASSWORD_DEFAULT)]);
echo "Admin saved\n";
