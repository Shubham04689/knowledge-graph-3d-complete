# 🧠 Knowledge Graph 3D - Complete Application

**AI-powered knowledge graph generation with 3D visualization using Ollama and llama3.2:3b**

## 🌟 Features

- **🤖 Local AI Processing**: Uses Ollama with llama3.2:3b for complete privacy
- **🌐 3D Visualization**: Interactive Three.js-based knowledge graphs
- **📄 Document Processing**: Support for PDF, DOCX, TXT, and Markdown files
- **💬 Interactive Chat**: Real-time chat with AI for knowledge exploration
- **🔧 System Management**: Complete deployment and monitoring tools
- **📊 Analytics**: Performance monitoring and system health tracking

## 📁 Project Structure

```
knowledge-graph-3d/
├── 📄 main_corrected.py          # Main FastAPI application (corrected Ollama integration)
├── 📋 requirements_complete.txt   # Complete Python dependencies
├── 🔧 .env                       # Environment configuration
├── 🚀 start_and_test.sh         # Linux/Mac startup script
├── 🚀 start_and_test.bat        # Windows startup script
├── 📖 README.md                 # This file
│
├── static/                      # Web interface files
│   ├── 🎨 styles.css           # Shared CSS framework
│   ├── 📄 live-demo.html       # Interactive demo page
│   ├── 📄 live-demo.css
│   ├── ⚡ live-demo.js
│   ├── 🤖 llm-providers.html   # Model management page
│   ├── 🤖 llm-providers.css
│   ├── ⚡ llm-providers.js
│   ├── 🏗️ architecture.html    # System architecture page
│   ├── 🏗️ architecture.css
│   ├── ⚡ architecture.js
│   ├── 🚀 deploy.html          # Deployment management page
│   ├── 🚀 deploy.css
│   └── ⚡ deploy.js
│
├── data/                        # Data storage (auto-created)
│   ├── chroma_db/              # Vector database
│   └── graph_data.json         # Knowledge graph data
│
├── uploads/                     # Document uploads (auto-created)
└── logs/                       # Application logs (auto-created)
```

## 🔧 Prerequisites

### Required Software
1. **Python 3.8+** - [Download from python.org](https://python.org/downloads/)
2. **Ollama** - [Download from ollama.ai](https://ollama.ai/)
3. **Git** (optional) - For cloning the repository

### System Requirements
- **RAM**: 4GB minimum, 8GB recommended (for llama3.2:3b)
- **Storage**: 2GB free space minimum
- **OS**: Windows, macOS, or Linux

## 🚀 Quick Start

### Automated Setup (Recommended)

**For Linux/Mac:**
```bash
# Make the script executable
chmod +x start_and_test.sh

# Run the setup and start script
./start_and_test.sh
```

**For Windows:**
```cmd
# Double-click start_and_test.bat or run:
start_and_test.bat
```

The script will automatically:
- ✅ Check system requirements
- ✅ Install Ollama if needed
- ✅ Pull the llama3.2:3b model
- ✅ Create virtual environment
- ✅ Install Python dependencies
- ✅ Start the application

### Manual Setup

If you prefer manual setup:

1. **Install Ollama and pull the model:**
   ```bash
   # Install Ollama (follow instructions at https://ollama.ai/)

   # Pull the required model
   ollama pull llama3.2:3b

   # Start Ollama service (if not auto-started)
   ollama serve
   ```

2. **Set up Python environment:**
   ```bash
   # Create virtual environment
   python -m venv venv

   # Activate virtual environment
   # On Linux/Mac:
   source venv/bin/activate
   # On Windows:
   venv\Scripts\activate

   # Install dependencies
   pip install -r requirements_complete.txt
   ```

3. **Start the application:**
   ```bash
   python main_corrected.py
   ```

## 🌐 Accessing the Application

Once started, the application will be available at:
- **Main Demo**: http://localhost:8000/
- **Live Demo**: http://localhost:8000/static/live-demo.html
- **Model Management**: http://localhost:8000/static/llm-providers.html
- **System Architecture**: http://localhost:8000/static/architecture.html
- **Deployment Tools**: http://localhost:8000/static/deploy.html

## 🔑 Key Features Explained

### 🤖 Live Demo Page
- Interactive chat with llama3.2:3b model
- Real-time knowledge graph generation
- 3D visualization of entities and relationships
- Document upload and processing

### 🦙 LLM Providers Page
- Model installation and management
- Performance monitoring and benchmarking
- Resource usage tracking
- Model comparison tools

### 🏗️ Architecture Page
- System component visualization
- Real-time performance metrics
- Interactive system diagrams
- Health monitoring dashboards

### 🚀 Deploy Page
- Automated deployment workflows
- System status monitoring
- Configuration management
- Troubleshooting tools

## 📊 API Endpoints

### Chat & AI
- `POST /api/chat` - Chat with AI
- `POST /api/demo/interactive-chat` - Demo chat endpoint

### Model Management
- `GET /api/providers/ollama/models` - List available models
- `POST /api/providers/ollama/pull/{model_name}` - Pull a new model
- `DELETE /api/providers/ollama/remove/{model_name}` - Remove a model
- `POST /api/providers/set-default/{model_name}` - Set default model

### System Information
- `GET /health` - System health check
- `GET /api/architecture/system-info` - Detailed system info
- `GET /api/deploy/status` - Deployment status

### Data Export
- `GET /export/graph` - Export knowledge graph data
- `GET /api/graph/data` - Get current graph data

## ⚙️ Configuration

The application can be configured via the `.env` file:

```env
# Application Settings
DEBUG=true
PORT=8000

# Ollama Configuration
OLLAMA_HOST=http://localhost:11434
DEFAULT_MODEL=llama3.2:3b

# Performance Settings
MAX_FILE_SIZE=52428800
CHUNK_SIZE=1000
SIMILARITY_THRESHOLD=0.7
```

## 🔧 Troubleshooting

### Common Issues

**1. Ollama Connection Failed**
```bash
# Check if Ollama is running
ollama list

# If not running, start it
ollama serve

# Test connection
curl http://localhost:11434/api/version
```

**2. Model Not Found**
```bash
# Pull the required model
ollama pull llama3.2:3b

# List available models
ollama list
```

**3. Python Dependencies Issues**
```bash
# Upgrade pip
pip install --upgrade pip

# Reinstall dependencies
pip install -r requirements_complete.txt --force-reinstall
```

**4. Port Already in Use**
```bash
# Change port in .env file or kill process using port 8000
lsof -ti:8000 | xargs kill -9
```

### Getting Help

1. **Check the Deploy page** at http://localhost:8000/static/deploy.html for automated diagnostics
2. **View application logs** in the `logs/` directory
3. **Check system health** at http://localhost:8000/health

## 📚 Development

### Adding New Models

To add support for new Ollama models:

1. **Pull the model:**
   ```bash
   ollama pull model-name
   ```

2. **Update configuration:**
   ```python
   # In main_corrected.py, update:
   config.DEFAULT_MODEL = "new-model-name"
   ```

3. **Restart the application**

### Custom Document Processors

To add new document types, modify the `DocumentService` class in `main_corrected.py`:

```python
self.supported_types = {
    '.pdf': self._process_pdf,
    '.docx': self._process_docx,
    '.txt': self._process_txt,
    '.md': self._process_markdown,
    '.new_type': self._process_new_type  # Add your processor
}
```

## 🛡️ Security & Privacy

- **🔒 Local Processing**: All AI processing happens locally with Ollama
- **🚫 No External APIs**: No data sent to external services
- **📁 Local Storage**: All data stored locally on your machine
- **🔐 CORS Protection**: Configurable CORS settings for security

## 📈 Performance Optimization

### For Better Performance:
1. **Use SSD storage** for faster model loading
2. **Increase RAM** to 16GB+ for larger models
3. **GPU acceleration** (if supported by Ollama)
4. **Adjust chunk size** in .env for your use case

### Model Recommendations:
- **llama3.2:3b** - Best balance of speed and quality (default)
- **llama3.2:1b** - Fastest, lower quality
- **llama3.2:8b** - Highest quality, slower (requires more RAM)

## 🤝 Contributing

This is a complete, production-ready application. To contribute:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is open source and available under the MIT License.

## 🙏 Acknowledgments

- **Ollama** - For excellent local LLM infrastructure
- **Meta** - For the Llama models
- **FastAPI** - For the web framework
- **Three.js** - For 3D visualization
- **ChromaDB** - For vector storage

---

## 🚀 Ready to Deploy!

This package contains everything you need for a complete knowledge graph application:

✅ **Complete backend** with corrected Ollama integration  
✅ **Four professional web interfaces** with full functionality  
✅ **Automated setup scripts** for easy deployment  
✅ **Comprehensive documentation** and troubleshooting  
✅ **Production-ready code** with error handling  

**Start exploring your knowledge graphs today!** 🧠✨
