<?php
declare(strict_types=1);

function caminhoConfiguracao(): string
{
    return getenv('LINCHE_CONFIG') ?: getenv('LOCALAPPDATA').'/LincheTI/banco.json';
}
