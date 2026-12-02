$ErrorActionPreference = 'Stop'
$php = 'C:\xampp\php\php.exe'
$sql = 'C:\xampp\mysql\bin\mysql.exe'
$dados = Join-Path $env:LOCALAPPDATA 'LincheTI'
New-Item -ItemType Directory -Force $dados | Out-Null
$config = Join-Path $dados 'banco.json'
if (!(Test-NetConnection 127.0.0.1 -Port 3306 -InformationLevel Quiet -WarningAction SilentlyContinue)) {
  Start-Process 'C:\xampp\mysql\bin\mysqld.exe' '--defaults-file=C:/xampp/mysql/bin/my.ini --bind-address=127.0.0.1' -WindowStyle Hidden
  Start-Sleep -Seconds 3
}
if (!(Test-Path $config)) {
  $senha = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
  $usuario = 'linche_' + [guid]::NewGuid().ToString('N').Substring(0,10)
  $schema = Get-Content -Raw (Join-Path $PSScriptRoot 'banco.sql')
  $schema += " CREATE USER '$usuario'@'localhost' IDENTIFIED BY '$senha'; GRANT SELECT, INSERT, UPDATE ON linche_portal.* TO '$usuario'@'localhost';"
  $schema | & $sql --protocol=tcp --host=127.0.0.1 --user=root
  if ($LASTEXITCODE -ne 0) { throw 'Falha ao preparar o banco. Confira as credenciais administrativas do seu XAMPP.' }
  @{ usuario=$usuario; senha=$senha } | ConvertTo-Json | Set-Content -Encoding ascii $config
}
$env:LINCHE_CONFIG = $config
$porta = 43829
if (!(Get-NetTCPConnection -State Listen -LocalPort $porta -ErrorAction SilentlyContinue)) {
  Start-Process $php '-d display_errors=0 -S 127.0.0.1:43829' -WorkingDirectory $PSScriptRoot -WindowStyle Hidden
}
Write-Output 'Linche TI: http://127.0.0.1:43829/'
