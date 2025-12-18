@echo off
echo Starting Subtitle Generation Server...
echo.

REM Activate virtual environment
call venv\Scripts\activate.bat

REM Start the server
echo Server starting at http://localhost:8000
echo API Documentation: http://localhost:8000/docs
echo.
python main.py