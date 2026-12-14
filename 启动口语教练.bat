@echo off
title KET Speaking Coach
cd /d "%~dp0"
netstat -ano | findstr ":8765 " | findstr "LISTENING" >nul 2>&1
if %errorlevel%==0 (
    start "" "http://localhost:8765"
    exit /b 0
)
echo Starting KET Speaking Coach (http://localhost:8765)...
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "Get-ChildItem -Path . -Recurse -Include *.ps1,*.bat | Unblock-File -ErrorAction SilentlyContinue" >nul 2>&1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\server.ps1"
if %errorlevel% neq 0 pause
