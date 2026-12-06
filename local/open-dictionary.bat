@echo off
rem Double-click: start the local dictionary server if it is not running, then open the page.
cd /d "%~dp0.."
set URL=http://127.0.0.1:8765/dictionary_step_7_5_fast_gemini.html
powershell -NoProfile -Command "if (-not (Get-NetTCPConnection -LocalPort 8765 -State Listen -ErrorAction SilentlyContinue)) { Start-Process -WindowStyle Minimized -FilePath node -ArgumentList 'local-preview.mjs' -WorkingDirectory (Get-Location).Path; Start-Sleep -Seconds 2 }"
start "" "%URL%"
