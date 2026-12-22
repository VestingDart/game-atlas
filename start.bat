@echo off
chcp 65001 >nul
rem Startet den Atlas unter Windows.
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto node
node server\preflight.mjs
set STATE=%errorlevel%
if "%STATE%"=="1" goto node

if exist node_modules goto build
echo Beim ersten Start werden die Bausteine geladen. Das dauert etwas.
call npm install
if errorlevel 1 goto install

:build
if "%STATE%"=="0" goto run
echo Die Oberfläche wird gebaut.
call npm run build
if errorlevel 1 goto failed

:run
call npm start
if errorlevel 1 goto crashed
exit /b 0

:node
echo Der Atlas braucht Node.js 22.18 oder neuer. Hol es dir unter https://nodejs.org und starte dann noch einmal.
goto halt
:install
echo Das Laden ist fehlgeschlagen. Prüf deine Internetverbindung.
goto halt
:failed
echo Das Bauen ist fehlgeschlagen. Die Meldung darüber sagt, woran es liegt.
goto halt
:crashed
echo Der Atlas wurde mit einem Fehler beendet.
:halt
echo.
pause
exit /b 1
