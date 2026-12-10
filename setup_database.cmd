@echo off
cd /d "%~dp0"
if not exist .env (copy .env.example .env >nul & echo Edit .env with your MySQL password, then rerun this file.& notepad .env & exit /b 1)
call npm run setup
pause
