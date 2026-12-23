<?php
require 'db.php';
requirePost();
query('INSERT INTO visitors (mobile) VALUES (?) ON DUPLICATE KEY UPDATE last_visit = NOW()', [mobile(input())]);
respond(['success' => true]);
