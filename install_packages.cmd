@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 20 or later first.& pause & exit /b 1)
call npm ci --cache "%CD%\.npm-cache" --no-audit --no-fund
if errorlevel 1 (echo Installation failed.& pause & exit /b 1)
echo Packages installed locally.
pause
