<?php
declare(strict_types=1);

// Cada portal tem seu próprio cache: uma fonte pode atualizar mesmo se a outra cair.
function importarPortal(string $nome, string $feed, string $dominio, string $pasta, bool $forcar = false): array {
    $arquivo = $pasta.'/feed-leitura-'.substr(hash('sha256',$feed),0,12).'.json';
    $cache = is_file($arquivo) ? json_decode(file_get_contents($arquivo),true) : [];
    $materias = $cache['materias'] ?? [];
    if (!$forcar && ($cache['proxima'] ?? 0) > time() && $cache['proxima'] <= time()+3600) return $materias;

    $pedido = curl_init($feed);
    curl_setopt_array($pedido, [
        CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => 2,
        CURLOPT_TIMEOUT => 3, CURLOPT_FAILONERROR => true,
        CURLOPT_USERAGENT => 'LincheTI/1.0 (leitor RSS)'
    ]);
    $texto = curl_exec($pedido);
    $xml = $texto ? @simplexml_load_string($texto, 'SimpleXMLElement', LIBXML_NONET | LIBXML_NOCDATA) : false;
    $novas = [];
    if ($xml && isset($xml->channel->item)) {
        foreach ($xml->channel->item as $item) {
            $url = trim((string)$item->link);
            $host = strtolower(parse_url($url, PHP_URL_HOST) ?: '');
            $publicacao = strtotime((string)$item->pubDate);
            $titulo = limparFeed((string)$item->title);
            if (!$titulo || !$publicacao || $publicacao > time()) continue;
            if (parse_url($url, PHP_URL_SCHEME) !== 'https' || ($host !== $dominio && !str_ends_with($host,'.'.$dominio))) continue;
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
    }
    $sucesso = !empty($novas);
    if ($sucesso) {
        usort($novas,fn($a,$b)=>$b['publicacao'] <=> $a['publicacao']);
        $materias = array_slice($novas,0,30);
    }
    $temp = tempnam($pasta,'feed');
    if ($temp !== false) {
        $dados = ['proxima'=>time()+($sucesso ? 3600 : 900),'materias'=>$materias];
        if (!file_put_contents($temp,json_encode($dados,JSON_UNESCAPED_UNICODE)) || !rename($temp,$arquivo)) unlink($temp);
    }
    return $materias;
}

function limparFeed(string $html): string {
    $texto = strip_tags(html_entity_decode($html,ENT_QUOTES | ENT_HTML5,'UTF-8'));
    return trim(preg_replace('/[\s\x{00a0}]+/u',' ',$texto));
}
