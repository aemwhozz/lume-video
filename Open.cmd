@echo off
node "%~dp0open.mjs" "%~1"
if errorlevel 1 pause
