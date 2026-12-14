@echo off
title KET Speaking Coach - Pack Clean Release
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\tools\pack_clean.ps1"
echo.
pause
