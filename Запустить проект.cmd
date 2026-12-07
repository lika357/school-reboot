@echo off
cd /d "%~dp0"
node src\server.js --demo
if errorlevel 1 pause
