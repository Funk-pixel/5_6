@echo off
cd /d "%~dp0"
where py >nul 2>&1
if not errorlevel 1 (
    py -3 server.py
    if not errorlevel 1 exit /b 0
)
where python >nul 2>&1
if not errorlevel 1 (
    python server.py
    if not errorlevel 1 exit /b 0
)
echo Install Python 3 or open index.html using VS Code Live Server.
pause
