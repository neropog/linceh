<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

$url = getenv('DATABASE_URL');
if ($url === false || $url === '') {
    exit;
}

require '/var/www/html/banco.php';

try {
    $db = abrirBanco();
    $db->beginTransaction();
    $db->query("SELECT pg_advisory_xact_lock(hashtext('linche-ti:schema'))");
    $schema = file_get_contents(__DIR__.'/banco-postgres.sql');
    if ($schema === false) {
        throw new RuntimeException('Esquema indisponível.');
    }
    $db->exec($schema);
    $db->commit();
    fwrite(STDOUT, "Esquema PostgreSQL pronto.\n");
} catch (Throwable $erro) {
    if (isset($db) && $db->inTransaction()) {
        $db->rollBack();
    }
    $codigo = $erro instanceof PDOException ? ' (SQLSTATE '.$erro->getCode().')' : '';
    fwrite(STDERR, "Falha ao preparar o PostgreSQL".$codigo.". Verifique DATABASE_URL e o banco.\n");
    exit(1);
}
