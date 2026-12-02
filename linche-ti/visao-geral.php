<?php
if (!isset($cliente) || !$cliente) { http_response_code(404); exit; }
$totais = consulta("SELECT COUNT(*) AS total,
    COUNT(CASE WHEN tipo='assistencia' AND situacao='Aberto' THEN 1 END) AS chamados,
    COUNT(CASE WHEN tipo='erros' AND situacao='Aberto' THEN 1 END) AS erros
    FROM registros WHERE cliente=?", [$id])->fetch();
$recentes = consulta('SELECT id,tipo,descricao,situacao,criado FROM registros
    WHERE cliente=? ORDER BY id DESC LIMIT 5', [$id])->fetchAll();
?>
<div class="boas-vindas">
  <div><p>Atendimento Linche TI</p><h2>Olá, <?=h(explode(' ',trim($cliente['nome']))[0])?>.</h2>
  <p>Consulte o andamento das solicitações ou fale com a equipe sobre um novo problema.</p></div>
  <a class="acao" href="?aba=assistencia">Abrir um chamado</a>
</div>
<div class="indicadores">
  <a href="?aba=assistencia"><span>Chamados abertos</span><strong><?=h($totais['chamados'])?></strong></a>
  <a href="?aba=erros"><span>Erros em aberto</span><strong><?=h($totais['erros'])?></strong></a>
  <a href="?aba=planos"><span>Plano da conta</span><b><?=h($cliente['plano'])?></b></a>
</div>
<section class="atividade">
  <header><h2>Últimas solicitações</h2><button type="button" onclick="window.print()">Imprimir resumo</button></header>
  <?php if (!$recentes): ?><p>Os chamados e erros que você registrar aparecerão aqui com número, data e situação.</p>
  <?php else: ?><ul><?php foreach ($recentes as $r): ?>
    <li><a href="?aba=<?=h($r['tipo'])?>#registro-<?=h($r['id'])?>">
      <small>#<?=h($r['id'])?> · <?=h(date('d/m/Y',strtotime($r['criado'])))?></small>
      <span><?=h(mb_strimwidth($r['descricao'],0,90,'…'))?></span>
      <b><?=h($r['situacao'])?></b></a></li>
  <?php endforeach ?></ul><?php endif ?>
</section>
