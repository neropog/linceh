<?php
declare(strict_types=1);

header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function responderErro(string $mensagem, int $codigo = 422): void
{
    http_response_code($codigo);
    header('Content-Type: text/plain; charset=utf-8');
    echo $mensagem.' Volte ao formulário para revisar os campos.';
    exit;
}

function textoRecebido(string $campo): string
{
    $valor = $_POST[$campo] ?? '';
    return is_string($valor) ? trim($valor) : '';
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    responderErro('Abra o formulário de contato na página inicial.', 405);
}

$assuntos = [
    'suporte' => 'Gestão de TI e suporte',
    'seguranca' => 'Segurança e monitoramento',
    'backup' => 'Nuvem e backup',
    'redes' => 'Redes e Microsoft 365',
    'outro' => 'Outro assunto',
];
$canais = ['email' => 'E-mail', 'telefone' => 'Telefone'];
$opcoes = ['proposta' => 'Proposta de serviço', 'reuniao' => 'Horários para uma reunião'];
$nome = textoRecebido('nome');
$email = textoRecebido('email');
$telefone = textoRecebido('telefone');
$mensagem = textoRecebido('mensagem');
$assunto = $assuntos[textoRecebido('assunto')] ?? null;
$canal = $canais[textoRecebido('canal')] ?? null;
$data = textoRecebido('data');
$interesses = $_POST['interesses'] ?? [];

if (mb_strlen($nome) < 2 || mb_strlen($nome) > 90
    || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 160
    || mb_strlen($mensagem) < 10 || mb_strlen($mensagem) > 800 || !$assunto || !$canal) {
    responderErro('Confira o nome, e-mail, assunto, canal e mensagem.');
}
if (($telefone !== '' || $canal === 'Telefone')
    && !preg_match('/\A(?:\([0-9]{2}\)|[0-9]{2}) ?[0-9]{4,5}-?[0-9]{4}\z/', $telefone)) {
    responderErro('Informe um telefone com DDD válido.');
}
$dataFormatada = 'A combinar';
if ($data !== '') {
    $dia = DateTimeImmutable::createFromFormat('!Y-m-d', $data);
    if (!$dia || $dia->format('Y-m-d') !== $data) {
        responderErro('Confira a data preferida.');
    }
    $dataFormatada = $dia->format('d/m/Y');
}
if (!is_array($interesses)) {
    responderErro('Confira os interesses selecionados.');
}
$selecionados = [];
foreach ($interesses as $interesse) {
    if (!is_string($interesse) || !isset($opcoes[$interesse])) {
        responderErro('Confira os interesses selecionados.');
    }
    $selecionados[$interesse] = $opcoes[$interesse];
}

$anexo = $_FILES['anexo'] ?? ['error' => UPLOAD_ERR_NO_FILE];
$arquivo = null;
$tipos = ['application/pdf' => 'pdf', 'image/jpeg' => 'jpg', 'image/png' => 'png'];
if ($anexo['error'] !== UPLOAD_ERR_NO_FILE) {
    if ($anexo['error'] !== UPLOAD_ERR_OK || $anexo['size'] < 1 || $anexo['size'] > 2_000_000
        || !is_uploaded_file($anexo['tmp_name'])) {
        responderErro('Escolha um anexo de até 2 MB.');
    }
    $tipo = (new finfo(FILEINFO_MIME_TYPE))->file($anexo['tmp_name']);
    if (!isset($tipos[$tipo]) || ($arquivo = file_get_contents($anexo['tmp_name'])) === false) {
        responderErro('O anexo deve ser PDF, JPG ou PNG.');
    }
    $nomeAnexo = 'anexo.'.$tipos[$tipo];
}

$texto = implode("\r\n", [
    'Olá, equipe Linche TI!', '',
    $mensagem, '',
    "Nome: $nome",
    "E-mail: $email",
    "Telefone: $telefone",
    "Assunto: $assunto",
    "Canal preferido: $canal",
    'Interesses: '.($selecionados ? implode(', ', $selecionados) : 'Sem preferência'),
    "Data preferida: $dataFormatada",
]);
$textoMime = "Content-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
    .chunk_split(base64_encode($texto));
$cabecalho = "To: contato@lincheti.com.br\r\n"
    ."Subject: =?UTF-8?B?".base64_encode($assunto)."?=\r\n"
    ."MIME-Version: 1.0\r\nX-Unsent: 1\r\n";

header('Content-Type: application/octet-stream');
header('Content-Disposition: attachment; filename="contato-linche-ti.eml"');
if ($arquivo === null) {
    echo $cabecalho, $textoMime;
    exit;
}

$limite = 'linche-'.bin2hex(random_bytes(16));
echo $cabecalho, "Content-Type: multipart/mixed; boundary=\"$limite\"\r\n\r\n",
    "--$limite\r\n", $textoMime, "--$limite\r\n",
    "Content-Type: $tipo\r\nContent-Disposition: attachment; filename=\"$nomeAnexo\"\r\n",
    "Content-Transfer-Encoding: base64\r\n\r\n", chunk_split(base64_encode($arquivo)),
    "--$limite--\r\n";
