@echo off
setlocal
cd /d "%~dp0hosting-sites"
set SCHOOL_PREVIEW_PORT=4175
node build.mjs
if errorlevel 1 (pause & exit /b 1)
echo Open http://127.0.0.1:4175/investigation after PREVIEW_READY
node tools/preview.mjs
if errorlevel 1 pause
