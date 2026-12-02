<?php
// O painel lê uma edição compartilhada por hora. Sem rede, usa a última edição disponível.
function edicaoBase(bool $forcar = false): array {
    $base = json_decode(file_get_contents(__DIR__.'/noticias.json'), true);
    $pasta = getenv('LINCHE_CACHE_DIR') ?: dirname(getenv('LINCHE_CONFIG') ?: getenv('LOCALAPPDATA').'/LincheTI/banco.json');
    $cache = $pasta.'/noticias.json';
    $anterior = is_file($cache) ? json_decode(file_get_contents($cache), true) : null;
    $edicao = $anterior ?: $base;
    if (!$forcar && ($edicao['consultaEm'] ?? 0) + 3600 > time()) return $edicao;
    $feeds = [
        ['https://www.microsoft.com/en-us/security/blog/feed/', 'microsoft.com', '/threat|security update|defend|ransomware/i'],
        ['https://aws.amazon.com/blogs/storage/feed/', 'amazon.com', '/backup|recover|resilien/i'],
        ['https://azure.microsoft.com/en-us/blog/feed/', 'microsoft.com', '/virtual machine|infrastructure|VMs/i'],
        ['https://www.microsoft.com/en-us/microsoft-365/blog/feed/', 'microsoft.com', '/365|work|teams|productivity/i']
    ];
    $notas = [
        'Para a equipe de segurança, o tema orienta a revisão de alertas e dos controles de acesso.',
        'Para quem administra backups, o tema ajuda a discutir o que copiar e como testar a recuperação.',
        'Para a gestão de TI, mudanças na plataforma entram no planejamento de capacidade e manutenção.',
        'Para quem administra o Microsoft 365, novos recursos exigem revisar permissões e orientar os usuários.'
    ];
    $multi = curl_multi_init();
    $pedidos = [];
    foreach ($feeds as [$url]) {
        $pedido = curl_init($url);
        curl_setopt_array($pedido, [CURLOPT_RETURNTRANSFER=>true, CURLOPT_CONNECTTIMEOUT=>2, CURLOPT_TIMEOUT=>4, CURLOPT_USERAGENT=>'LincheTI-local/1.0']);
        curl_multi_add_handle($multi,$pedido);
        $pedidos[]=$pedido;
    }
    do {
        $status=curl_multi_exec($multi,$ativos);
        if ($ativos) curl_multi_select($multi,0.25);
    } while ($ativos && $status===CURLM_OK);
    $mudou=false;
    foreach ($pedidos as $i=>$pedido) {
        $xml=curl_multi_getcontent($pedido);
        curl_multi_remove_handle($multi,$pedido);
        if (!$xml) continue;
        $rss=@simplexml_load_string($xml,'SimpleXMLElement',LIBXML_NONET);
        if (!$rss || !isset($rss->channel->item)) continue;
        foreach ($rss->channel->item as $item) {
            $url=trim((string)$item->link);
            $host=parse_url($url,PHP_URL_HOST) ?: '';
            $dominio=$feeds[$i][1];
            $data=strtotime((string)$item->pubDate);
            $original=$edicao['materias'][$i];
            $ultima=DateTime::createFromFormat('!d/m/Y',$original['data']);
            if (!$data || $data>time() || ($ultima && $data<$ultima->getTimestamp())) continue;
            if (!str_starts_with($url,'https://') || ($host!==$dominio && !str_ends_with($host,'.'.$dominio))) continue;
            if ($url===$original['url']) break;
            if (!preg_match($feeds[$i][2],(string)$item->title)) continue;
            $edicao['materias'][$i]=array_merge($original,['titulo'=>trim(strip_tags((string)$item->title)), 'url'=>$url,'publicacao'=>$data,'data'=>date('d/m/Y',$data),'contexto'=>$notas[$i]]);
            $mudou=true;
            break;
        }
    }
    if ($mudou) $edicao['data']=date('d/m/Y');
    $edicao['consultaEm']=time();
    $temp=tempnam($pasta,'rss');
    if ($temp && file_put_contents($temp,json_encode($edicao,JSON_UNESCAPED_UNICODE))) {
        if (!@rename($temp,$cache)) unlink($temp);
    }
    return $edicao;
}

require_once __DIR__.'/importador.php';

function edicaoNoticias(bool $forcar = false): array {
    $edicao = edicaoBase($forcar);
    $pasta = getenv('LINCHE_CACHE_DIR') ?: dirname(getenv('LINCHE_CONFIG') ?: getenv('LOCALAPPDATA').'/LincheTI/banco.json');
    $fontes = [
        ['AWS Brasil','https://aws.amazon.com/pt/blogs/aws-brasil/feed/','amazon.com'],
        ['Tecnoblog','https://tecnoblog.net/feed/','tecnoblog.net'],
        ['Canaltech','https://canaltech.com.br/rss/','canaltech.com.br'],
    ];
    $unicas = array_column($edicao['materias'],null,'url');
    foreach ($fontes as [$nome,$feed,$dominio]) {
        foreach (importarPortal($nome,$feed,$dominio,$pasta,$forcar) as $materia) {
            $unicas[$materia['url']] = $materia;
        }
    }
    foreach ($unicas as &$materia) {
        $materia['publicacao'] ??= DateTimeImmutable::createFromFormat('!d/m/Y',$materia['data'],new DateTimeZone('UTC'))->getTimestamp();
    }
    unset($materia);
    usort($unicas,fn($a,$b)=>($b['publicacao'] <=> $a['publicacao']) ?: strcmp($a['url'],$b['url']));
    $edicao['materias'] = array_slice($unicas,0,30);
    return $edicao;
}
