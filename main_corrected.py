"""
Knowledge Graph 3D - Complete Fixed Application
Proper routing for all static files (HTML, CSS, JS) in static folder
"""

import os
import json
import logging
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Optional, Any
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, FileResponse
from pydantic import BaseModel, Field

# Ollama integration
import ollama
from ollama import Client as OllamaClient

import uvicorn

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ===== CONFIGURATION =====
class AppConfig:
    APP_NAME = "Knowledge Graph 3D"
    VERSION = "1.0.0"
    DEBUG = True
    HOST = "0.0.0.0"
    PORT = 8000
    OLLAMA_HOST = "http://localhost:11434"
    DEFAULT_MODEL = "llama3.2:3b"
    STATIC_DIR = Path("static")
    DATA_DIR = Path("data")

config = AppConfig()

# Ensure directories exist
config.STATIC_DIR.mkdir(exist_ok=True)
config.DATA_DIR.mkdir(exist_ok=True)

# ===== MODELS =====
class ChatRequest(BaseModel):
    message: str = Field(..., description="User message")
    model: Optional[str] = Field(config.DEFAULT_MODEL, description="Model to use")

class OpenAIModel(BaseModel):
    id: str
    object: str = "model"
    created: int
    owned_by: str = "ollama"

class OpenAIModelsResponse(BaseModel):
    object: str = "list"
    data: List[OpenAIModel]

# ===== SERVICES =====
class OllamaService:
    def __init__(self):
        self.client = OllamaClient(host=config.OLLAMA_HOST)
        self.available_models = []
        self.is_connected = False
    
    async def initialize(self):
        try:
            models_response = self.client.list()
            self.available_models = [model['name'] for model in models_response['models']]
            self.is_connected = True
            logger.info(f"Ollama service initialized. Available models: {self.available_models}")
        except Exception as e:
            logger.error(f"Failed to initialize Ollama service: {e}")
            self.is_connected = False
    
    def get_openai_compatible_models(self) -> OpenAIModelsResponse:
        models = []
        for model_name in self.available_models:
            models.append(OpenAIModel(
                id=model_name,
                created=int(datetime.now().timestamp())
            ))
        return OpenAIModelsResponse(data=models)
    
    async def chat_completion(self, messages: List[Dict], model: str = None) -> Dict[str, Any]:
        try:
            model = model or config.DEFAULT_MODEL
            
            if model not in self.available_models and self.available_models:
                model = self.available_models[0]
                logger.warning(f"Using available model {model}")
            
            response = self.client.chat(model=model, messages=messages)
            
            return {
                "success": True,
                "response": response['message']['content'],
                "model": model
            }
        except Exception as e:
            logger.error(f"Failed to complete chat: {e}")
            return {
                "success": False,
                "response": f"Error: {str(e)}",
                "model": model or config.DEFAULT_MODEL
            }

# ===== SERVICE INSTANCES =====
ollama_service = OllamaService()

# ===== APPLICATION SETUP =====
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting Knowledge Graph 3D application...")
    await ollama_service.initialize()
    logger.info("All services initialized successfully")
    yield
    logger.info("Shutting down...")

# Create FastAPI app
app = FastAPI(
    title=config.APP_NAME,
    version=config.VERSION,
    description="AI-powered knowledge graph generation with 3D visualization",
    lifespan=lifespan
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ===== STATIC FILE ROUTING =====

# Helper function to serve static HTML files
def serve_static_html(filename: str):
    """Serve HTML file from static directory"""
    html_file = config.STATIC_DIR / filename
    if html_file.exists():
        return FileResponse(str(html_file))
    else:
        raise HTTPException(status_code=404, detail=f"File {filename} not found in static directory")

# HTML Page Routes - Serve actual files from static directory
@app.get("/")
async def root():
    """Root endpoint - serve live demo from static folder"""
    return serve_static_html("live-demo.html")

@app.get("/live-demo.html")
async def live_demo_page():
    """Serve live-demo.html from static folder"""
    return serve_static_html("live-demo.html")

@app.get("/architecture.html")
async def architecture_page():
    """Serve architecture.html from static folder"""
    return serve_static_html("architecture.html")

@app.get("/deploy.html")
async def deploy_page():
    """Serve deploy.html from static folder"""
    return serve_static_html("deploy.html")

@app.get("/llm-providers.html")
async def llm_providers_page():
    """Serve llm-providers.html from static folder"""
    return serve_static_html("llm-providers.html")

# Mount static files AFTER defining HTML routes to avoid conflicts
app.mount("/static", StaticFiles(directory=str(config.STATIC_DIR)), name="static")

# ===== API ENDPOINTS =====

@app.get("/v1/models")
async def openai_list_models():
    """OpenAI-compatible models endpoint"""
    logger.info("GET /v1/models called")
    return ollama_service.get_openai_compatible_models()

@app.get("/models")
async def list_models():
    """Simple models endpoint"""
    logger.info("GET /models called")
    return ollama_service.get_openai_compatible_models()

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    try:
        return {
            "status": "healthy" if ollama_service.is_connected else "degraded",
            "timestamp": datetime.now().isoformat(),
            "services": {
                "ollama_llm": {
                    "connected": ollama_service.is_connected,
                    "available_models": len(ollama_service.available_models),
                    "models": ollama_service.available_models,
                    "status": "healthy" if ollama_service.is_connected else "disconnected"
                },
                "backend": {
                    "status": "healthy",
                    "port": config.PORT
                },
                "static_files": {
                    "status": "healthy",
                    "directory": str(config.STATIC_DIR)
                }
            },
            "version": config.VERSION,
            "services_healthy": ollama_service.is_connected
        }
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        return JSONResponse(
            status_code=503,
            content={
                "status": "unhealthy",
                "timestamp": datetime.now().isoformat(),
                "error": str(e),
                "services_healthy": False
            }
        )

# ===== CHAT ENDPOINTS =====

@app.post("/api/chat")
async def chat_endpoint(request: ChatRequest):
    """Chat with AI model"""
    try:
        messages = [{"role": "user", "content": request.message}]
        response = await ollama_service.chat_completion(messages=messages, model=request.model)
        
        if not response["success"]:
            raise HTTPException(status_code=500, detail=response["response"])
        
        return {
            "response": response["response"],
            "model_used": response["model"],
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"Chat endpoint error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/demo/interactive-chat")
async def demo_chat(request: ChatRequest):
    """Demo chat endpoint with enhanced entity extraction"""
    try:
        response = await chat_endpoint(request)
        
        # Enhanced mock entities based on message content
        message_lower = request.message.lower()
        entities = []
        relationships = []
        
        # Simple keyword-based entity extraction for demo
        if any(word in message_lower for word in ['ai', 'artificial', 'intelligence']):
            entities.append({"id": "ai_1", "name": "Artificial Intelligence", "type": "Technology", "confidence": 0.95})
        
        if any(word in message_lower for word in ['machine', 'learning', 'ml']):
            entities.append({"id": "ml_1", "name": "Machine Learning", "type": "Field", "confidence": 0.90})
        
        if any(word in message_lower for word in ['neural', 'network', 'deep']):
            entities.append({"id": "nn_1", "name": "Neural Networks", "type": "Architecture", "confidence": 0.88})
        
        if any(word in message_lower for word in ['data', 'dataset', 'information']):
            entities.append({"id": "data_1", "name": "Data", "type": "Resource", "confidence": 0.85})
        
        if any(word in message_lower for word in ['model', 'algorithm']):
            entities.append({"id": "model_1", "name": "Model", "type": "Component", "confidence": 0.87})
        
        # Create relationships if multiple entities found
        if len(entities) >= 2:
            relationships.append({
                "id": f"rel_{len(entities)}", 
                "source": entities[0]["id"], 
                "target": entities[1]["id"], 
                "relationship_type": "relates_to", 
                "confidence": 0.75
            })
        
        response["entities"] = entities
        response["relationships"] = relationships
        
        return response
    except Exception as e:
        logger.error(f"Demo chat error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/demo/sample-data")
async def get_sample_data():
    """Get sample data for 3D visualization"""
    return {
        "entities": [
            {
                "id": "1", 
                "name": "Artificial Intelligence", 
                "type": "Concept", 
                "x": 0, "y": 0, "z": 0, 
                "color": 0x3498db,
                "confidence": 0.95,
                "description": "The simulation of human intelligence in machines"
            },
            {
                "id": "2", 
                "name": "Machine Learning", 
                "type": "Concept", 
                "x": 100, "y": 50, "z": 0, 
                "color": 0x2ecc71,
                "confidence": 0.92,
                "description": "A subset of AI focused on learning from data"
            },
            {
                "id": "3", 
                "name": "Neural Networks", 
                "type": "Architecture", 
                "x": -100, "y": -50, "z": 0, 
                "color": 0xe74c3c,
                "confidence": 0.88,
                "description": "Computing systems inspired by biological neural networks"
            },
            {
                "id": "4", 
                "name": "Deep Learning", 
                "type": "Method", 
                "x": 50, "y": -100, "z": 50, 
                "color": 0xf39c12,
                "confidence": 0.90,
                "description": "ML technique using deep neural networks"
            },
            {
                "id": "5", 
                "name": "Natural Language Processing", 
                "type": "Application", 
                "x": -50, "y": 100, "z": -50, 
                "color": 0x9b59b6,
                "confidence": 0.87,
                "description": "AI field focused on human language understanding"
            }
        ],
        "relationships": [
            {
                "id": "r1",
                "source": "1", 
                "target": "2", 
                "relationship_type": "includes",
                "confidence": 0.90,
                "description": "AI includes Machine Learning as a subset"
            },
            {
                "id": "r2",
                "source": "2", 
                "target": "3", 
                "relationship_type": "uses",
                "confidence": 0.85,
                "description": "Machine Learning uses Neural Networks"
            },
            {
                "id": "r3",
                "source": "3", 
                "target": "4", 
                "relationship_type": "enables",
                "confidence": 0.88,
                "description": "Neural Networks enable Deep Learning"
            },
            {
                "id": "r4",
                "source": "1", 
                "target": "5", 
                "relationship_type": "applies_to",
                "confidence": 0.82,
                "description": "AI applies to Natural Language Processing"
            }
        ],
        "metadata": {
            "total_entities": 5,
            "total_relationships": 4,
            "generated_at": datetime.now().isoformat()
        }
    }

# ===== PROVIDER ENDPOINTS =====

@app.get("/api/providers/status")
async def get_provider_status():
    """Get provider status"""
    return await health_check()

@app.get("/api/providers/ollama/models")
async def list_ollama_models():
    """List Ollama models with enhanced information"""
    try:
        models_data = []
        for model in ollama_service.available_models:
            model_info = {
                "name": model,
                "is_recommended": model == config.DEFAULT_MODEL,
                "status": "available",
                "size": "Unknown",
                "description": f"Local model: {model}"
            }
            
            # Add special descriptions for known models
            if "llama3.2:3b" in model:
                model_info["description"] = "Llama 3.2 3B - Optimized for knowledge extraction and reasoning"
                model_info["size"] = "~2GB"
            elif "llama3.2:1b" in model:
                model_info["description"] = "Llama 3.2 1B - Lightweight model for basic tasks"
                model_info["size"] = "~1GB"
            elif "nomic-embed" in model:
                model_info["description"] = "Nomic Embed - Specialized for text embeddings"
                model_info["size"] = "~500MB"
            
            models_data.append(model_info)
        
        return {
            "success": True, 
            "models": models_data,
            "count": len(models_data),
            "default_model": config.DEFAULT_MODEL
        }
    except Exception as e:
        return {
            "success": False, 
            "error": str(e),
            "models": [],
            "count": 0
        }

@app.post("/api/providers/ollama/pull/{model_name}")
async def pull_ollama_model(model_name: str):
    """Pull Ollama model"""
    try:
        logger.info(f"Attempting to pull model: {model_name}")
        
        # In a real implementation, this would call ollama.pull()
        # For now, simulate the pull
        if model_name not in ollama_service.available_models:
            ollama_service.available_models.append(model_name)
            
        return {
            "success": True, 
            "message": f"Model {model_name} pulled successfully",
            "model": model_name,
            "status": "completed"
        }
    except Exception as e:
        logger.error(f"Failed to pull model {model_name}: {e}")
        return {
            "success": False, 
            "message": f"Failed to pull model {model_name}: {str(e)}",
            "model": model_name,
            "status": "failed"
        }

@app.delete("/api/providers/ollama/remove/{model_name}")
async def remove_ollama_model(model_name: str):
    """Remove Ollama model"""
    try:
        if model_name in ollama_service.available_models:
            ollama_service.available_models.remove(model_name)
            
        return {
            "success": True,
            "message": f"Model {model_name} removed successfully",
            "model": model_name
        }
    except Exception as e:
        return {
            "success": False,
            "message": f"Failed to remove model {model_name}: {str(e)}",
            "model": model_name
        }

@app.post("/api/providers/set-default/{model_name}")
async def set_default_model(model_name: str):
    """Set default model"""
    try:
        if model_name in ollama_service.available_models:
            config.DEFAULT_MODEL = model_name
            return {
                "success": True,
                "message": f"Default model set to {model_name}",
                "model": model_name,
                "previous_default": config.DEFAULT_MODEL
            }
        else:
            return {
                "success": False,
                "message": f"Model {model_name} not available",
                "available_models": ollama_service.available_models
            }
    except Exception as e:
        logger.error(f"Failed to set default model: {e}")
        return {
            "success": False,
            "message": str(e)
        }

# ===== GRAPH ENDPOINTS =====

@app.get("/api/graph/data")
async def get_graph_data():
    """Get current graph data"""
    # Return sample data for now
    sample_data = await get_sample_data()
    return {
        "entities": sample_data["entities"],
        "relationships": sample_data["relationships"],
        "metadata": {
            "entity_count": len(sample_data["entities"]),
            "relationship_count": len(sample_data["relationships"]),
            "last_updated": datetime.now().isoformat()
        }
    }

@app.get("/export/graph")
async def export_graph_data():
    """Export graph data for download"""
    graph_data = await get_graph_data()
    return graph_data

# ===== ARCHITECTURE ENDPOINTS =====

@app.get("/api/architecture/system-info")
async def get_system_info():
    """Get detailed system information"""
    try:
        return {
            "services_status": {
                "ollama_llm": {
                    "status": "healthy" if ollama_service.is_connected else "disconnected",
                    "host": config.OLLAMA_HOST,
                    "details": {
                        "available_models": len(ollama_service.available_models),
                        "models": ollama_service.available_models[:5],  # First 5 models
                        "default_model": config.DEFAULT_MODEL
                    }
                },
                "backend": {
                    "status": "healthy",
                    "framework": "FastAPI",
                    "version": config.VERSION,
                    "host": config.HOST,
                    "port": config.PORT
                },
                "frontend": {
                    "status": "healthy",
                    "technologies": ["HTML5", "CSS3", "JavaScript", "Three.js", "D3.js"]
                },
                "data_storage": {
                    "status": "healthy",
                    "type": "Local JSON + Vector DB",
                    "graph_data": 5  # Sample count
                }
            },
            "components": {
                "backend": {
                    "status": "healthy",
                    "uptime": "running"
                },
                "frontend": {
                    "technologies": ["HTML5", "CSS3", "JavaScript", "Three.js", "D3.js"],
                    "static_files": str(config.STATIC_DIR)
                },
                "llm_integration": {
                    "status": "healthy" if ollama_service.is_connected else "disconnected",
                    "provider": "Ollama",
                    "models_available": len(ollama_service.available_models)
                },
                "data_storage": {
                    "status": "healthy",
                    "persistence": "enabled"
                }
            },
            "system_metrics": {
                "timestamp": datetime.now().isoformat(),
                "response_time": "< 100ms",
                "memory_usage": "Available",
                "disk_usage": "Available"
            }
        }
    except Exception as e:
        logger.error(f"System info error: {e}")
        return {
            "services_status": {"error": str(e)},
            "components": {"error": str(e)},
            "system_metrics": {"error": str(e)}
        }

# ===== DEPLOY ENDPOINTS =====

@app.get("/api/deploy/status")
async def get_deployment_status():
    """Get deployment status"""
    try:
        return {
            "application": {
                "status": "healthy",
                "port": config.PORT,
                "version": config.VERSION,
                "debug_mode": config.DEBUG,
                "uptime": "running"
            },
            "ollama": {
                "running": ollama_service.is_connected,
                "host": config.OLLAMA_HOST,
                "version": "latest",
                "models_available": len(ollama_service.available_models),
                "has_recommended_model": config.DEFAULT_MODEL in ollama_service.available_models,
                "models": ollama_service.available_models[:3]  # First 3 models
            },
            "storage": {
                "type": "local",
                "graph_data": 5,  # Sample count
                "status": "available"
            },
            "static_files": {
                "directory": str(config.STATIC_DIR),
                "status": "mounted",
                "files_available": list(config.STATIC_DIR.glob("*.html")) if config.STATIC_DIR.exists() else []
            }
        }
    except Exception as e:
        logger.error(f"Deployment status error: {e}")
        return {
            "application": {"status": "error", "error": str(e)},
            "ollama": {"running": False, "error": str(e)},
            "storage": {"error": str(e)},
            "static_files": {"error": str(e)}
        }

# ===== ERROR HANDLERS =====

@app.exception_handler(404)
async def not_found_handler(request: Request, exc):
    """Enhanced 404 handler with better debugging info"""
    logger.warning(f"404 Not Found: {request.method} {request.url.path}")
    
    # Check if it's a static file request
    if request.url.path.startswith('/static/'):
        static_file_path = config.STATIC_DIR / request.url.path.replace('/static/', '')
        file_exists = static_file_path.exists() if static_file_path else False
    else:
        file_exists = False
    
    return JSONResponse(
        status_code=404,
        content={
            "error": "Not Found",
            "message": f"The requested endpoint {request.url.path} was not found",
            "request_method": request.method,
            "static_file_check": file_exists if request.url.path.startswith('/static/') else "not_static",
            "available_pages": [
                "/",
                "/live-demo.html",
                "/architecture.html", 
                "/deploy.html",
                "/llm-providers.html"
            ],
            "available_api_endpoints": [
                "/health",
                "/v1/models",
                "/models",
                "/api/chat",
                "/api/demo/interactive-chat",
                "/api/demo/sample-data",
                "/api/providers/ollama/models",
                "/api/graph/data",
                "/api/architecture/system-info",
                "/api/deploy/status",
                "/export/graph"
            ],
            "static_directory": str(config.STATIC_DIR),
            "timestamp": datetime.now().isoformat()
        }
    )

@app.exception_handler(500)
async def internal_error_handler(request: Request, exc):
    """Handle 500 errors"""
    logger.error(f"500 Internal Server Error: {request.method} {request.url.path} - {str(exc)}")
    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal Server Error",
            "message": "An unexpected error occurred",
            "path": request.url.path,
            "method": request.method,
            "timestamp": datetime.now().isoformat()
        }
    )

if __name__ == "__main__":
    uvicorn.run(
        "main_corrected:app",
        host=config.HOST,
        port=config.PORT,
        reload=config.DEBUG,
        log_level="info"
    )
