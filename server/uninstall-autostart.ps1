# Avtomatik yoqishni o'chiradi va fondagi serverni to'xtatadi.
$taskName = 'SomsaSaroyBot'
if (Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue) {
  Stop-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
  Unregister-ScheduledTask -TaskName $taskName -Confirm:$false
  Write-Host "'$taskName' vazifasi o'chirildi."
}
$lnk = Join-Path ([Environment]::GetFolderPath('Startup')) 'Somsa Saroy bot.lnk'
if (Test-Path $lnk) { Remove-Item $lnk -Force; Write-Host 'Avtoyuklash yorlig''i o''chirildi.' }

# Fonda qolgan kuzatuvchi va serverni to'xtatamiz
Get-CimInstance Win32_Process | Where-Object {
  $_.CommandLine -match 'keep-alive\.ps1' -or $_.CommandLine -match 'server[\\/]index\.cjs'
} | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Write-Host 'Server to''xtatildi.'
