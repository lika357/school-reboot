@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -File "%~dpn0.ps1"
pause
