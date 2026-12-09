@echo off
setlocal
cd /d "%~dp0hosting-sites"
set SCHOOL_PREVIEW_PORT=4176
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0hosting-sites\tools\Start-School-Local.ps1" -Live
if errorlevel 1 pause
