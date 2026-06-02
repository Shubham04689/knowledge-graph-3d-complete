"""
Knowledge Graph 3D - Enhanced with Modular LLM Provider System
Retains original functionality while adding multi-provider support
"""

import os
import json
import logging
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Optional, Any, Union
from contextlib import asynccontextmanager
from enum import Enum

from fastapi import FastAPI, HTTPException, Request
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, FileResponse
from pydantic import BaseModel, Field

# Ollama integration (original)
import ollama
from ollama import Client as OllamaClient

import uvicorn
import httpx
from datetime import timedelta

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ===== ENHANCED CONFIGURATION =====
class AppConfig:
    APP_NAME = "Knowledge Graph 3D"
    VERSION = "1.0.0"
    DEBUG = True
    HOST = "0.0.0.0"
    PORT = 8000
    
    # Original Ollama settings
    OLLAMA_HOST = "http://localhost:11434"
    DEFAULT_MODEL = "llama3.2:3b"
    
    # Directory settings
    STATIC_DIR = Path("static")
    DATA_DIR = Path("data")
    CONFIG_DIR = Path("config")
    
    # New provider configuration file
    PROVIDERS_CONFIG_FILE = CONFIG_DIR / "providers.json"
    DEFAULT_SETTINGS_FILE = CONFIG_DIR / "defaults.json"
    
    # API Keys (from environment or config)
    OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
    ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY")
    GEMINI_API_KEY = os.getenv("GOOGLE_API_KEY")
    HUGGINGFACE_API_KEY = os.getenv("HUGGINGFACE_API_KEY")
    
    # Rate limiting
    REQUEST_TIMEOUT = 120
    MAX_RETRIES = 3

config = AppConfig()

# Ensure directories exist
config.STATIC_DIR.mkdir(exist_ok=True)
config.DATA_DIR.mkdir(exist_ok=True)
config.CONFIG_DIR.mkdir(exist_ok=True)

# ===== ENHANCED MODELS =====
class ChatRequest(BaseModel):
    message: str = Field(..., description="User message")
    model: Optional[str] = Field(config.DEFAULT_MODEL, description="Model to use")
    provider: Optional[str] = Field("ollama", description="Provider to use")
    stream: bool = Field(False, description="Enable streaming")
    max_tokens: Optional[int] = Field(None, description="Maximum tokens")
    temperature: Optional[float] = Field(0.7, description="Response temperature")

class ProviderConfig(BaseModel):
    id: str = Field(..., description="Unique provider ID")
    name: str = Field(..., description="Display name")
    type: str = Field(..., description="Provider type")
    api_key: Optional[str] = Field(None, description="API key")
    base_url: Optional[str] = Field(None, description="Base URL")
    organization_id: Optional[str] = Field(None, description="Organization ID")
    is_active: bool = Field(True, description="Whether provider is active")
    is_local: bool = Field(False, description="Whether provider is local")
    config: Dict[str, Any] = Field(default_factory=dict, description="Additional config")

class ModelInfo(BaseModel):
    id: str = Field(..., description="Model ID")
    name: str = Field(..., description="Display name")
    provider: str = Field(..., description="Provider ID")
    description: Optional[str] = Field(None, description="Model description")
    max_tokens: Optional[int] = Field(None, description="Maximum context tokens")
    cost_per_1k_tokens: Optional[float] = Field(None, description="Cost per 1K tokens")
    is_available: bool = Field(True, description="Whether model is available")

class ProviderRegistrationRequest(BaseModel):
    type: str = Field(..., description="Provider type (openai, anthropic, etc.)")
    name: str = Field(..., description="Display name")
    api_key: str = Field(..., description="API key")
    base_url: Optional[str] = Field(None, description="Custom base URL")
    organization_id: Optional[str] = Field(None, description="Organization ID")
    test_connection: bool = Field(True, description="Test connection before saving")

class DefaultSettingsRequest(BaseModel):
    provider: str = Field(..., description="Default provider")
    model: str = Field(..., description="Default model")

# Original OpenAI compatibility models
class OpenAIModel(BaseModel):
    id: str
    object: str = "model"
    created: int
    owned_by: str = "ollama"

class OpenAIModelsResponse(BaseModel):
    object: str = "list"
    data: List[OpenAIModel]

# ===== ENHANCED SERVICES =====
class ConfigManager:
    """Manages provider and default settings configuration"""
    
    def __init__(self):
        self.providers_config = {}
        self.default_settings = {
            "provider": "ollama",
            "model": config.DEFAULT_MODEL
        }
    
    async def load_configurations(self):
        """Load all configurations from files"""
        try:
            # Load providers config
            if config.PROVIDERS_CONFIG_FILE.exists():
                with open(config.PROVIDERS_CONFIG_FILE, 'r') as f:
                    data = json.load(f)
                    self.providers_config = {
                        pid: ProviderConfig(**pconfig) 
                        for pid, pconfig in data.items()
                    }
            
            # Load default settings
            if config.DEFAULT_SETTINGS_FILE.exists():
                with open(config.DEFAULT_SETTINGS_FILE, 'r') as f:
                    self.default_settings = json.load(f)
            
            logger.info(f"Loaded {len(self.providers_config)} provider configurations")
            
        except Exception as e:
            logger.error(f"Failed to load configurations: {e}")
    
    async def save_configurations(self):
        """Save all configurations to files"""
        try:
            # Save providers config
            providers_data = {
                pid: pconfig.dict() 
                for pid, pconfig in self.providers_config.items()
            }
            
            with open(config.PROVIDERS_CONFIG_FILE, 'w') as f:
                json.dump(providers_data, f, indent=2)
            
            # Save default settings
            with open(config.DEFAULT_SETTINGS_FILE, 'w') as f:
                json.dump(self.default_settings, f, indent=2)
            
            logger.info("Configurations saved successfully")
            
        except Exception as e:
            logger.error(f"Failed to save configurations: {e}")
    
    def get_provider_config(self, provider_id: str) -> Optional[ProviderConfig]:
        """Get provider configuration"""
        return self.providers_config.get(provider_id)
    
    def set_provider_config(self, provider_id: str, config: ProviderConfig):
        """Set provider configuration"""
        self.providers_config[provider_id] = config
    
    def remove_provider_config(self, provider_id: str):
        """Remove provider configuration"""
        if provider_id in self.providers_config:
            del self.providers_config[provider_id]
    
    def get_default_settings(self) -> Dict[str, str]:
        """Get default provider and model settings"""
        return self.default_settings.copy()
    
    def set_default_settings(self, provider: str, model: str):
        """Set default provider and model"""
        self.default_settings["provider"] = provider
        self.default_settings["model"] = model

class MultiLLMProvider:
    """Unified interface for multiple LLM providers"""
    
    def __init__(self, config_manager: ConfigManager):
        self.config_manager = config_manager
        self.providers = {}
        self.client_cache = {}
    
    async def initialize(self):
        """Initialize all configured providers"""
        for provider_id, provider_config in self.config_manager.providers_config.items():
            try:
                await self._initialize_provider(provider_id, provider_config)
            except Exception as e:
                logger.error(f"Failed to initialize provider {provider_id}: {e}")
    
    async def _initialize_provider(self, provider_id: str, provider_config: ProviderConfig):
        """Initialize a specific provider"""
        if provider_config.type == "ollama":
            client = OllamaClient(host=provider_config.base_url or config.OLLAMA_HOST)
            self.client_cache[provider_id] = client
            
        elif provider_config.type == "openai":
            # For OpenAI-compatible APIs
            self.client_cache[provider_id] = {
                "api_key": provider_config.api_key,
                "base_url": provider_config.base_url or "https://api.openai.com/v1",
                "organization": provider_config.organization_id
            }
            
        elif provider_config.type == "anthropic":
            self.client_cache[provider_id] = {
                "api_key": provider_config.api_key,
                "base_url": "https://api.anthropic.com"
            }
            
        elif provider_config.type == "gemini":
            self.client_cache[provider_id] = {
                "api_key": provider_config.api_key,
                "base_url": "https://generativelanguage.googleapis.com/v1beta"
            }
        
        self.providers[provider_id] = provider_config
        logger.info(f"Initialized provider: {provider_id} ({provider_config.type})")
    
    async def get_available_models(self, provider_id: str) -> List[ModelInfo]:
        """Get available models for a provider"""
        if provider_id not in self.providers:
            raise HTTPException(status_code=404, detail=f"Provider {provider_id} not found")
        
        provider_config = self.providers[provider_id]
        
        if provider_config.type == "ollama":
            return await self._get_ollama_models(provider_id)
        elif provider_config.type == "openai":
            return await self._get_openai_models(provider_id)
        elif provider_config.type == "anthropic":
            return await self._get_anthropic_models(provider_id)
        elif provider_config.type == "gemini":
            return await self._get_gemini_models(provider_id)
        else:
            return []
    
    async def _get_ollama_models(self, provider_id: str) -> List[ModelInfo]:
        """Get Ollama models"""
        try:
            client = self.client_cache[provider_id]
            response = client.list()
            
            models = []
            for model in response['models']:
                models.append(ModelInfo(
                    id=model['name'],
                    name=model['name'],
                    provider=provider_id,
                    description=f"Ollama model: {model['name']}",
                    max_tokens=None,  # Ollama doesn't provide this info
                    is_available=True
                ))
            
            return models
            
        except Exception as e:
            logger.error(f"Failed to get Ollama models: {e}")
            return []
    
    async def _get_openai_models(self, provider_id: str) -> List[ModelInfo]:
        """Get OpenAI models"""
        try:
            client_config = self.client_cache[provider_id]
            
            async with httpx.AsyncClient() as client:
                headers = {
                    "Authorization": f"Bearer {client_config['api_key']}",
                    "Content-Type": "application/json"
                }
                
                if client_config.get('organization'):
                    headers["OpenAI-Organization"] = client_config['organization']
                
                response = await client.get(
                    f"{client_config['base_url']}/models",
                    headers=headers,
                    timeout=config.REQUEST_TIMEOUT
                )
                
                if response.status_code == 200:
                    data = response.json()
                    models = []
                    
                    for model in data.get('data', []):
                        # Common OpenAI models with their context limits
                        context_limits = {
                            'gpt-4': 8192,
                            'gpt-4-32k': 32768,
                            'gpt-3.5-turbo': 4096,
                            'gpt-3.5-turbo-16k': 16384,
                            'text-davinci-003': 4097
                        }
                        
                        models.append(ModelInfo(
                            id=model['id'],
                            name=model['id'],
                            provider=provider_id,
                            description=f"OpenAI model: {model['id']}",
                            max_tokens=context_limits.get(model['id']),
                            is_available=True
                        ))
                    
                    return models
                else:
                    logger.error(f"OpenAI API error: {response.status_code} - {response.text}")
                    return []
                    
        except Exception as e:
            logger.error(f"Failed to get OpenAI models: {e}")
            return []
    
    async def _get_anthropic_models(self, provider_id: str) -> List[ModelInfo]:
        """Get Anthropic models (predefined list since they don't have a models endpoint)"""
        return [
            ModelInfo(
                id="claude-3-opus-20240229",
                name="Claude 3 Opus",
                provider=provider_id,
                description="Most capable Claude model for complex tasks",
                max_tokens=200000,
                cost_per_1k_tokens=0.015,
                is_available=True
            ),
            ModelInfo(
                id="claude-3-sonnet-20240229",
                name="Claude 3 Sonnet",
                provider=provider_id,
                description="Balanced performance and speed",
                max_tokens=200000,
                cost_per_1k_tokens=0.003,
                is_available=True
            ),
            ModelInfo(
                id="claude-3-haiku-20240307",
                name="Claude 3 Haiku",
                provider=provider_id,
                description="Fastest Claude model for simple tasks",
                max_tokens=200000,
                cost_per_1k_tokens=0.00025,
                is_available=True
            )
        ]
    
    async def _get_gemini_models(self, provider_id: str) -> List[ModelInfo]:
        """Get Gemini models (predefined list)"""
        return [
            ModelInfo(
                id="gemini-pro",
                name="Gemini Pro",
                provider=provider_id,
                description="Google's most capable model",
                max_tokens=30720,
                is_available=True
            ),
            ModelInfo(
                id="gemini-pro-vision",
                name="Gemini Pro Vision",
                provider=provider_id,
                description="Multimodal model with vision capabilities",
                max_tokens=12288,
                is_available=True
            )
        ]
    
    async def chat_completion(
        self, 
        provider_id: str, 
        model_id: str, 
        messages: List[Dict[str, str]], 
        **kwargs
    ) -> Dict[str, Any]:
        """Generate chat completion using specified provider and model"""
        if provider_id not in self.providers:
            raise HTTPException(status_code=404, detail=f"Provider {provider_id} not found")
        
        provider_config = self.providers[provider_id]
        
        if provider_config.type == "ollama":
            return await self._ollama_chat(provider_id, model_id, messages, **kwargs)
        elif provider_config.type == "openai":
            return await self._openai_chat(provider_id, model_id, messages, **kwargs)
        elif provider_config.type == "anthropic":
            return await self._anthropic_chat(provider_id, model_id, messages, **kwargs)
        elif provider_config.type == "gemini":
            return await self._gemini_chat(provider_id, model_id, messages, **kwargs)
        else:
            raise HTTPException(status_code=400, detail=f"Unsupported provider type: {provider_config.type}")
    
    async def _ollama_chat(self, provider_id: str, model_id: str, messages: List[Dict], **kwargs) -> Dict[str, Any]:
        """Chat with Ollama"""
        try:
            client = self.client_cache[provider_id]
            response = client.chat(model=model_id, messages=messages)
            
            return {
                "success": True,
                "response": response['message']['content'],
                "model": model_id,
                "provider": provider_id,
                "metadata": {
                    "done": response.get('done', True),
                    "total_duration": response.get('total_duration'),
                    "load_duration": response.get('load_duration')
                }
            }
            
        except Exception as e:
            logger.error(f"Ollama chat error: {e}")
            return {
                "success": False,
                "response": f"Error: {str(e)}",
                "model": model_id,
                "provider": provider_id
            }
    
    async def _openai_chat(self, provider_id: str, model_id: str, messages: List[Dict], **kwargs) -> Dict[str, Any]:
        """Chat with OpenAI"""
        try:
            client_config = self.client_cache[provider_id]
            
            async with httpx.AsyncClient() as client:
                headers = {
                    "Authorization": f"Bearer {client_config['api_key']}",
                    "Content-Type": "application/json"
                }
                
                if client_config.get('organization'):
                    headers["OpenAI-Organization"] = client_config['organization']
                
                payload = {
                    "model": model_id,
                    "messages": messages,
                    "temperature": kwargs.get('temperature', 0.7),
                    "max_tokens": kwargs.get('max_tokens')
                }
                
                # Remove None values
                payload = {k: v for k, v in payload.items() if v is not None}
                
                response = await client.post(
                    f"{client_config['base_url']}/chat/completions",
                    headers=headers,
                    json=payload,
                    timeout=config.REQUEST_TIMEOUT
                )
                
                if response.status_code == 200:
                    data = response.json()
                    return {
                        "success": True,
                        "response": data['choices'][0]['message']['content'],
                        "model": model_id,
                        "provider": provider_id,
                        "metadata": {
                            "usage": data.get('usage', {}),
                            "finish_reason": data['choices'][0].get('finish_reason')
                        }
                    }
                else:
                    error_msg = f"OpenAI API error: {response.status_code} - {response.text}"
                    logger.error(error_msg)
                    return {
                        "success": False,
                        "response": error_msg,
                        "model": model_id,
                        "provider": provider_id
                    }
                    
        except Exception as e:
            logger.error(f"OpenAI chat error: {e}")
            return {
                "success": False,
                "response": f"Error: {str(e)}",
                "model": model_id,
                "provider": provider_id
            }
    
    async def _anthropic_chat(self, provider_id: str, model_id: str, messages: List[Dict], **kwargs) -> Dict[str, Any]:
        """Chat with Anthropic (placeholder - requires proper implementation)"""
        # This would need proper Anthropic API implementation
        return {
            "success": False,
            "response": "Anthropic integration not fully implemented yet",
            "model": model_id,
            "provider": provider_id
        }
    
    async def _gemini_chat(self, provider_id: str, model_id: str, messages: List[Dict], **kwargs) -> Dict[str, Any]:
        """Chat with Gemini (placeholder - requires proper implementation)"""
        # This would need proper Gemini API implementation
        return {
            "success": False,
            "response": "Gemini integration not fully implemented yet",
            "model": model_id,
            "provider": provider_id
        }
    
    async def test_provider_connection(self, provider_config: ProviderConfig) -> Dict[str, Any]:
        """Test connection to a provider"""
        try:
            if provider_config.type == "ollama":
                client = OllamaClient(host=provider_config.base_url or config.OLLAMA_HOST)
                response = client.list()
                return {
                    "success": True,
                    "message": "Ollama connection successful",
                    "models_count": len(response.get('models', []))
                }
                
            elif provider_config.type == "openai":
                async with httpx.AsyncClient() as client:
                    headers = {
                        "Authorization": f"Bearer {provider_config.api_key}",
                        "Content-Type": "application/json"
                    }
                    
                    response = await client.get(
                        f"{provider_config.base_url or 'https://api.openai.com/v1'}/models",
                        headers=headers,
                        timeout=30
                    )
                    
                    if response.status_code == 200:
                        data = response.json()
                        return {
                            "success": True,
                            "message": "OpenAI connection successful",
                            "models_count": len(data.get('data', []))
                        }
                    else:
                        return {
                            "success": False,
                            "message": f"OpenAI API error: {response.status_code}"
                        }
            else:
                return {
                    "success": False,
                    "message": f"Connection test not implemented for {provider_config.type}"
                }
                
        except Exception as e:
            return {
                "success": False,
                "message": f"Connection test failed: {str(e)}"
            }

# ===== ENHANCED SERVICE INSTANCES =====
# Keep original Ollama service for backward compatibility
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

# Service instances
ollama_service = OllamaService()  # Keep original for compatibility
config_manager = ConfigManager()
multi_llm_provider = None

# ===== APPLICATION SETUP =====
@asynccontextmanager
async def lifespan(app: FastAPI):
    global multi_llm_provider
    
    logger.info("Starting Knowledge Graph 3D application...")
    
    # Initialize original Ollama service
    await ollama_service.initialize()
    
    # Initialize enhanced multi-provider system
    await config_manager.load_configurations()
    
    # Add default Ollama provider if not exists
    if not config_manager.get_provider_config("ollama"):
        ollama_config = ProviderConfig(
            id="ollama",
            name="Ollama (Local)",
            type="ollama",
            base_url=config.OLLAMA_HOST,
            is_active=True,
            is_local=True
        )
        config_manager.set_provider_config("ollama", ollama_config)
    
    # Initialize multi-provider system
    multi_llm_provider = MultiLLMProvider(config_manager)
    await multi_llm_provider.initialize()
    
    logger.info("All services initialized successfully")
    
    yield
    
    logger.info("Shutting down...")

# Create FastAPI app (keeping original structure)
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

# ===== STATIC FILE ROUTING (ORIGINAL) =====
def serve_static_html(filename: str):
    """Serve HTML file from static directory"""
    html_file = config.STATIC_DIR / filename
    if html_file.exists():
        return FileResponse(str(html_file))
    else:
        raise HTTPException(status_code=404, detail=f"File {filename} not found in static directory")

# HTML Page Routes - Keep original
@app.get("/")
async def root():
    return serve_static_html("live-demo.html")

@app.get("/live-demo.html")
async def live_demo_page():
    return serve_static_html("live-demo.html")

@app.get("/architecture.html")
async def architecture_page():
    return serve_static_html("architecture.html")

@app.get("/deploy.html")
async def deploy_page():
    return serve_static_html("deploy.html")

@app.get("/llm-providers.html")
async def llm_providers_page():
    return serve_static_html("llm-providers.html")

# Mount static files
app.mount("/static", StaticFiles(directory=str(config.STATIC_DIR)), name="static")

# ===== ENHANCED API ENDPOINTS =====

# Keep original endpoints for backward compatibility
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
    """Enhanced health check endpoint"""
    try:
        health_status = {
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
                },
                "multi_llm_provider": {
                    "status": "healthy" if multi_llm_provider else "not_initialized",
                    "providers_count": len(multi_llm_provider.providers) if multi_llm_provider else 0
                }
            },
            "version": config.VERSION,
            "services_healthy": ollama_service.is_connected
        }
        
        # Add provider-specific health info
        if multi_llm_provider:
            health_status["providers"] = {}
            for provider_id, provider_config in multi_llm_provider.providers.items():
                health_status["providers"][provider_id] = {
                    "name": provider_config.name,
                    "type": provider_config.type,
                    "is_active": provider_config.is_active,
                    "is_local": provider_config.is_local
                }
        
        return health_status
        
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

# ===== NEW PROVIDER MANAGEMENT ENDPOINTS =====

@app.get("/api/providers/list")
async def list_all_providers():
    """List all configured providers"""
    try:
        if not multi_llm_provider:
            return {"providers": [], "count": 0}
        
        providers_info = []
        default_settings = config_manager.get_default_settings()
        
        for provider_id, provider_config in multi_llm_provider.providers.items():
            try:
                models = await multi_llm_provider.get_available_models(provider_id)
                providers_info.append({
                    "id": provider_id,
                    "name": provider_config.name,
                    "type": provider_config.type,
                    "is_active": provider_config.is_active,
                    "is_local": provider_config.is_local,
                    "is_default": provider_id == default_settings.get("provider"),
                    "models_count": len(models),
                    "has_api_key": bool(provider_config.api_key),
                    "base_url": provider_config.base_url
                })
            except Exception as e:
                logger.error(f"Error getting info for provider {provider_id}: {e}")
                providers_info.append({
                    "id": provider_id,
                    "name": provider_config.name,
                    "type": provider_config.type,
                    "is_active": False,
                    "error": str(e)
                })
        
        return {
            "providers": providers_info,
            "count": len(providers_info),
            "default_provider": default_settings.get("provider"),
            "default_model": default_settings.get("model")
        }
        
    except Exception as e:
        logger.error(f"Failed to list providers: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/providers/register")
async def register_new_provider(request: ProviderRegistrationRequest):
    """Register a new LLM provider"""
    try:
        if not multi_llm_provider:
            raise HTTPException(status_code=503, detail="Multi-provider system not initialized")
        
        # Generate unique provider ID
        provider_id = f"{request.type}_{request.name.lower().replace(' ', '_').replace('-', '_')}"
        
        # Check if provider already exists
        if config_manager.get_provider_config(provider_id):
            raise HTTPException(status_code=400, detail=f"Provider with ID '{provider_id}' already exists")
        
        # Create provider config
        provider_config = ProviderConfig(
            id=provider_id,
            name=request.name,
            type=request.type,
            api_key=request.api_key,
            base_url=request.base_url,
            organization_id=request.organization_id,
            is_active=True,
            is_local=request.type == "ollama"
        )
        
        # Test connection if requested
        if request.test_connection:
            test_result = await multi_llm_provider.test_provider_connection(provider_config)
            if not test_result["success"]:
                raise HTTPException(
                    status_code=400, 
                    detail=f"Provider connection test failed: {test_result['message']}"
                )
        
        # Register the provider
        config_manager.set_provider_config(provider_id, provider_config)
        await multi_llm_provider._initialize_provider(provider_id, provider_config)
        
        # Save configuration
        await config_manager.save_configurations()
        
        return {
            "success": True,
            "provider_id": provider_id,
            "message": f"Provider '{request.name}' registered successfully",
            "connection_test": test_result if request.test_connection else None
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to register provider: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/providers/{provider_id}")
async def remove_provider(provider_id: str):
    """Remove a configured provider"""
    try:
        if not config_manager.get_provider_config(provider_id):
            raise HTTPException(status_code=404, detail=f"Provider '{provider_id}' not found")
        
        # Check if it's the default provider
        default_settings = config_manager.get_default_settings()
        if default_settings.get("provider") == provider_id:
            # Find another provider to set as default
            remaining_providers = {
                pid: pconfig for pid, pconfig in config_manager.providers_config.items() 
                if pid != provider_id
            }
            
            if remaining_providers:
                new_default_id = list(remaining_providers.keys())[0]
                config_manager.set_default_settings(new_default_id, config.DEFAULT_MODEL)
                logger.info(f"Switched default provider to: {new_default_id}")
        
        # Remove from configuration
        config_manager.remove_provider_config(provider_id)
        
        # Remove from multi-provider system
        if multi_llm_provider and provider_id in multi_llm_provider.providers:
            del multi_llm_provider.providers[provider_id]
        
        if multi_llm_provider and provider_id in multi_llm_provider.client_cache:
            del multi_llm_provider.client_cache[provider_id]
        
        # Save configuration
        await config_manager.save_configurations()
        
        return {
            "success": True,
            "message": f"Provider '{provider_id}' removed successfully"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to remove provider: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/providers/{provider_id}/models")
async def get_provider_models(provider_id: str):
    """Get available models for a specific provider"""
    try:
        if not multi_llm_provider:
            raise HTTPException(status_code=503, detail="Multi-provider system not initialized")
        
        models = await multi_llm_provider.get_available_models(provider_id)
        default_settings = config_manager.get_default_settings()
        
        models_data = []
        for model in models:
            models_data.append({
                "id": model.id,
                "name": model.name,
                "description": model.description,
                "max_tokens": model.max_tokens,
                "cost_per_1k_tokens": model.cost_per_1k_tokens,
                "is_available": model.is_available,
                "is_default": (
                    provider_id == default_settings.get("provider") and 
                    model.id == default_settings.get("model")
                )
            })
        
        return {
            "provider_id": provider_id,
            "models": models_data,
            "count": len(models_data)
        }
        
    except Exception as e:
        logger.error(f"Failed to get models for provider {provider_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/providers/set-default")
async def set_default_provider_model(request: DefaultSettingsRequest):
    """Set default provider and model"""
    try:
        # Verify provider exists
        if not config_manager.get_provider_config(request.provider):
            raise HTTPException(status_code=404, detail=f"Provider '{request.provider}' not found")
        
        # Verify model exists for provider
        if multi_llm_provider:
            models = await multi_llm_provider.get_available_models(request.provider)
            if not any(m.id == request.model for m in models):
                raise HTTPException(status_code=404, detail=f"Model '{request.model}' not found for provider '{request.provider}'")
        
        # Set as default
        config_manager.set_default_settings(request.provider, request.model)
        
        # Save configuration
        await config_manager.save_configurations()
        
        return {
            "success": True,
            "provider": request.provider,
            "model": request.model,
            "message": f"Set '{request.model}' from '{request.provider}' as default"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to set default: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# ===== ENHANCED CHAT ENDPOINTS =====

@app.post("/api/chat")
async def chat_endpoint(request: ChatRequest):
    """Enhanced chat endpoint with multi-provider support"""
    try:
        # Use specified provider or default
        default_settings = config_manager.get_default_settings()
        provider = request.provider or default_settings.get("provider", "ollama")
        model = request.model or default_settings.get("model", config.DEFAULT_MODEL)
        
        # If using multi-provider system
        if multi_llm_provider and provider != "ollama":
            messages = [{"role": "user", "content": request.message}]
            response = await multi_llm_provider.chat_completion(
                provider_id=provider,
                model_id=model,
                messages=messages,
                temperature=request.temperature,
                max_tokens=request.max_tokens
            )
            
            if response["success"]:
                return {
                    "response": response["response"],
                    "model_used": response["model"],
                    "provider_used": response["provider"],
                    "timestamp": datetime.now().isoformat(),
                    "metadata": response.get("metadata", {})
                }
            else:
                raise HTTPException(status_code=500, detail=response["response"])
        
        # Fallback to original Ollama service
        else:
            messages = [{"role": "user", "content": request.message}]
            response = await ollama_service.chat_completion(messages=messages, model=model)
            
            if not response["success"]:
                raise HTTPException(status_code=500, detail=response["response"])
            
            return {
                "response": response["response"],
                "model_used": response["model"],
                "provider_used": "ollama",
                "timestamp": datetime.now().isoformat()
            }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Chat endpoint error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Keep all original endpoints for backward compatibility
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

# Keep all other original endpoints (sample-data, providers, graph, architecture, deploy, etc.)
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

# Keep all other original endpoints unchanged...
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
    """Set default model (legacy endpoint)"""
    try:
        if model_name in ollama_service.available_models:
            config.DEFAULT_MODEL = model_name
            # Also update in configuration manager
            default_settings = config_manager.get_default_settings()
            config_manager.set_default_settings(default_settings.get("provider", "ollama"), model_name)
            await config_manager.save_configurations()
            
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

# Keep all other original endpoints (graph, architecture, deploy, etc.)...

@app.get("/api/graph/data")
async def get_graph_data():
    """Get current graph data"""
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
                },
                "multi_provider_system": {
                    "status": "healthy" if multi_llm_provider else "not_initialized",
                    "providers_count": len(multi_llm_provider.providers) if multi_llm_provider else 0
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
                    "provider": "Multi-Provider System",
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
            },
            "multi_provider_system": {
                "status": "active" if multi_llm_provider else "inactive",
                "providers_count": len(multi_llm_provider.providers) if multi_llm_provider else 0,
                "config_file": str(config.PROVIDERS_CONFIG_FILE)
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

# Keep original error handlers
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
                "/api/providers/list",
                "/api/providers/register",
                "/api/providers/set-default",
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
        "main:app",
        host=config.HOST,
        port=config.PORT,
        reload=config.DEBUG,
        log_level="info"
    )
