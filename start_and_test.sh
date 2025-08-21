#!/bin/bash

# Knowledge Graph 3D - Startup Script
# This script handles complete application startup with proper error handling

set -e  # Exit on any error

echo "🚀 Starting Knowledge Graph 3D Application..."
echo "================================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

# Check if Python is installed
check_python() {
    if command -v python3 &> /dev/null; then
        PYTHON_VERSION=$(python3 --version 2>&1 | cut -d' ' -f2)
        print_status "Python $PYTHON_VERSION found"
    else
        print_error "Python 3 is not installed. Please install Python 3.8 or higher."
        exit 1
    fi
}

# Check if Ollama is installed and running
check_ollama() {
    print_info "Checking Ollama installation..."

    if command -v ollama &> /dev/null; then
        print_status "Ollama is installed"

        # Check if Ollama service is running
        if pgrep -x "ollama" > /dev/null; then
            print_status "Ollama service is running"
        else
            print_warning "Ollama service is not running. Starting Ollama..."
            ollama serve &
            sleep 5

            if pgrep -x "ollama" > /dev/null; then
                print_status "Ollama service started successfully"
            else
                print_error "Failed to start Ollama service"
                exit 1
            fi
        fi

        # Check if required model exists
        print_info "Checking for llama3.2:3b model..."
        if ollama list | grep -q "llama3.2:3b"; then
            print_status "Model llama3.2:3b is available"
        else
            print_warning "Model llama3.2:3b not found. Pulling model..."
            if ollama pull llama3.2:3b; then
                print_status "Model llama3.2:3b pulled successfully"
            else
                print_error "Failed to pull model llama3.2:3b"
                print_info "You can manually pull the model later with: ollama pull llama3.2:3b"
            fi
        fi
    else
        print_error "Ollama is not installed."
        print_info "Please install Ollama from: https://ollama.ai/"
        print_info "After installation, run: ollama pull llama3.2:3b"
        exit 1
    fi
}

# Create necessary directories
create_directories() {
    print_info "Creating necessary directories..."
    mkdir -p data/chroma_db
    mkdir -p uploads
    mkdir -p logs
    mkdir -p static
    print_status "Directories created"
}

# Install Python dependencies
install_dependencies() {
    print_info "Installing Python dependencies..."

    # Check if virtual environment exists
    if [ ! -d "venv" ]; then
        print_info "Creating virtual environment..."
        python3 -m venv venv
        print_status "Virtual environment created"
    fi

    # Activate virtual environment
    source venv/bin/activate
    print_status "Virtual environment activated"

    # Upgrade pip
    pip install --upgrade pip

    # Install dependencies
    if [ -f "requirements_complete.txt" ]; then
        print_info "Installing dependencies from requirements_complete.txt..."
        pip install -r requirements_complete.txt
        print_status "Dependencies installed successfully"
    else
        print_error "requirements_complete.txt not found"
        exit 1
    fi
}

# Start the application
start_application() {
    print_info "Starting Knowledge Graph 3D application..."

    # Activate virtual environment
    source venv/bin/activate

    # Start the application
    if [ -f "main_corrected.py" ]; then
        print_status "Starting FastAPI application..."
        python main_corrected.py
    else
        print_error "main_corrected.py not found"
        exit 1
    fi
}

# Main execution
main() {
    echo "Starting setup process..."

    # Run checks
    check_python
    check_ollama

    # Setup environment
    create_directories
    install_dependencies

    print_status "Setup completed successfully!"
    print_info "Starting application..."
    echo

    # Start application
    start_application
}

# Handle interruption
trap 'echo "\n🛑 Application stopped by user"; exit 0' INT

# Run main function
main

# If we get here, something went wrong
print_error "Application startup failed"
exit 1
