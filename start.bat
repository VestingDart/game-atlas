@echo off
rem Startet den Atlas unter Windows. Alles Weitere macht server\start.mjs.
cd /d "%~dp0"
if not exist server\start.mjs (
  echo Hier fehlt der Rest des Atlas. Entpacke zuerst die ganze ZIP-Datei und starte dann noch einmal.
  pause
  exit /b 1
)
where node >nul 2>nul
if errorlevel 1 (
  echo Der Atlas braucht Node.js 22.18 oder neuer. Hol es dir unter https://nodejs.org und starte dann noch einmal.
  pause
  exit /b 1
)
node server\start.mjs %*
if errorlevel 1 pause
