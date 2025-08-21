@echo off
REM Knowledge Graph 3D - Windows Startup Script

echo Starting Knowledge Graph 3D Application...
echo ================================================

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Python is not installed or not in PATH
    echo Please install Python 3.8 or higher from https://python.org
    pause
    exit /b 1
)

REM Check if Ollama is installed
ollama --version >nul 2>&1
if errorlevel 1 (
    echo WARNING: Ollama is not installed or not in PATH
    echo Please install Ollama from https://ollama.ai/
    echo After installation, run: ollama pull llama3.2:3b
    pause
)

REM Create directories
if not exist "data" mkdir data
if not exist "data\chroma_db" mkdir data\chroma_db
if not exist "uploads" mkdir uploads
if not exist "logs" mkdir logs
if not exist "static" mkdir static

REM Create virtual environment if it doesn't exist
if not exist "venv" (
    echo Creating virtual environment...
    python -m venv .venv
    echo Virtual environment created
)

REM Activate virtual environment and install dependencies
echo Activating virtual environment...
call .venv\Scripts\activate.bat

echo Installing dependencies...
python -m pip install --upgrade pip
if exist requirements_complete.txt (
    pip install -r requirements_complete.txt
    echo Dependencies installed successfully
) else (
    echo ERROR: requirements_complete.txt not found
    pause
    exit /b 1
)

REM Start the application
echo Starting application...
if exist main_corrected.py (
    python main_corrected.py
) else (
    echo ERROR: main_corrected.py not found
    pause
    exit /b 1
)

pause
