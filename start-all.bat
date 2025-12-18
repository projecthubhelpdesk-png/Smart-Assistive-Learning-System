@echo off
echo ========================================
echo   Starting Inclusive Learning Platform
echo ========================================
echo.

:: Start Backend (Python) in a new window
echo Starting Backend Server (Python)...
start "Backend Server" cmd /k "cd backend && python main.py"

:: Wait a moment for backend to initialize
timeout /t 2 /nobreak > nul

:: Start Frontend (Vite) in a new window
echo Starting Frontend Server (Vite)...
start "Frontend Server" cmd /k "npm run dev"

echo.
echo ========================================
echo   Both servers are starting...
echo ========================================
echo.
echo   Backend:  http://localhost:8000
echo   Frontend: http://localhost:3000
echo.
echo   Close this window or press any key to exit.
echo   (Servers will continue running in their windows)
echo ========================================
pause > nul
