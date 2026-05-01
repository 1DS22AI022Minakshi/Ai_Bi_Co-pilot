@echo off
REM BI Copilot Backend Startup Script for Windows

setlocal enabledelayedexpansion

echo 🚀 Starting BI Copilot Backend...
echo.

REM Check Python version
for /f "tokens=2" %%i in ('python --version 2^>^&1') do set PYTHON_VERSION=%%i
echo ✓ Python %PYTHON_VERSION%

REM Check if venv exists
if not exist "venv" (
    echo Creating virtual environment...
    python -m venv venv
)

REM Activate venv
if exist "venv\Scripts\activate.bat" (
    call venv\Scripts\activate.bat
) else (
    echo ❌ Could not find venv activation script
    exit /b 1
)

echo ✓ Virtual environment activated

REM Install requirements
echo Installing dependencies...
pip install -q -r requirements.txt
echo ✓ Dependencies installed

REM Check for .env file
if not exist ".env" (
    echo ⚠️ .env file not found. Using defaults from .env.example
    copy .env.example .env
)

REM Check Ollama
echo.
echo Checking Ollama connection...
python -c "from ollama_service import ollama_service; exit(0 if ollama_service.is_available() else 1)" 2>nul
if %ERRORLEVEL% equ 0 (
    echo ✓ Ollama is available
) else (
    echo ⚠️ Ollama is not running at http://localhost:11434
    echo    Start Ollama with: ollama serve
    echo    Then run: ollama pull mistral
)

echo.
echo 🎯 Starting FastAPI server...
echo    Backend: http://localhost:8000
echo    API Docs: http://localhost:8000/docs
echo.

python main.py

pause
