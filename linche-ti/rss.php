<?php
declare(strict_types=1);

function lerCacheNoticias(string $arquivo): array
{
    if (!is_file($arquivo) || ($json = @file_get_contents($arquivo)) === false) {
        return [];
    }
    $dados = json_decode($json, true);
    return is_array($dados) ? $dados : [];
}

function gravarCacheNoticias(string $arquivo, array $dados): void
{
    $pasta = dirname($arquivo);
    $json = json_encode($dados, JSON_UNESCAPED_UNICODE);
    if (!is_dir($pasta) || $json === false || ($temp = @tempnam($pasta, 'rss')) === false) {
        return;
    }

    if (file_put_contents($temp, $json) !== strlen($json) || !@rename($temp, $arquivo)) {
        unlink($temp);
    }
}

function consultarFeeds(array $fontes): array
{
    if (!$fontes || !function_exists('curl_multi_init') || !function_exists('simplexml_load_string')) {
        return [];
    }

    $multi = curl_multi_init();
    $pedidos = [];
    foreach ($fontes as $url => $extra) {
        $pedido = curl_init($url);
        curl_setopt_array($pedido, $extra + [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 2,
            CURLOPT_TIMEOUT => 3,
            CURLOPT_FAILONERROR => true,
            CURLOPT_USERAGENT => 'LincheTI/1.0 (leitor RSS)',
        ]);
        curl_multi_add_handle($multi, $pedido);
        $pedidos[$url] = $pedido;
    }

    do {
        $status = curl_multi_exec($multi, $ativos);
        if ($ativos && $status === CURLM_OK && curl_multi_select($multi, 0.25) === -1) {
            usleep(1000);
        }
    } while ($ativos && $status === CURLM_OK);

    $respostas = [];
    foreach ($pedidos as $url => $pedido) {
        $texto = curl_multi_getcontent($pedido);
        curl_multi_remove_handle($multi, $pedido);
        if ($texto) {
            $respostas[$url] = $texto;
        }
    }
    curl_multi_close($multi);
    return $respostas;
}

function itensFeed(string $texto, int $opcoes = 0): iterable
{
    $xml = $texto === '' ? false : @simplexml_load_string($texto, 'SimpleXMLElement', LIBXML_NONET | $opcoes);
    return $xml->channel->item ?? [];
}

function dominioDaFonte(string $host, string $dominio): bool
{
    return $host === $dominio || str_ends_with($host, '.'.$dominio);
}
