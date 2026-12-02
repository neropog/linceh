<?php
if (empty($cliente)) { http_response_code(404); exit; }
require_once __DIR__.'/edicao.php';
$materias = edicaoNoticias()['materias'];
?>
<script src="atualizar-leitura.js" defer></script>
<div class="leitura">
<p>Esta edição reúne <?=count($materias)?> publicações, da mais recente à mais antiga. Cada seção traz uma breve apresentação da matéria e a referência para leitura integral.</p>
<details class="sumario" id="sumario"><summary>Índice da edição (<?=count($materias)?>)</summary>
<ol><?php foreach ($materias as $i=>$n): ?>
<li><a href="#materia-<?=substr(sha1($n['url']),0,12)?>"><?=h($n['titulo'])?></a></li>
<?php endforeach ?></ol></details>
<?php foreach ($materias as $i=>$n): $ancora=substr(sha1($n['url']),0,12); ?>
<article id="materia-<?=$ancora?>">
<header><small><?=h($n['data'])?> · <?=h($n['area'])?> · <?=h($n['fonte'])?></small>
<h2><?=h($n['titulo'])?></h2></header>
<p><?=h($n['contexto'])?> <sup><a href="#ref-<?=$ancora?>" aria-label="Referência <?=$i+1?>">[<?=$i+1?>]</a></sup></p>
<details class="detalhes-noticia"><summary>Detalhes da publicação</summary>
<div class="ficha-noticia">
<?php if (!empty($n['autor'])): ?><p><strong>Autoria</strong> <?=h($n['autor'])?></p><?php endif ?>
<?php if (!empty($n['topicos'])): ?><p><strong>Assuntos da fonte</strong> <?=h(implode(' · ',$n['topicos']))?></p><?php endif ?>
<?php if (isset($n['autor'],$n['publicacao'])): ?><p><strong>Publicação</strong> <?=h((new DateTimeImmutable('@'.$n['publicacao']))->setTimezone(new DateTimeZone('America/Sao_Paulo'))->format('d/m/Y H:i'))?> (Brasília)</p><?php endif ?>
<a href="<?=h($n['url'])?>">Ler a matéria em <?=h($n['fonte'])?></a>
</div></details>
</article>
<?php endforeach ?>
<section class="referencias"><h2>Referências</h2><ol><?php foreach ($materias as $n): ?>
<li id="ref-<?=substr(sha1($n['url']),0,12)?>"><a href="<?=h($n['url'])?>"><?=h($n['titulo'])?></a>. <?=h($n['fonte'])?>, <?=h($n['data'])?>.</li>
<?php endforeach ?></ol><a href="#sumario">Voltar ao índice</a></section>
</div>
