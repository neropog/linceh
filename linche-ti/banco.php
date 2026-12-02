<?php
declare(strict_types=1);

require_once __DIR__.'/configuracao.php';

function abrirBanco(): PDO {
    $opcoes = [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false];
    $url = getenv('DATABASE_URL');
    if ($url !== false && $url !== '') {
        $partes = parse_url($url);
        if (!$partes || !in_array($partes['scheme'] ?? '', ['postgres', 'postgresql'], true)
            || !isset($partes['user'], $partes['pass'], $partes['host'], $partes['path'])) {
            throw new RuntimeException('URL do PostgreSQL inválida.');
        }
        $hostPg = $partes['host'];
        $portaPg = $partes['port'] ?? 5432;
        $nomePg = rawurldecode(substr($partes['path'], 1));
        parse_str($partes['query'] ?? '', $parametros);
        $ssl = $parametros['sslmode'] ?? 'prefer';
        if (!preg_match('/^[a-z0-9.-]+$/iD', $hostPg)
            || !preg_match('/^[a-z0-9_.-]+$/iD', $nomePg)
            || $portaPg < 1 || $portaPg > 65535
            || !in_array($ssl, ['prefer', 'require', 'verify-ca', 'verify-full'], true)) {
            throw new RuntimeException('Parâmetros do PostgreSQL inválidos.');
        }
        return new PDO(
            "pgsql:host=$hostPg;port=$portaPg;dbname=$nomePg;sslmode=$ssl;connect_timeout=5",
            rawurldecode($partes['user']),
            rawurldecode($partes['pass']),
            $opcoes
        );
    }

    $host = getenv('DB_HOST');
    if ($host !== false && $host !== '') {
      $porta = getenv('DB_PORT') ?: '3306';
      $banco = getenv('DB_NAME') ?: 'linche_portal';
      $usuario = getenv('DB_USER');
      $senhaBanco = getenv('DB_PASSWORD');
      if ($usuario === false || $senhaBanco === false) {
        throw new RuntimeException('Configuração do banco incompleta.');
      }
      $opcoes[PDO::MYSQL_ATTR_SSL_CA] = getenv('DB_SSL_CA') ?: '/etc/ssl/certs/ca-certificates.crt';
      $opcoes[PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT] = true;
    } else {
      $host = '127.0.0.1';
      $porta = '3306';
      $banco = 'linche_portal';
      $arquivo = caminhoConfiguracao();
      if (!is_file($arquivo) || ($json = file_get_contents($arquivo)) === false) {
        throw new RuntimeException('Configuração do banco indisponível.');
      }
      $cfg = json_decode($json, true, 512, JSON_THROW_ON_ERROR);
      $usuario = $cfg['usuario'];
      $senhaBanco = $cfg['senha'];
    }
    return new PDO("mysql:host=$host;port=$porta;dbname=$banco;charset=utf8mb4", $usuario, $senhaBanco, $opcoes);
}
