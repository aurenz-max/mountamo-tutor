@echo off
rem Double-click: rebuild Lumina from this folder, install it over the current one and start it.
cd /d "%~dp0"
node scripts\build.mjs --install
if errorlevel 1 pause
