#!/bin/bash
# French Velvet Lead Finder - Startup Script
# Double-click this file to start the app

DIR="$(cd "$(dirname "$0")" && pwd)"

echo ""
echo "============================================"
echo "  French Velvet Lead Finder"
echo "============================================"
echo ""

# Check for Python
if command -v python3 &> /dev/null; then
    PYTHON=python3
elif command -v python &> /dev/null; then
    PYTHON=python
else
    echo "ERROR: Python is required but not installed."
    echo "Install it from https://www.python.org/downloads/"
    echo ""
    read -p "Press Enter to close..."
    exit 1
fi

echo "Installing dependencies..."
cd "$DIR/backend"
$PYTHON -m pip install -r requirements.txt --quiet 2>/dev/null || \
    pip3 install -r requirements.txt --quiet 2>/dev/null

echo "Starting the app..."
echo ""
echo "============================================"
echo "  Open http://localhost:8000 in your browser"
echo "============================================"
echo ""

# Open browser after a short delay
(sleep 2 && open "http://localhost:8000" 2>/dev/null) &

# Start the server (this blocks until Ctrl+C)
$PYTHON main.py

echo ""
echo "Server stopped. Goodbye!"
