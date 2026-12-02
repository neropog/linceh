<?php
declare(strict_types=1);

const ABAS_REGISTROS = ['assistencia', 'erros'];

function consulta(PDO $db, string $sql, array $parametros = []): PDOStatement
{
    $resultado = $db->prepare($sql);
    $resultado->execute($parametros);
    return $resultado;
}

function campo(string $nome): string
{
    $valor = $_POST[$nome] ?? '';
    return is_string($valor) ? trim($valor) : '';
}

function ir(string $aba): void
{
    header('Location: portal.php?aba='.rawurlencode($aba), true, 303);
    exit;
}

function autenticar(PDO $db, bool $cadastro): int
{
    $usaPostgres = $db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'pgsql';
    $email = campo('email');
    $senha = $_POST['senha'] ?? '';
    if (!is_string($senha) || strlen($senha) > 72 || strlen($email) > 254 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        throw new DomainException('Confira seu e-mail e sua senha (até 72 bytes).');
    }

    if (!$cadastro) {
        $filtro = $usaPostgres ? 'LOWER(email) = LOWER(?)' : 'email = ?';
        $conta = consulta($db, 'SELECT id, senha FROM clientes WHERE '.$filtro, [$email])->fetch();
        if (!$conta || !password_verify($senha, $conta['senha'])) {
            throw new DomainException('E-mail ou senha incorretos.');
        }
        return (int) $conta['id'];
    }

    $nome = campo('nome');
    if (!$nome || mb_strlen($nome) > 80 || mb_strlen($senha) < 10) {
        throw new DomainException('Informe seu nome e uma senha com pelo menos 10 caracteres.');
    }
    try {
        $sql = 'INSERT INTO clientes (nome, email, senha) VALUES (?, ?, ?)';
        $registro = consulta($db, $usaPostgres ? $sql.' RETURNING id' : $sql, [
            $nome, $email, password_hash($senha, PASSWORD_DEFAULT),
        ]);
    } catch (PDOException $e) {
        if (in_array($e->getCode(), ['23000', '23505'], true)) {
            throw new DomainException('Este endereço já tem cadastro. Use a opção Entrar.');
        }
        throw $e;
    }
    return (int) ($usaPostgres ? $registro->fetchColumn() : $db->lastInsertId());
}

function processarAcao(PDO $db, int $id, string $aba, array $planos): void
{
    if (!hash_equals($_SESSION['token'], campo('token'))) {
        throw new DomainException('Recarregue a página e tente novamente.');
    }

    $acao = campo('acao');
    if ($acao === 'sair') {
        $_SESSION = [];
        session_destroy();
        $cookie = session_get_cookie_params();
        unset($cookie['lifetime']);
        setcookie(session_name(), '', $cookie + ['expires' => time() - 3600]);
        ir('inicio');
    }

    if (!$id) {
        if (!in_array($acao, ['entrar', 'cadastro'], true)) {
            throw new DomainException('Entre na sua conta para continuar.');
        }
        $cliente = autenticar($db, $acao === 'cadastro');
        session_regenerate_id(true);
        $_SESSION['cliente'] = $cliente;
        $_SESSION['token'] = bin2hex(random_bytes(32));
        ir($aba);
    }

    $plano = campo('plano');
    if ($acao === 'plano' && in_array($plano, $planos, true)) {
        consulta($db, 'UPDATE clientes SET plano = ? WHERE id = ?', [$plano, $id]);
        ir('planos');
    }

    if (!in_array($aba, ABAS_REGISTROS, true)) {
        return;
    }

    if ($acao === 'criar') {
        $descricao = campo('descricao');
        if (!$descricao || mb_strlen($descricao) > 1500) {
            throw new DomainException('Descreva a ocorrência em até 1.500 caracteres.');
        }
        consulta($db, 'INSERT INTO registros (cliente, tipo, descricao) VALUES (?, ?, ?)', [$id, $aba, $descricao]);
    } elseif ($acao === 'encerrar') {
        $registro = filter_var(campo('registro'), FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ($registro === false) {
            throw new DomainException('Chamado inválido.');
        }
        consulta($db, "UPDATE registros SET situacao = 'Encerrado' WHERE id = ? AND cliente = ? AND tipo = ?", [
            $registro, $id, $aba,
        ]);
    }
    ir($aba);
}
