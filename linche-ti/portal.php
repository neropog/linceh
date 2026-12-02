<?php
declare(strict_types=1);
session_name('linche_cliente');
session_set_cookie_params(['httponly'=>true, 'samesite'=>'Lax', 'path'=>'/', 'secure'=>getenv('RENDER') === 'true' || (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')]);
session_start();
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
$abas = ['inicio'=>'Visão geral','monitoramento'=>'Monitoramento','assistencia'=>'Assistência','planos'=>'Planos','erros'=>'Relatório de erros','noticias'=>'Notícias tech'];
$planos = ['Suporte e gestão','Proteção e backup','Infraestrutura completa'];
$aba = $_GET['aba'] ?? 'inicio';
if (!is_string($aba) || !isset($abas[$aba])) $aba = 'inicio';
$cadastro = ($_GET['acao'] ?? '') === 'cadastro';
$erro = '';
function h($valor) { return htmlspecialchars((string)$valor, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function campo($nome) { return is_string($_POST[$nome] ?? null) ? trim($_POST[$nome]) : ''; }
function ir($aba) { header('Location: portal.php?aba='.rawurlencode($aba), true, 303); exit; }
$_SESSION['token'] ??= bin2hex(random_bytes(32));
function token() { echo '<input type="hidden" name="token" value="'.h($_SESSION['token']).'">'; }
try {
  $opcoes = [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false];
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
    $cfg = json_decode(file_get_contents(getenv('LINCHE_CONFIG') ?: getenv('LOCALAPPDATA').'/LincheTI/banco.json'), true, 512, JSON_THROW_ON_ERROR);
    $usuario = $cfg['usuario'];
    $senhaBanco = $cfg['senha'];
  }
  $db = new PDO("mysql:host=$host;port=$porta;dbname=$banco;charset=utf8mb4", $usuario, $senhaBanco, $opcoes);
  function consulta($sql,$params=[]) { global $db; $q=$db->prepare($sql); $q->execute($params); return $q; }
  $id = $_SESSION['cliente'] ?? 0;
  if ($_SERVER['REQUEST_METHOD']==='POST') {
    if (!hash_equals($_SESSION['token'],campo('token'))) throw new DomainException('Recarregue a página e tente novamente.');
    $acao=campo('acao');
    if ($acao==='sair') { $_SESSION=[]; session_destroy(); setcookie(session_name(),'',time()-3600,'/'); ir('inicio'); }
    if (!$id && in_array($acao,['entrar','cadastro'],true)) {
      $email=campo('email'); $senha=$_POST['senha'] ?? '';
      if (!is_string($senha) || strlen($senha)>72 || !filter_var($email,FILTER_VALIDATE_EMAIL) || strlen($email)>254) throw new DomainException('Confira seu e-mail e sua senha (até 72 bytes).');
      if ($acao==='cadastro') {
        $nome=campo('nome');
        if (!$nome || mb_strlen($nome)>80 || mb_strlen($senha)<10) throw new DomainException('Informe seu nome e uma senha com pelo menos 10 caracteres.');
        try { consulta('INSERT INTO clientes(nome,email,senha) VALUES(?,?,?)',[$nome,$email,password_hash($senha,PASSWORD_DEFAULT)]); }
        catch(PDOException $e) { if ($e->getCode()==='23000') throw new DomainException('Este endereço já tem cadastro. Use a opção Entrar.'); throw $e; }
        $id=(int)$db->lastInsertId();
      } else {
        $conta=consulta('SELECT id,senha FROM clientes WHERE email=?',[$email])->fetch();
        if (!$conta || !password_verify($senha,$conta['senha'])) throw new DomainException('E-mail ou senha incorretos.');
        $id=$conta['id'];
      }
      session_regenerate_id(true); $_SESSION['cliente']=$id; $_SESSION['token']=bin2hex(random_bytes(32)); ir($aba);
    }
    if (!$id) throw new DomainException('Entre na sua conta para continuar.');
    if ($acao==='plano' && in_array(campo('plano'),$planos,true)) {
      consulta('UPDATE clientes SET plano=? WHERE id=?',[campo('plano'),$id]); ir('planos');
    }
    if (in_array($aba,['assistencia','erros'],true)) {
      if ($acao==='criar') {
        $descricao=campo('descricao');
        if (!$descricao || mb_strlen($descricao)>1500) throw new DomainException('Descreva a ocorrência em até 1.500 caracteres.');
        consulta('INSERT INTO registros(cliente,tipo,descricao) VALUES(?,?,?)',[$id,$aba,$descricao]);
      } elseif ($acao==='encerrar') {
        consulta("UPDATE registros SET situacao='Encerrado' WHERE id=? AND cliente=? AND tipo=?",[campo('registro'),$id,$aba]);
      }
      ir($aba);
    }
  }
} catch(DomainException $e) { $erro=$e->getMessage(); }
catch(Throwable $e) { http_response_code(503); $erro=(getenv('RENDER') === 'true' ? 'Banco indisponível. Tente novamente mais tarde.' : 'Banco indisponível. Execute iniciar.ps1 na pasta do projeto.'); }
$cliente = isset($db) && !empty($_SESSION['cliente']) ? consulta('SELECT nome,plano FROM clientes WHERE id=?',[$_SESSION['cliente']])->fetch() : null;
?><!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Área do cliente | Linche TI</title><link rel="icon" href="imagens/favicon-linche.jpg"><link rel="stylesheet" href="portal.css"><link rel="stylesheet" href="experiencia.css"><script src="experiencia.js" defer></script><link rel="stylesheet" href="acessibilidade.css"><script src="acessibilidade.js" defer></script></head>
<body class="portal"><a class="atalho-conteudo" href="#conteudo">Pular para o conteúdo</a><header class="topo"><a href="index.html" class="assinatura">Linche <b>TI</b></a><span>Área do cliente</span><button type="button" class="abrir-acessibilidade" aria-haspopup="dialog" hidden>Acessibilidade</button><?php if($cliente): ?><form method="post"><?php token(); ?><button name="acao" value="sair">Sair</button></form><?php endif ?></header>
<main class="portal-corpo" id="conteudo" tabindex="-1"><nav class="trilha" aria-label="Caminho de navegação"><a href="index.html">Linche TI</a> / Portal do cliente<?php if($cliente): ?> / <?=h($abas[$aba])?><?php endif ?></nav>
<?php if($erro): ?><p role="alert" class="alerta"><?=h($erro)?></p><?php endif ?>
<?php if(!$cliente): ?>
<div class="acesso"><section class="capa"><small>ATENDIMENTO CORPORATIVO</small><h1>Portal do cliente.</h1><p>Abra chamados, acompanhe o atendimento e consulte o histórico da sua empresa.</p></section>
<form method="post" class="ficha"><?php token(); ?><h2><?=$cadastro?'Criar uma conta':'Entrar no painel'?></h2>
<?php if($cadastro): ?><label>Nome<input name="nome" maxlength="80" autocomplete="name" required></label><?php endif ?>
<label>E-mail<input type="email" name="email" maxlength="254" required autocomplete="email"></label>
<label>Senha<input type="password" name="senha" required autocomplete="<?=$cadastro?'new-password':'current-password'?>" <?=$cadastro?'minlength="10"':''?>></label>
<?php if($cadastro): ?><small>Use pelo menos 10 caracteres.</small><?php endif ?>
<button name="acao" value="<?=$cadastro?'cadastro':'entrar'?>"><?=$cadastro?'Cadastrar e entrar':'Entrar'?></button>
<a href="portal.php<?=$cadastro?'':'?acao=cadastro'?>"><?=$cadastro?'Já tenho uma conta':'Criar minha conta'?></a>
<small>O acesso usa um cookie de sessão essencial.</small></form></div>
<?php else: ?><div class="console"><aside><small>Conta de <?=h($cliente['nome'])?></small><nav><?php foreach($abas as $chave=>$titulo): ?><a href="?aba=<?=$chave?>" <?=$aba===$chave?'aria-current="page"':''?>><?=$titulo?></a><?php endforeach ?></nav></aside><section class="conteudo"><h1><?=$abas[$aba]?></h1>
<?php if($aba==='inicio'): require __DIR__.'/visao-geral.php'; ?>
<?php elseif($aba==='monitoramento'):
$inicio=microtime(true); consulta('SELECT 1'); $ms=round((microtime(true)-$inicio)*1000,1);
?><p>Leitura do portal local em <?=h((new DateTime('now',new DateTimeZone('America/Sao_Paulo')))->format('d/m/Y H:i:s'))?>.</p>
<div class="metricas"><article><small>Banco de dados</small><h2>Conectado</h2><p>Consulta ao MariaDB em <?=h($ms)?> ms</p></article><article><small>Servidor local</small><h2>PHP <?=h(PHP_MAJOR_VERSION.'.'.PHP_MINOR_VERSION)?></h2><p>Aplicação respondendo pelo XAMPP</p></article></div><a class="acao" href="?aba=monitoramento">Atualizar leitura</a><p>Equipamentos externos ainda não estão integrados.</p>
<?php elseif($aba==='assistencia' || $aba==='erros'): $suporte=$aba==='assistencia'; ?>
<p><?=$suporte?'Abra um chamado e acompanhe os registros desta conta.':'Registre o erro, a tela afetada e o que aconteceu antes da falha.'?></p>
<form class="ficha" method="post"><?php token(); ?><label><?=$suporte?'Descrição do chamado':'Descrição do erro'?><textarea name="descricao" required maxlength="1500" rows="3"></textarea></label><button name="acao" value="criar"><?=$suporte?'Abrir chamado':'Registrar erro'?></button></form>
<h2>Histórico</h2><?php $registros=consulta('SELECT * FROM registros WHERE cliente=? AND tipo=? ORDER BY id DESC',[$id,$aba])->fetchAll(); if(!$registros): ?><p>Nenhum registro nesta área.</p><?php endif; foreach($registros as $r): ?><article class="registro" id="registro-<?=h($r['id'])?>"><small>#<?=h($r['id'])?> · <?=h($r['situacao'])?> · <?=h($r['criado'])?></small><p><?=nl2br(h($r['descricao']))?></p><?php if($r['situacao']==='Aberto'): ?><form method="post"><?php token(); ?><input type="hidden" name="registro" value="<?=h($r['id'])?>"><button name="acao" value="encerrar">Encerrar registro</button></form><?php endif ?></article><?php endforeach ?>
<?php elseif($aba==='planos'): ?><p>Seleção atual · <strong><?=h($cliente['plano'])?></strong></p><p>Opções demonstrativas do projeto acadêmico. A escolha fica registrada nesta conta, sem contratação ou cobrança.</p>
<form class="ficha" method="post"><?php token(); ?><label>Perfil de serviço<select name="plano"><?php foreach($planos as $plano): ?><option <?=$cliente['plano']===$plano?'selected':''?>><?=h($plano)?></option><?php endforeach ?></select></label><p>Suporte e gestão cobre usuários e ativos. Proteção e backup reúne segurança e recuperação. Infraestrutura completa acrescenta redes e nuvem.</p><button name="acao" value="plano">Salvar seleção</button></form>
<?php else: require __DIR__.'/leitura-noticias.php'; ?><?php endif ?></section></div><?php endif ?></main></body></html>
