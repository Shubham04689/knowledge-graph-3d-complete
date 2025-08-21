"""
Configuration settings for the Knowledge Graph application with Ollama integration.
"""
import os
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
from pydantic_settings import BaseSettings

class OllamaConfig(BaseModel):
    """Ollama-specific configuration"""
    base_url: str = "http://localhost:11434"
    chat_model: str = "llama2"
    embedding_model: str = "nomic-embed-text"
    timeout: int = 120
    max_retries: int = 3

class DatabaseConfig(BaseModel):
    """Database configuration"""
    neo4j_uri: str = "bolt://localhost:7687"
    neo4j_user: str = "neo4j"
    neo4j_password: str = "password"
    chroma_persist_directory: str = "./data/chroma_db"
    use_neo4j: bool = False  # Default to local storage for development

class DocumentConfig(BaseModel):
    """Document processing configuration"""
    max_file_size: int = 50 * 1024 * 1024  # 50MB
    supported_formats: List[str] = [".pdf", ".docx", ".txt", ".md"]
    chunk_size: int = 1000
    chunk_overlap: int = 200

class EmbeddingConfig(BaseModel):
    """Embedding configuration"""
    models: str = "all-MiniLM-L6-v2"
    dimension: int = 384
    cache_embeddings: bool = True
    similarity_threshold: float = 0.7

class Settings(BaseSettings):
    """Main application settings"""

    # Application settings
    app_name: str = "Knowledge Graph 3D"
    debug: bool = True
    host: str = "0.0.0.0"
    port: int = 8000
    environment: str = "development"

    # API Keys (optional fallbacks)
    openai_api_key: Optional[str] = Field(None, env="OPENAI_API_KEY")

    # Component configurations
    ollama: OllamaConfig = Field(default_factory=OllamaConfig)
    database: DatabaseConfig = Field(default_factory=DatabaseConfig)
    document: DocumentConfig = Field(default_factory=DocumentConfig)
    embedding: EmbeddingConfig = Field(default_factory=EmbeddingConfig)

    # CORS settings
    cors_origins: List[str] = ["*"]
    cors_methods: List[str] = ["*"]
    cors_headers: List[str] = ["*"]

    # Logging
    log_level: str = "INFO"

    class Config:
        env_file = ".env"
        env_nested_delimiter = "__"
        case_sensitive = False

# Global settings instance
settings = Settings()

def get_settings() -> Settings:
    """Get application settings"""
    return settings

# Available models for Ollama
AVAILABLE_CHAT_MODELS = [
    "llama2", "llama2:7b", "llama2:13b", "llama2:70b",
    "codellama", "codellama:7b", "codellama:13b", "codellama:34b",
    "mistral", "mistral:7b",
    "neural-chat", "neural-chat:7b",
    "orca-mini", "orca-mini:3b", "orca-mini:7b", "orca-mini:13b"
]

AVAILABLE_EMBEDDING_MODELS = [
    "nomic-embed-text",
    "all-minilm",
    "mxbai-embed-large"
]
