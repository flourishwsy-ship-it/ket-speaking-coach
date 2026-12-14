@echo off
title KET Speaking Coach - Online Updater
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\tools\update_online.ps1" -LocalZip "%~1"
echo.
pause
