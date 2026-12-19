@echo off
setlocal
cd /d "%~dp0"
node tools\play.cjs --open
if errorlevel 1 pause
