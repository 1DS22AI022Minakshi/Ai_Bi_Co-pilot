#!/bin/bash

# BI Copilot Backend Startup Script

set -e

echo "🚀 Starting BI Copilot Backend..."
echo ""

# Check Python version
PYTHON_VERSION=$(python3 --version 2>&1 | awk '{print $2}')
echo "✓ Python $PYTHON_VERSION"

# Check if venv exists
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

# Activate venv
if [ -f "venv/bin/activate" ]; then
    source venv/bin/activate
elif [ -f "venv/Scripts/activate" ]; then
    source venv/Scripts/activate
else
    echo "❌ Could not find venv activation script"
    exit 1
fi

echo "✓ Virtual environment activated"

# Install requirements
echo "Installing dependencies..."
pip install -q -r requirements.txt
echo "✓ Dependencies installed"

# Check for .env file
if [ ! -f ".env" ]; then
    echo "⚠️  .env file not found. Using defaults from .env.example"
    cp .env.example .env
fi

# Check Ollama
echo ""
echo "Checking Ollama connection..."
if python3 -c "from ollama_service import ollama_service; exit(0 if ollama_service.is_available() else 1)" 2>/dev/null; then
    echo "✓ Ollama is available"
else
    echo "⚠️  Ollama is not running at http://localhost:11434"
    echo "   Start Ollama with: ollama serve"
    echo "   Then run: ollama pull mistral"
fi

echo ""
echo "🎯 Starting FastAPI server..."
echo "   Backend: http://localhost:8000"
echo "   API Docs: http://localhost:8000/docs"
echo ""

python3 main.py
