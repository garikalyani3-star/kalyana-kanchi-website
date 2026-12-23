<?php
require 'db.php';
requirePost();
$in = input();
query('INSERT INTO enquiries (name, mobile, message) VALUES (?, ?, ?)',
    [text($in, 'name', 100), mobile($in), text($in, 'message', 1000)]);
respond(['success' => true]);
