@echo off
setlocal EnableExtensions
title MosharekatYar - Gozaresh Amalkard Fasl-e Dovvom
cd /d "%~dp0"

rem ==== Default port: to use another port, change only this number ====
if "%PORT%"=="" set PORT=3011

echo ==================================================
echo   MosharekatYar  -  Edareh Koll-e Hamahangi-ye
echo   Gozaresh-e Amalkard-e Fasl-e Dovvom - Sal 1405
echo   Address: http://localhost:%PORT%
echo ==================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed on this computer.
  echo   Step 1 - Go to: https://nodejs.org
  echo   Step 2 - Download and install the LTS version.
  echo   Step 3 - Run this file again.
  echo.
  pause
  exit /b 1
)

node -e "process.exit(parseInt(process.versions.node,10) >= 20 ? 0 : 1)" >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js version 20 or newer is required.
  for /f "delims=" %%v in ('node -v') do echo   Your version: %%v
  echo   Please install the LTS version from https://nodejs.org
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
echo       Browser opens automatically in a few seconds at http://localhost:%PORT%
echo       To stop the app: press Ctrl+C here or just close this window.
echo       Your uploaded data is saved in the "data" folder and survives restarts.
echo       If Windows Firewall asks for permission, click Allow - it is only
echo       needed for opening the report from other computers on your network.
echo.

rem browser opens ~8 seconds later from a minimized helper window
start "pyar-browser" /min cmd /c "ping -n 9 127.0.0.1 >nul & start http://localhost:%PORT%"
call npm run start

echo.
echo Server stopped.
pause
