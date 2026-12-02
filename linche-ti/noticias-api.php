<?php
declare(strict_types=1);
require_once __DIR__.'/edicao.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-cache');
echo json_encode(edicaoNoticias(), JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
