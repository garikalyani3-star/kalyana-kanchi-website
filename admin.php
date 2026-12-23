<?php
require 'db.php';

session_set_cookie_params([
    'httponly' => true,
    'samesite' => 'Strict',
    'secure' => !empty($_SERVER['HTTPS']),
]);
session_start();

$action = $_GET['action'] ?? '';

// Writes must be POST with a custom header, which other sites cannot send
if ($action !== 'data') {
    requirePost();
    if (($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'kk') fail('Forbidden', 403);
}

$in = input();

if ($action === 'login') {
    $user = query('SELECT *, locked_until > NOW() AS locked FROM admins WHERE username = ?',
        [text($in, 'username', 50)])->fetch();
    if ($user && $user['locked']) fail('Too many attempts. Try after 15 minutes', 429);
    if (!$user || !password_verify((string) ($in['password'] ?? ''), $user['password_hash'])) {
        if ($user) {
            query('UPDATE admins SET locked_until = IF(failed >= 4, NOW() + INTERVAL 15 MINUTE, NULL),
                   failed = IF(failed >= 4, 0, failed + 1) WHERE id = ?', [$user['id']]);
        }
        fail('Wrong username or password', 401);
    }
    query('UPDATE admins SET failed = 0, locked_until = NULL WHERE id = ?', [$user['id']]);
    session_regenerate_id(true);
    $_SESSION['admin'] = $user['id'];
    respond(['success' => true]);
}

if (empty($_SESSION['admin'])) fail('Login required', 401);

function saveImage() {
    $f = $_FILES['image'] ?? null;
    if (!$f || $f['error'] === UPLOAD_ERR_NO_FILE) return null;
    if ($f['error'] !== UPLOAD_ERR_OK || $f['size'] > 2 * 1024 * 1024) fail('Image must be under 2 MB');
    $types = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    $ext = $types[mime_content_type($f['tmp_name'])] ?? null;
    if (!$ext) fail('Only JPG, PNG or WEBP images');
    $path = 'uploads/' . bin2hex(random_bytes(12)) . ".$ext";
    if (!move_uploaded_file($f['tmp_name'], __DIR__ . "/$path")) fail('Upload failed', 500);
    return $path;
}

function removeImage($id) {
    $image = query('SELECT image FROM sarees WHERE id = ?', [$id])->fetchColumn();
    if ($image && is_file(__DIR__ . "/$image")) unlink(__DIR__ . "/$image");
}

$id = (int) ($in['id'] ?? 0);

switch ($action) {
    case 'data':
        respond([
            'success' => true,
            'visitors' => query('SELECT id, mobile, created_at, last_visit FROM visitors ORDER BY last_visit DESC')->fetchAll(),
            'enquiries' => query('SELECT * FROM enquiries ORDER BY id DESC')->fetchAll(),
        ]);

    case 'saveSaree':
        $name = text($in, 'name', 150);
        $category = (int) ($in['category_id'] ?? 0);
        $price = (float) ($in['price'] ?? 0);
        if ($price <= 0 || $price > 9999999) fail('Invalid price');
        if (!query('SELECT 1 FROM categories WHERE id = ?', [$category])->fetch()) fail('Invalid category');
        $image = saveImage();
        if ($id) {
            if ($image) removeImage($id);
            query('UPDATE sarees SET category_id = ?, name = ?, price = ?, image = COALESCE(?, image) WHERE id = ?',
                [$category, $name, $price, $image, $id]);
        } else {
            query('INSERT INTO sarees (category_id, name, price, image) VALUES (?, ?, ?, ?)',
                [$category, $name, $price, $image]);
        }
        break;

    case 'deleteSaree':
        removeImage($id);
        query('DELETE FROM sarees WHERE id = ?', [$id]);
        break;

    case 'addCategory':
        $name = text($in, 'name', 80);
        if (query('SELECT 1 FROM categories WHERE name = ?', [$name])->fetch()) fail('Category already exists');
        query('INSERT INTO categories (name) VALUES (?)', [$name]);
        break;

    case 'deleteCategory':
        if (query('SELECT 1 FROM sarees WHERE category_id = ?', [$id])->fetch()) fail('Delete its sarees first');
        query('DELETE FROM categories WHERE id = ?', [$id]);
        break;

    case 'saveSettings':
        query('UPDATE settings SET phone = ?, email = ?, address = ?, about = ? WHERE id = 1',
            [text($in, 'phone', 30), text($in, 'email', 100), text($in, 'address', 300), text($in, 'about', 2000)]);
        break;

    case 'logout':
        session_destroy();
        break;

    default:
        fail('Unknown action', 404);
}

respond(['success' => true]);
