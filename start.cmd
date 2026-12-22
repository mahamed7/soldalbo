@echo off
rem Backs up the project, checks it on a test database, then starts the server and the app.
rem Deletes nothing. See server\scripts\start-demo.js.
title SoDalbo server
cd /d "%~dp0"
node "server\scripts\start-demo.js"
if errorlevel 9009 echo Install Node.js from https://nodejs.org first.
pause
