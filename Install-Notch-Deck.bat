@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0"
 title Notch Deck 1.1.1 - Installer builder
set "SETUP=%~dp0dist\NotchDeck-Setup-1.1.1-x64.exe"
if exist "%SETUP%" goto install
where node.exe >nul 2>&1
if errorlevel 1 goto missing
where npm.cmd >nul 2>&1
if errorlevel 1 goto missing
if /i not "%PROCESSOR_ARCHITECTURE%"=="AMD64" if /i not "%PROCESSOR_ARCHITEW6432%"=="AMD64" (
  echo This installer builds the Windows x64 edition. ARM64 is not tested.
)
echo [1/3] Downloading the packaging tools and Electron...
call npm install --include=dev --no-audit --no-fund
if errorlevel 1 goto failed
echo [2/3] Building the standalone Windows installer...
set "CSC_IDENTITY_AUTO_DISCOVERY=false"
call npm run build:win
if errorlevel 1 goto failed
if not exist "%SETUP%" goto failed
:install
echo [3/3] Opening the Windows installer...
echo Quit any old Notch Deck version from the system tray before proceeding.
echo The installer is unsigned. Your settings will be kept.
start "" /wait "%SETUP%"
if errorlevel 1 goto installfailed
echo Installer closed. You can open Notch Deck from Start or the desktop shortcut if installation completed.
echo Your reusable setup file is in the dist folder.
start "" "%~dp0dist"
exit /b 0
:missing
echo Node.js LTS is needed ONLY to build the installer once.
echo Install it from https://nodejs.org/ and reopen this file.
pause
exit /b 1
:failed
echo Build failed. Check the error above and your internet connection.
echo No changes were made to your installed Notch Deck by this build step.
pause
exit /b 1
:installfailed
echo The installer did not report success. You can retry it from dist.
pause
exit /b 1
