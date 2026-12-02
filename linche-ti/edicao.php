<?php
declare(strict_types=1);

require_once __DIR__.'/configuracao.php';
require_once __DIR__.'/rss.php';
require_once __DIR__.'/importador.php';

function edicaoNoticias(bool $forcar = false): array
{
    $pasta = getenv('LINCHE_CACHE_DIR') ?: dirname(caminhoConfiguracao());
    $arquivo = $pasta.'/noticias.json';
    $edicao = lerCacheNoticias($arquivo) ?: lerCacheNoticias(__DIR__.'/noticias.json');
    $agora = time();
    $fontesBase = [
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

    $fontesExtras = [
        ['AWS Brasil', 'https://aws.amazon.com/pt/blogs/aws-brasil/feed/', 'amazon.com'],
        ['Tecnoblog', 'https://tecnoblog.net/feed/', 'tecnoblog.net'],
        ['Canaltech', 'https://canaltech.com.br/rss/', 'canaltech.com.br'],
    ];

    $atualizarBase = $forcar || ($edicao['consultaEm'] ?? 0) + 3600 <= $agora;
    $pendentes = [];
    $extras = [];
    if ($atualizarBase) {
        foreach ($fontesBase as [$url]) {
            $pendentes[$url] = [
                CURLOPT_TIMEOUT => 4,
                CURLOPT_FAILONERROR => false,
                CURLOPT_USERAGENT => 'LincheTI-local/1.0',
            ];
        }
    }
    foreach ($fontesExtras as [, $url]) {
        $caminho = $pasta.'/feed-leitura-'.substr(hash('sha256', $url), 0, 12).'.json';
        $cache = lerCacheNoticias($caminho);
        $validade = $cache['proxima'] ?? 0;
        if ($forcar || $validade <= $agora || $validade > $agora + 3600) {
            $pendentes[$url] = [];
        }
        $extras[$url] = [$caminho, $cache['materias'] ?? []];
    }

    $respostas = consultarFeeds($pendentes);
    if ($atualizarBase) {
        foreach ($fontesBase as $indice => [$url, $dominio, $filtro]) {
            $original = $edicao['materias'][$indice];
            $materia = atualizarMateriaBase($original, $respostas[$url] ?? '', $dominio, $filtro, $notas[$indice]);
            if ($materia !== $original) {
                $edicao['materias'][$indice] = $materia;
                $edicao['data'] = date('d/m/Y');
            }
        }
        $edicao['consultaEm'] = time();
        gravarCacheNoticias($arquivo, $edicao);
    }

    $unicas = array_column($edicao['materias'], null, 'url');
    foreach ($fontesExtras as [$nome, $url, $dominio]) {
        [$caminho, $materias] = $extras[$url];
        if (isset($pendentes[$url])) {
            $novas = extrairMaterias($respostas[$url] ?? '', $nome, $dominio);
            $materias = $novas ?: $materias;
            gravarCacheNoticias($caminho, [
                'proxima' => time() + ($novas ? 3600 : 900),
                'materias' => $materias,
            ]);
        }
        foreach ($materias as $materia) {
            $unicas[$materia['url']] = $materia;
        }
    }

    foreach ($unicas as &$materia) {
        $materia['publicacao'] ??= DateTimeImmutable::createFromFormat(
            '!d/m/Y', $materia['data'], new DateTimeZone('UTC')
        )->getTimestamp();
    }
    unset($materia);

    usort($unicas, fn ($a, $b) => ($b['publicacao'] <=> $a['publicacao']) ?: strcmp($a['url'], $b['url']));
    $edicao['materias'] = array_slice($unicas, 0, 30);
    return $edicao;
}

function atualizarMateriaBase(array $original, string $texto, string $dominio, string $filtro, string $nota): array
{
    $ultima = DateTime::createFromFormat('!d/m/Y', $original['data']);
    foreach (itensFeed($texto) as $item) {
        $url = trim((string) $item->link);
        $host = parse_url($url, PHP_URL_HOST) ?: '';
        $data = strtotime((string) $item->pubDate);
        if (!$data || $data > time() || ($ultima && $data < $ultima->getTimestamp())) {
            continue;
        }
        if (!str_starts_with($url, 'https://') || !dominioDaFonte($host, $dominio)) {
            continue;
        }
        if ($url === $original['url']) {
            break;
        }
        if (preg_match($filtro, (string) $item->title)) {
            return array_merge($original, [
                'titulo' => trim(strip_tags((string) $item->title)),
                'url' => $url,
                'publicacao' => $data,
                'data' => date('d/m/Y', $data),
                'contexto' => $nota,
            ]);
        }
    }
    return $original;
}
