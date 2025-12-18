@echo off
echo Starting AI Tutor Backend...
echo.

REM Activate virtual environment if exists
if exist venv\Scripts\activate.bat (
    call venv\Scripts\activate.bat
)

REM Install requirements if needed
pip install -r ai_tutor_requirements.txt --quiet

REM Start the server
echo Starting server on http://localhost:8001
python ai_tutor_api.py

pause
