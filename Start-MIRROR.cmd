@echo off
setlocal
cd /d "%~dp0..\MIRROR-standalone"
node serve.mjs
