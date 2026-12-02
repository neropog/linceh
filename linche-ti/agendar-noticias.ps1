$ErrorActionPreference = 'Stop'
$coletor = Join-Path $PSScriptRoot 'coletar-noticias.php'
$acao = New-ScheduledTaskAction -Execute 'C:\xampp\php\php-win.exe' -Argument ('"' + $coletor + '"') -WorkingDirectory $PSScriptRoot
$hora = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(60) -RepetitionInterval (New-TimeSpan -Hours 1)
$config = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 5)
Register-ScheduledTask -TaskName 'LincheTI-AtualizarNoticias' -Action $acao -Trigger $hora -Settings $config -Description 'Atualiza a edição local de notícias da Linche TI a cada hora.' -Force | Out-Null
