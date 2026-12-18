# Somsa Saroy - bot-serverini doim yoqiq ushlab turadi.
# Server to'xtab qolsa (xato, internet uzilishi va h.k.), 5 soniyadan keyin o'zi qayta yoqiladi.
# Loglar: server\logs\server.log
# Odatda buni qo'lda ishga tushirish shart emas: install-autostart.ps1 uni Windows'ga kirganda yoqadigan qiladi.

$root   = Split-Path -Parent $PSScriptRoot
$logDir = Join-Path $PSScriptRoot 'logs'
$log    = Join-Path $logDir 'server.log'
New-Item -ItemType Directory -Force $logDir | Out-Null
Set-Location $root

$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) { $node = Join-Path $env:ProgramFiles 'nodejs\node.exe' }

$port = 5050
try {
  $m = Select-String -Path (Join-Path $root '.env') -Pattern '^\s*PORT\s*=\s*(\d+)' -ErrorAction Stop | Select-Object -First 1
  if ($m) { $port = [int]$m.Matches[0].Groups[1].Value }
} catch { }

function Write-Log($text) { Add-Content -Path $log -Value "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')  $text" }

function Test-PortBusy {
  return [bool](Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
}

Write-Log "Kuzatuvchi ishga tushdi (port $port)."
$waiting = $false
while ($true) {
  # Port boshqa dastur (masalan, qo'lda ochilgan server oynasi) tomonidan band bo'lsa,
  # ikkinchisini ochmaymiz - u yopilishini kutamiz, keyin o'zimiz yoqamiz.
  if (Test-PortBusy) {
    if (-not $waiting) { Write-Log "Port $port band (server boshqa oynada ishlayapti). Kuzatib turibman."; $waiting = $true }
    Start-Sleep -Seconds 15
    continue
  }
  $waiting = $false

  # Log fayli juda kattalashsa, eskisini chetga olamiz
  if ((Test-Path $log) -and (Get-Item $log).Length -gt 5MB) { Move-Item $log "$log.old" -Force }

  Write-Log 'Server ishga tushirilmoqda...'
  & cmd.exe /c "`"$node`" server\index.cjs >> `"$log`" 2>&1"
  Write-Log "Server to'xtadi (kod $LASTEXITCODE). 5 soniyadan keyin qayta yoqiladi."
  Start-Sleep -Seconds 5
}
