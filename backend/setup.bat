@echo off
echo ========================================
echo Subtitle Generation Backend Setup
echo ========================================
echo.

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Python is not installed or not in PATH
    echo Please install Python 3.8+ from https://python.org
    pause
    exit /b 1
)

REM Check if FFmpeg is installed
ffmpeg -version >nul 2>&1
if errorlevel 1 (
    echo WARNING: FFmpeg is not installed
    echo Please install FFmpeg:
    echo   - Download from https://ffmpeg.org/download.html
    echo   - Or use: choco install ffmpeg
    echo.
)

echo Creating virtual environment...
python -m venv venv

echo Activating virtual environment...
call venv\Scripts\activate.bat

echo Upgrading pip...
python -m pip install --upgrade pip

echo Installing PyTorch (CPU version)...
pip install torch torchvision torchaudio

echo Installing other dependencies...
pip install fastapi==0.104.1 uvicorn==0.24.0 python-multipart==0.0.6
pip install ffmpeg-python==0.2.0 pydub==0.25.1 aiofiles==23.2.1
pip install faster-whisper==1.0.1

echo.
echo ========================================
echo Setup Complete!
echo ========================================
echo.
echo To start the server:
echo   1. Activate venv: venv\Scripts\activate
echo   2. Run server: python main.py
echo.
echo Or simply run: .\start.bat
echo.
pause