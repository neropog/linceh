<?php
declare(strict_types=1);
require_once __DIR__.'/edicao.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-cache');
if (($_SERVER['HTTP_ORIGIN'] ?? '') === 'https://linceh.onrender.com') {
    header('Access-Control-Allow-Origin: https://linceh.onrender.com');
}
header('Vary: Origin');
echo json_encode(edicaoNoticias(), JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
