<?php
declare(strict_types=1);

require_once __DIR__.'/rss.php';

function extrairMaterias(string $texto, string $nome, string $dominio): array
{
    $novas = [];
    foreach (itensFeed($texto, LIBXML_NOCDATA) as $item) {
        $url = trim((string)$item->link);
        $host = strtolower(parse_url($url, PHP_URL_HOST) ?: '');
        $publicacao = strtotime((string)$item->pubDate);
        $titulo = limparFeed((string)$item->title);
        if (!$titulo || !$publicacao || $publicacao > time()) continue;
        if (parse_url($url, PHP_URL_SCHEME) !== 'https' || !dominioDaFonte($host, $dominio)) continue;
        $caminho = parse_url($url, PHP_URL_PATH) ?: '';
        if ($dominio === 'tecnoblog.net' && !str_starts_with($caminho,'/noticias/')) continue;
        if (preg_match('~^/(ofertas|games|entretenimento)/~',$caminho)) continue;
        $html = preg_replace('~<figure\b[^>]*>.*?</figure>~is','',(string)$item->description);
        if (preg_match('~<p\b[^>]*>(.+?)</p>~is',$html,$paragrafo)) $html = $paragrafo[1];
        $descricao = limparFeed($html);
        // Muitos artigos da AWS começam pela assinatura dos autores.
        $descricao = preg_replace('/^Por .{3,260}?[.!?]\s+(?=\p{Lu})/u','',$descricao);
        $descricao = preg_replace('/\s+(?:The post|O post) .+$/iu','',$descricao);
        $frases = preg_split('/(?<=[.!?])\s+(?=\p{Lu})/u', $descricao, 3);
        $trecho = implode(' ',array_slice($frases,0,2));
        if (mb_strlen($trecho)>500) {
            $trecho = preg_replace('/\s+\S*$/u','',mb_substr($trecho,0,500)).'…';
        }
        $assunto = mb_strtolower($titulo.' '.$descricao);
        $area = match (true) {
            (bool)preg_match('/backup|recuperação|armazenamento/u',$assunto) => 'Nuvem e backup',
            (bool)preg_match('/segurança|ameaça|proteção|monitoramento/u',$assunto) => 'Segurança e monitoramento',
            default => $dominio === 'amazon.com' ? 'Gestão de TI e suporte' : 'Tecnologia'
        };
        $novas[$url] = ['titulo'=>$titulo,'url'=>$url,'fonte'=>$nome,'data'=>gmdate('d/m/Y',$publicacao),
            'area'=>$area,'contexto'=>$trecho ?: 'Consulte a publicação completa na fonte.',
            'autor'=>limparFeed((string)$item->children('http://purl.org/dc/elements/1.1/')->creator),
            'topicos'=>array_slice(array_unique(array_filter(array_map('limparFeed',array_map('strval',iterator_to_array($item->category,false))))),0,4),
            'tipo'=>'Prévia da fonte','publicacao'=>$publicacao];
    }

    usort($novas, fn ($a, $b) => $b['publicacao'] <=> $a['publicacao']);
    return array_slice($novas, 0, 30);
}

function limparFeed(string $html): string
{
    $texto = strip_tags(html_entity_decode($html, ENT_QUOTES | ENT_HTML5, 'UTF-8'));
    return trim(preg_replace('/[\s\x{00a0}]+/u', ' ', $texto));
}
