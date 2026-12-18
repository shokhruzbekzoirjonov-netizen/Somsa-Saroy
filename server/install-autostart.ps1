# Bot-serverini Windows'ga kirganingizda avtomatik, ko'rinmas holda yoqadigan qiladi.
# Bir marta ishga tushirish kifoya:   npm run autostart:on
# O'chirish:                          npm run autostart:off

$taskName = 'SomsaSaroyBot'
$script   = Join-Path $PSScriptRoot 'keep-alive.ps1'
$root     = Split-Path -Parent $PSScriptRoot
$psArgs   = "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$script`""

try {
  $action   = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument $psArgs -WorkingDirectory $root
  $trigger  = New-ScheduledTaskTrigger -AtLogOn -User "$env:USERDOMAIN\$env:USERNAME"
  $settings = New-ScheduledTaskSettingsSet `
    -ExecutionTimeLimit ([TimeSpan]::Zero) `
    -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
    -MultipleInstances IgnoreNew -StartWhenAvailable `
    -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1)
  Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Settings $settings `
    -Description 'Somsa Saroy: buyurtmalarni Telegramga yuboruvchi server (doim yoqiq)' -Force -ErrorAction Stop | Out-Null
  Start-ScheduledTask -TaskName $taskName
  Write-Host "Tayyor: '$taskName' vazifasi yaratildi va ishga tushirildi." -ForegroundColor Green
}
catch {
  # Vazifa yaratib bo'lmasa (huquq yetmasa) - Avtoyuklash (Startup) papkasiga yorliq qo'yamiz
  Write-Host "Rejalashtirgichga yozib bo'lmadi ($($_.Exception.Message)). Avtoyuklash papkasidan foydalanamiz." -ForegroundColor Yellow
  $startup = [Environment]::GetFolderPath('Startup')
  $lnk = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $startup 'Somsa Saroy bot.lnk'))
  $lnk.TargetPath = 'powershell.exe'
  $lnk.Arguments = $psArgs
  $lnk.WorkingDirectory = $root
  $lnk.WindowStyle = 7
  $lnk.Save()
  Start-Process powershell.exe -ArgumentList $psArgs -WorkingDirectory $root -WindowStyle Hidden
  Write-Host "Tayyor: yorliq qo'yildi va server ishga tushirildi." -ForegroundColor Green
}

Write-Host "Tekshirish: http://localhost:5050/api/health   Loglar: server\logs\server.log"
