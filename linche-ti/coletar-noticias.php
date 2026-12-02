<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require_once __DIR__.'/edicao.php';
$edicao = edicaoNoticias(true);
printf("Edição disponível: %d notícias.\n",count($edicao['materias']));
