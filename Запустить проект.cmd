@echo off
cd /d "%~dp0"
node --env-file-if-exists=.env --env-file-if-exists=.env.mail src\server.js
if errorlevel 1 pause
