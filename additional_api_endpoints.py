
# Additional API endpoints for Live Demo, LLM Providers, Architecture, and Deploy pages
# Add these to your existing main_fixed.py file

from datetime import datetime
import platform
import psutil
import subprocess
import os

# Live Demo endpoints
@app.get("/api/demo/sample-data")
async def get_demo_sample_data():
    """Get sample data for live demo"""
    try:
        sample_entities = [
            {
                "id": "demo_1",
                "name": "Artificial Intelligence", 
                "type": "Technology",
                "description": "Field of computer science focused on creating intelligent machines",
                "confidence": 0.95
            },
            {
                "id": "demo_2",
                "name": "Machine Learning",
                "type": "Concept", 
                "description": "Subset of AI that learns from data",
                "confidence": 0.92
            },
            {
                "id": "demo_3",
                "name": "Neural Networks",
                "type": "Method",
                "description": "Computing systems inspired by biological neural networks", 
                "confidence": 0.88
            },
            {
                "id": "demo_4",
                "name": "Llama 3.2",
                "type": "Model",
                "description": "Advanced language model by Meta",
                "confidence": 0.90
            }
        ]

        sample_relationships = [
            {
                "id": "demo_rel_1",
                "source": "demo_2", 
                "target": "demo_1",
                "relationship_type": "part_of",
                "description": "Machine Learning is part of AI"
            },
            {
                "id": "demo_rel_2",
                "source": "demo_3",
                "target": "demo_2", 
                "relationship_type": "implements",
                "description": "Neural Networks implement ML algorithms"
            },
            {
                "id": "demo_rel_3",
                "source": "demo_4",
                "target": "demo_3",
                "relationship_type": "uses", 
                "description": "Llama 3.2 uses neural network architecture"
            }
        ]

        return {
            "entities": sample_entities,
            "relationships": sample_relationships
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/demo/interactive-chat")
async def demo_interactive_chat(request: dict):
    """Interactive demo chat with llama3.2:3b"""
    try:
        message = request.get("message", "")

        # Use llama3.2:3b specifically
        demo_response = await ollama_llm_service.chat(
            messages=[{"role": "user", "content": message}],
            model="llama3.2:3b"
        )

        # Extract entities from the conversation
        extraction = await ollama_llm_service.extract_entities_and_relationships(
            text=f"User: {message}\nAssistant: {demo_response}",
            model="llama3.2:3b"
        )

        return {
            "response": demo_response,
            "entities": extraction.get("entities", []),
            "relationships": extraction.get("relationships", []),
            "model_used": "llama3.2:3b"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# LLM Providers endpoints
@app.get("/api/providers/ollama/models")
async def get_ollama_models():
    """Get all available Ollama models"""
    try:
        models = await ollama_llm_service.list_models()

        # Enhance with model information
        enhanced_models = []
        for model in models:
            model_info = {
                "name": model.get("name", "unknown"),
                "size": model.get("size", 0),
                "modified_at": model.get("modified_at", ""),
                "is_recommended": "llama3.2" in model.get("name", "").lower(),
                "description": get_model_description(model.get("name", "")),
                "capabilities": get_model_capabilities(model.get("name", ""))
            }
            enhanced_models.append(model_info)

        return {
            "models": enhanced_models,
            "total_count": len(enhanced_models),
            "recommended_model": "llama3.2:3b"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/providers/ollama/pull/{model_name}")
async def pull_ollama_model(model_name: str):
    """Pull a specific Ollama model"""
    try:
        success = await ollama_llm_service.pull_model(model_name)
        return {
            "success": success,
            "model": model_name,
            "message": f"Model {model_name} {'pulled successfully' if success else 'failed to pull'}"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/providers/ollama/remove/{model_name}")
async def remove_ollama_model(model_name: str):
    """Remove an Ollama model"""
    try:
        # Use ollama client to remove model
        result = subprocess.run(
            ["ollama", "rm", model_name], 
            capture_output=True, 
            text=True
        )
        success = result.returncode == 0

        return {
            "success": success,
            "model": model_name,
            "message": f"Model {model_name} {'removed successfully' if success else 'failed to remove'}"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/providers/set-default/{model_name}")
async def set_default_model(model_name: str):
    """Set default model for the application"""
    try:
        # Update the service default model
        ollama_llm_service.default_model = model_name

        return {
            "success": True,
            "default_model": model_name,
            "message": f"Default model set to {model_name}"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Architecture endpoints
@app.get("/api/architecture/system-info")
async def get_system_architecture():
    """Get comprehensive system architecture information"""
    try:
        # System information
        system_info = {
            "platform": platform.platform(),
            "python_version": platform.python_version(),
            "cpu_count": psutil.cpu_count(),
            "memory_total": psutil.virtual_memory().total,
            "memory_available": psutil.virtual_memory().available
        }

        # Service status
        llm_health = await ollama_llm_service.health_check()
        embedding_health = await ollama_embedding_service.health_check()
        graph_connected = await graph_service.is_connected()

        services_status = {
            "ollama_llm": llm_health,
            "ollama_embedding": embedding_health, 
            "graph_storage": "connected" if graph_connected else "local_fallback",
            "document_processor": "active"
        }

        # Architecture components
        components = {
            "frontend": {
                "technologies": ["HTML5", "CSS3", "JavaScript ES6", "Three.js"],
                "location": "static/",
                "status": "active"
            },
            "backend": {
                "framework": "FastAPI",
                "python_version": platform.python_version(),
                "async_support": True,
                "status": "active"
            },
            "llm_integration": {
                "provider": "Ollama",
                "default_model": ollama_llm_service.default_model,
                "models_available": len(await ollama_llm_service.list_models()),
                "status": llm_health["status"]
            },
            "data_storage": {
                "graph_db": "Neo4j" if settings.database.use_neo4j else "Local JSON",
                "vector_db": "ChromaDB",
                "caching": "In-memory + File",
                "status": "active"
            }
        }

        return {
            "system_info": system_info,
            "services_status": services_status,
            "components": components,
            "timestamp": datetime.utcnow().isoformat()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/architecture/data-flow")
async def get_data_flow():
    """Get data flow information for architecture visualization"""
    try:
        data_flow = {
            "input_processing": [
                {"step": 1, "component": "User Input", "description": "Chat messages or document uploads"},
                {"step": 2, "component": "FastAPI Router", "description": "Route requests to appropriate handlers"},
                {"step": 3, "component": "Service Layer", "description": "Process through specialized services"}
            ],
            "llm_processing": [
                {"step": 1, "component": "Ollama LLM Service", "description": "Send to llama3.2:3b model"},
                {"step": 2, "component": "Response Generation", "description": "Generate AI response"},
                {"step": 3, "component": "Entity Extraction", "description": "Extract entities and relationships"}
            ],
            "data_storage": [
                {"step": 1, "component": "Graph Service", "description": "Store entities/relationships"},
                {"step": 2, "component": "Embedding Service", "description": "Generate and store vectors"},
                {"step": 3, "component": "Persistence Layer", "description": "Save to databases"}
            ],
            "visualization": [
                {"step": 1, "component": "3D Renderer", "description": "Create Three.js visualization"},
                {"step": 2, "component": "Real-time Updates", "description": "WebSocket broadcasting"},
                {"step": 3, "component": "User Interface", "description": "Interactive frontend"}
            ]
        }

        return data_flow
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Deploy endpoints
@app.get("/api/deploy/requirements")
async def get_deployment_requirements():
    """Get deployment requirements and checklist"""
    try:
        requirements = {
            "system_requirements": {
                "python": "3.8+",
                "memory": "4GB RAM minimum, 8GB recommended",
                "storage": "2GB free space for models",
                "os": "Linux, macOS, Windows"
            },
            "dependencies": {
                "ollama": {
                    "required": True,
                    "version": "latest",
                    "installation": "https://ollama.ai/download",
                    "models_needed": ["llama3.2:3b"]
                },
                "python_packages": {
                    "required": True,
                    "file": "requirements_complete.txt",
                    "key_packages": ["fastapi", "ollama", "chromadb", "sentence-transformers"]
                }
            },
            "optional_components": {
                "neo4j": {
                    "required": False,
                    "purpose": "Enhanced graph storage",
                    "fallback": "Local JSON storage available"
                },
                "gpu_acceleration": {
                    "required": False,
                    "purpose": "Faster model inference",
                    "setup": "CUDA drivers + appropriate Ollama configuration"
                }
            }
        }

        return requirements
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/deploy/status")
async def get_deployment_status():
    """Get current deployment status and health"""
    try:
        # Check Ollama installation
        ollama_installed = True
        try:
            result = subprocess.run(["ollama", "--version"], capture_output=True, text=True)
            ollama_version = result.stdout.strip() if result.returncode == 0 else "unknown"
        except FileNotFoundError:
            ollama_installed = False
            ollama_version = "not_installed"

        # Check models
        available_models = await ollama_llm_service.list_models()
        has_llama32 = any("llama3.2" in model.get("name", "").lower() for model in available_models)

        # Check services
        services_health = await health_check()

        deployment_status = {
            "ollama": {
                "installed": ollama_installed,
                "version": ollama_version,
                "running": await ollama_llm_service.is_available(),
                "models_available": len(available_models),
                "has_recommended_model": has_llama32
            },
            "application": {
                "status": services_health["status"],
                "services": services_health["services"],
                "uptime": "Active",
                "port": settings.port
            },
            "storage": {
                "graph_data": len(graph_service.entities),
                "vector_data": "ChromaDB active" if ollama_embedding_service.chroma_client else "Unavailable",
                "local_storage": os.path.exists("data/graph")
            },
            "recommendations": get_deployment_recommendations(ollama_installed, has_llama32, services_health)
        }

        return deployment_status
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/deploy/setup")
async def auto_setup_deployment():
    """Automated deployment setup"""
    try:
        setup_steps = []

        # Step 1: Check Ollama
        if not await ollama_llm_service.is_available():
            setup_steps.append({
                "step": "ollama_check",
                "status": "failed", 
                "message": "Ollama not available. Please install Ollama first.",
                "action": "Visit https://ollama.ai to install"
            })
        else:
            setup_steps.append({
                "step": "ollama_check",
                "status": "success",
                "message": "Ollama is running"
            })

        # Step 2: Pull required models
        models_to_check = ["llama3.2:3b"]
        for model in models_to_check:
            try:
                success = await ollama_llm_service.ensure_model(model)
                setup_steps.append({
                    "step": f"model_{model}",
                    "status": "success" if success else "failed",
                    "message": f"Model {model} {'available' if success else 'needs to be pulled'}"
                })
            except Exception as e:
                setup_steps.append({
                    "step": f"model_{model}",
                    "status": "failed",
                    "message": f"Error checking model {model}: {str(e)}"
                })

        # Step 3: Initialize services
        try:
            await graph_service.initialize()
            setup_steps.append({
                "step": "graph_service",
                "status": "success",
                "message": "Graph service initialized"
            })
        except Exception as e:
            setup_steps.append({
                "step": "graph_service", 
                "status": "warning",
                "message": f"Graph service issue: {str(e)}"
            })

        overall_success = all(step["status"] == "success" for step in setup_steps if step["status"] != "warning")

        return {
            "success": overall_success,
            "setup_steps": setup_steps,
            "message": "Setup completed" if overall_success else "Setup completed with issues"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Helper functions
def get_model_description(model_name: str) -> str:
    """Get description for a model"""
    descriptions = {
        "llama3.2:3b": "Fast, efficient 3B parameter model perfect for chat and entity extraction",
        "llama3.2:1b": "Ultra-lightweight 1B parameter model for resource-constrained environments", 
        "llama3.2:8b": "Powerful 8B parameter model with enhanced reasoning capabilities",
        "llama3.1": "Previous generation Llama model with good performance",
        "codellama": "Specialized model for code generation and programming tasks",
        "mistral": "Alternative high-performance language model",
        "nomic-embed-text": "Specialized embedding model for text vectorization"
    }

    for key, desc in descriptions.items():
        if key in model_name.lower():
            return desc

    return "Language model for general purpose text generation"

def get_model_capabilities(model_name: str) -> list:
    """Get capabilities for a model"""
    if "llama3.2" in model_name.lower():
        return ["Chat", "Entity Extraction", "Text Analysis", "Q&A", "Summarization"]
    elif "codellama" in model_name.lower():
        return ["Code Generation", "Code Explanation", "Debugging", "Programming Q&A"]
    elif "embed" in model_name.lower():
        return ["Text Embedding", "Semantic Search", "Similarity Matching"]
    else:
        return ["Text Generation", "Chat", "Q&A"]

def get_deployment_recommendations(ollama_installed: bool, has_llama32: bool, services_health: dict) -> list:
    """Get deployment recommendations"""
    recommendations = []

    if not ollama_installed:
        recommendations.append({
            "priority": "high",
            "message": "Install Ollama for LLM functionality",
            "action": "Visit https://ollama.ai/download"
        })

    if not has_llama32:
        recommendations.append({
            "priority": "medium", 
            "message": "Pull llama3.2:3b model for optimal performance",
            "action": "Run: ollama pull llama3.2:3b"
        })

    if services_health["status"] != "healthy":
        recommendations.append({
            "priority": "high",
            "message": "Some services are not running properly", 
            "action": "Check service logs and restart if needed"
        })

    if not recommendations:
        recommendations.append({
            "priority": "info",
            "message": "Deployment is healthy and ready to use",
            "action": "No action needed"
        })

    return recommendations
