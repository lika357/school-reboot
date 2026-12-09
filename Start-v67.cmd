@echo off
setlocal
cd /d "%~dp0hosting-sites"
echo Open http://127.0.0.1:4174/investigation after PREVIEW_READY
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0hosting-sites\tools\Start-School-Local.ps1" %*
if errorlevel 1 pause
