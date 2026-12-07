@echo off
cd /d "%~dp0"
node --env-file-if-exists=.env.mail src\server.js --demo
if errorlevel 1 pause
