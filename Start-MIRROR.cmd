@echo off
setlocal
cd /d "%~dp0hosting-sites"
echo MIRROR: http://127.0.0.1:4178/mirror
set "SCHOOL_PREVIEW_PORT=4178"
node build.mjs
if errorlevel 1 exit /b 1
node tools/preview.mjs
