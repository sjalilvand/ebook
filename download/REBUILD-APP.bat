@echo off
setlocal EnableExtensions
title MosharekatYar - Rebuild
cd /d "%~dp0"

echo ==================================================
echo   MosharekatYar - Force rebuild of the app
echo   (uploaded data in the "data" folder is kept)
echo ==================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed. Install LTS from https://nodejs.org
  pause
  exit /b 1
)

echo Cleaning previous build files...
if exist .next rmdir /s /q .next

echo Building... this takes 2 to 5 minutes.
call npm run build
if errorlevel 1 (
  echo.
  echo [ERROR] Build failed. Read the error messages above.
  pause
  exit /b 1
)

echo.
echo Done. Now run START-APP.bat to launch the app.
pause
