<?php
declare(strict_types=1);

require_once __DIR__.'/acoes-portal.php';
require_once __DIR__.'/banco.php';

$noRender = getenv('RENDER') === 'true';
session_name('linche_cliente');
session_set_cookie_params([
    'httponly' => true,
    'samesite' => 'Lax',
    'path' => '/',
    'secure' => $noRender || (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off'),
]);
session_start();
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

$abas = [
    'inicio' => 'Visão geral',
    'monitoramento' => 'Monitoramento',
    'assistencia' => 'Assistência',
    'planos' => 'Planos',
    'erros' => 'Relatório de erros',
    'noticias' => 'Notícias tech',
];
$planos = ['Suporte e gestão', 'Proteção e backup', 'Infraestrutura completa'];
$aba = $_GET['aba'] ?? 'inicio';
if (!is_string($aba) || !isset($abas[$aba])) {
    $aba = 'inicio';
}
$cadastro = ($_GET['acao'] ?? '') === 'cadastro';
$id = (int) ($_SESSION['cliente'] ?? 0);
$_SESSION['token'] ??= bin2hex(random_bytes(32));

function h(string|int|float $valor): string
{
    return htmlspecialchars((string) $valor, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function token(): void
{
    echo '<input type="hidden" name="token" value="'.h($_SESSION['token']).'">';
}

$erro = '';
$cliente = null;
try {
    $db = abrirBanco();
    try {
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            processarAcao($db, $id, $aba, $planos);
        }
    } catch (DomainException $e) {
        $erro = $e->getMessage();
    }

    if ($id) {
        $cliente = consulta($db, 'SELECT nome, plano FROM clientes WHERE id = ?', [$id])->fetch();
        if ($cliente) {
            if ($aba === 'inicio') {
                $totais = consulta($db, "SELECT
                    COUNT(CASE WHEN tipo = 'assistencia' AND situacao = 'Aberto' THEN 1 END) AS chamados,
                    COUNT(CASE WHEN tipo = 'erros' AND situacao = 'Aberto' THEN 1 END) AS erros
                    FROM registros WHERE cliente = ?", [$id])->fetch();
                $recentes = consulta($db, 'SELECT id, tipo, descricao, situacao, criado FROM registros
                    WHERE cliente = ? ORDER BY id DESC LIMIT 5', [$id])->fetchAll();
            } elseif ($aba === 'monitoramento') {
                $inicio = microtime(true);
                consulta($db, 'SELECT 1');
                $ms = round((microtime(true) - $inicio) * 1000, 1);
            } elseif (in_array($aba, ABAS_REGISTROS, true)) {
                $registros = consulta($db, 'SELECT id, descricao, situacao, criado FROM registros
                    WHERE cliente = ? AND tipo = ? ORDER BY id DESC', [$id, $aba])->fetchAll();
            }
        }
    }
} catch (Throwable $e) {
    http_response_code(503);
    $cliente = null;
    $erro = $noRender
        ? 'Banco indisponível. Tente novamente mais tarde.'
        : 'Banco indisponível. Execute iniciar.ps1 na pasta do projeto.';
}
?>
<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Área do cliente | Linche TI</title>
  <link rel="icon" href="imagens/favicon-linche.jpg">
  <script src="script.js?v=unificado"></script>
  <link rel="stylesheet" href="aparencia.css?v=invasao">
  <link rel="stylesheet" href="portal.css?v=invasao">
  <link rel="stylesheet" href="experiencia.css?v=invasao">
  <link rel="stylesheet" href="acessibilidade.css?v=invasao">
</head>
<body class="portal" data-assistente>
  <a class="atalho-conteudo" href="#conteudo">Pular para o conteúdo</a>
  <header class="topo">
    <a href="index.html" class="assinatura" data-site-publico>Linche <span class="marca-ti">TI</span></a>
    <span>Área do cliente</span>
    <button type="button" class="abrir-acessibilidade" aria-haspopup="dialog" hidden>Acessibilidade</button>
    <button class="control tema" id="alternar-tema" type="button" aria-label="Modo escuro" aria-pressed="false" title="Modo escuro" hidden>
      <span class="tema-lua" aria-hidden="true">☾</span>
      <span class="tema-sol" aria-hidden="true">☼</span>
    </button>
    <?php if ($cliente): ?>
      <form method="post">
        <?php token(); ?>
        <button name="acao" value="sair">Sair</button>
      </form>
    <?php endif ?>
  </header>
  <main class="portal-corpo" id="conteudo" tabindex="-1">
    <nav class="trilha" aria-label="Caminho de navegação"><a href="index.html" data-site-publico>Linche TI</a> / Portal do cliente<?php if ($cliente): ?> / <?= h($abas[$aba]) ?><?php endif ?></nav>
    <?php if ($erro): ?>
      <p role="alert" class="alerta"><?= h($erro) ?></p>
    <?php endif ?>

    <?php if (!$cliente): ?>
      <div class="acesso">
        <section class="capa">
          <small>ATENDIMENTO CORPORATIVO</small>
          <h1>Portal do cliente.</h1>
          <p>Abra chamados, acompanhe o atendimento e consulte o histórico da sua empresa.</p>
        </section>
        <form method="post" class="ficha">
          <?php token(); ?>
          <h2><?= $cadastro ? 'Criar uma conta' : 'Entrar no painel' ?></h2>
          <?php if ($cadastro): ?>
            <label>Nome<input name="nome" maxlength="80" autocomplete="name" required></label>
          <?php endif ?>
          <label>E-mail<input type="email" name="email" maxlength="254" required autocomplete="email"></label>
          <label>Senha<input type="password" name="senha" required autocomplete="<?= $cadastro ? 'new-password' : 'current-password' ?>" <?= $cadastro ? 'minlength="10"' : '' ?>></label>
          <?php if ($cadastro): ?>
            <small>Use pelo menos 10 caracteres.</small>
          <?php endif ?>
          <button name="acao" value="<?= $cadastro ? 'cadastro' : 'entrar' ?>"><?= $cadastro ? 'Cadastrar e entrar' : 'Entrar' ?></button>
          <a href="portal.php<?= $cadastro ? '' : '?acao=cadastro' ?>"><?= $cadastro ? 'Já tenho uma conta' : 'Criar minha conta' ?></a>
          <small>O acesso usa um cookie de sessão essencial.</small>
        </form>
      </div>
    <?php else: ?>
      <div class="console">
        <aside>
          <small>Conta de <?= h($cliente['nome']) ?></small>
          <nav>
            <?php foreach ($abas as $chave => $titulo): ?>
              <a href="?aba=<?= $chave ?>" <?= $aba === $chave ? 'aria-current="page"' : '' ?>><?= $titulo ?></a>
            <?php endforeach ?>
          </nav>
        </aside>
        <section class="conteudo">
          <h1><?= $abas[$aba] ?></h1>
          <?php if ($aba === 'inicio'): ?>
            <?php require __DIR__.'/visao-geral.php'; ?>
          <?php elseif ($aba === 'monitoramento'): ?>
            <p>Leitura do portal em <?= h((new DateTimeImmutable('now', new DateTimeZone('America/Sao_Paulo')))->format('d/m/Y H:i:s')) ?>.</p>
            <div class="metricas">
              <article>
                <small>Banco de dados</small>
                <h2>Conectado</h2>
                <p>Consulta ao <?= $db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'pgsql' ? 'PostgreSQL' : 'MariaDB' ?> em <?= h($ms) ?> ms</p>
              </article>
              <article>
                <small><?= $noRender ? 'Servidor web' : 'Servidor local' ?></small>
                <h2>PHP <?= h(PHP_MAJOR_VERSION.'.'.PHP_MINOR_VERSION) ?></h2>
                <p>Aplicação respondendo pelo <?= $noRender ? 'Render' : 'XAMPP' ?></p>
              </article>
            </div>
            <a class="acao" href="?aba=monitoramento">Atualizar leitura</a>
            <p>Equipamentos externos ainda não estão integrados.</p>
          <?php elseif (in_array($aba, ABAS_REGISTROS, true)): ?>
            <?php $suporte = $aba === 'assistencia'; ?>
            <p><?= $suporte ? 'Abra um chamado e acompanhe os registros desta conta.' : 'Registre o erro, a tela afetada e o que aconteceu antes da falha.' ?></p>
            <form class="ficha" method="post">
              <?php token(); ?>
              <label><?= $suporte ? 'Descrição do chamado' : 'Descrição do erro' ?><textarea name="descricao" required maxlength="1500" rows="3"></textarea></label>
              <button name="acao" value="criar"><?= $suporte ? 'Abrir chamado' : 'Registrar erro' ?></button>
            </form>
            <h2>Histórico</h2>
            <?php if (!$registros): ?>
              <p>Nenhum registro nesta área.</p>
            <?php endif ?>
            <?php foreach ($registros as $registro): ?>
              <article class="registro" id="registro-<?= h($registro['id']) ?>">
                <small>#<?= h($registro['id']) ?> · <?= h($registro['situacao']) ?> · <?= h($registro['criado']) ?></small>
                <p><?= nl2br(h($registro['descricao'])) ?></p>
                <?php if ($registro['situacao'] === 'Aberto'): ?>
                  <form method="post">
                    <?php token(); ?>
                    <input type="hidden" name="registro" value="<?= h($registro['id']) ?>">
                    <button name="acao" value="encerrar">Encerrar registro</button>
                  </form>
                <?php endif ?>
              </article>
            <?php endforeach ?>
          <?php elseif ($aba === 'planos'): ?>
            <p>Seleção atual · <strong><?= h($cliente['plano']) ?></strong></p>
            <p>A escolha fica registrada nesta conta, sem contratação ou cobrança.</p>
            <form class="ficha" method="post">
              <?php token(); ?>
              <label>Perfil de serviço<select name="plano">
                <?php foreach ($planos as $plano): ?>
                  <option <?= $cliente['plano'] === $plano ? 'selected' : '' ?>><?= h($plano) ?></option>
                <?php endforeach ?>
              </select></label>
              <p>Suporte e gestão cobre usuários e ativos. Proteção e backup reúne segurança e recuperação. Infraestrutura completa acrescenta redes e nuvem.</p>
              <button name="acao" value="plano">Salvar seleção</button>
            </form>
          <?php else: ?>
            <?php require __DIR__.'/leitura-noticias.php'; ?>
          <?php endif ?>
        </section>
      </div>
    <?php endif ?>
  </main>
</body>
</html>
