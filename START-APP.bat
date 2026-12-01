@echo off
setlocal EnableExtensions
title MosharekatYar - Gozaresh Amalkard Fasl-e Dovvom
cd /d "%~dp0"

if "%PORT%"=="" set PORT=3000

echo ==================================================
echo   MosharekatYar  -  Edareh Koll-e Hamahangi-ye
echo   Shabake-haye Mardomi   |   http://localhost:%PORT%
echo ==================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed on this computer.
  echo         1) Go to: https://nodejs.org
  echo         2) Download and install the LTS version.
  echo         3) Run this file again.
  echo.
  pause
  exit /b 1
)

for /f "delims=" %%v in ('node -v') do echo [OK] Node.js %%v detected.

if not exist node_modules (
  echo.
  echo [1/3] Installing packages... first run only - needs internet - 3 to 10 min
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo.
    echo [ERROR] npm install failed. Check your internet connection and run again.
    pause
    exit /b 1
  )
) else (
  echo [1/3] Packages already installed - skipped.
)

if not exist ".next\standalone\server.js" (
  echo.
  echo [2/3] Building the app... first run only - 2 to 5 min
  call npm run build
  if errorlevel 1 (
    echo.
    echo [ERROR] Build failed. Run REBUILD-APP.bat and read the error messages.
    pause
    exit /b 1
  )
) else (
  echo [2/3] Build already exists - skipped.
)

echo.
echo [3/3] Starting the server...
echo       Browser will open automatically at http://localhost:%PORT%
echo       To stop the app: press Ctrl+C here or just close this window.
echo       Your uploaded data is saved in the "data" folder and survives restarts.
echo.

start "" cmd /c "timeout /t 8 /nobreak >nul & start "" http://localhost:%PORT%"
call npm run start

echo.
echo Server stopped.
pause
