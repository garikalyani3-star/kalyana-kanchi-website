<?php
require 'db.php';
respond([
    'success' => true,
    'settings' => query('SELECT phone, email, address, about FROM settings WHERE id = 1')->fetch(),
    'categories' => query('SELECT id, name FROM categories ORDER BY id')->fetchAll(),
    'sarees' => query('SELECT id, category_id, name, price, image FROM sarees ORDER BY id DESC')->fetchAll(),
]);
