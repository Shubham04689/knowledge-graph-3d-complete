#!/usr/bin/env python3
"""
Setup script for Knowledge Graph 3D configuration files
Creates the necessary config directory and files
"""

import json
import os
from pathlib import Path
from datetime import datetime

def create_config_files():
    """Create configuration files with default values"""
    
    # Create config directory
    config_dir = Path("config")
    config_dir.mkdir(exist_ok=True)
    
    # Providers configuration
    providers_config = {
        "ollama": {
            "id": "ollama",
            "name": "Ollama (Local)",
            "type": "ollama",
            "api_key": None,
            "base_url": "http://localhost:11434",
            "organization_id": None,
            "is_active": True,
            "is_local": True,
            "config": {
                "description": "Local Ollama instance for running LLMs",
                "default_temperature": 0.7,
                "supports_streaming": True,
                "max_context_tokens": 4096
            }
        },
        "openai_example": {
            "id": "openai_example",
            "name": "OpenAI GPT",
            "type": "openai",
            "api_key": "your-openai-api-key-here",
            "base_url": "https://api.openai.com/v1",
            "organization_id": None,
            "is_active": False,
            "is_local": False,
            "config": {
                "description": "OpenAI GPT models via API",
                "default_temperature": 0.7,
                "supports_streaming": True,
                "max_context_tokens": 16384,
                "cost_per_1k_tokens": 0.002
            }
        },
        "anthropic_example": {
            "id": "anthropic_example",
            "name": "Claude (Anthropic)",
            "type": "anthropic",
            "api_key": "your-anthropic-api-key-here",
            "base_url": "https://api.anthropic.com",
            "organization_id": None,
            "is_active": False,
            "is_local": False,
            "config": {
                "description": "Anthropic Claude models",
                "default_temperature": 0.7,
                "supports_streaming": True,
                "max_context_tokens": 200000,
                "cost_per_1k_tokens": 0.003
            }
        },
        "gemini_example": {
            "id": "gemini_example",
            "name": "Google Gemini",
            "type": "gemini",
            "api_key": "your-google-api-key-here",
            "base_url": "https://generativelanguage.googleapis.com/v1beta",
            "organization_id": None,
            "is_active": False,
            "is_local": False,
            "config": {
                "description": "Google Gemini AI models",
                "default_temperature": 0.7,
                "supports_streaming": False,
                "max_context_tokens": 30720,
                "cost_per_1k_tokens": 0.001
            }
        },
        "huggingface_example": {
            "id": "huggingface_example",
            "name": "HuggingFace Inference",
            "type": "huggingface",
            "api_key": "your-huggingface-token-here",
            "base_url": "https://api-inference.huggingface.co",
            "organization_id": None,
            "is_active": False,
            "is_local": False,
            "config": {
                "description": "HuggingFace Inference API",
                "default_temperature": 0.7,
                "supports_streaming": False,
                "max_context_tokens": 2048,
                "cost_per_1k_tokens": 0.0001
            }
        }
    }
    
    # Default settings configuration
    defaults_config = {
        "provider": "ollama",
        "model": "llama3.2:3b",
        "settings": {
            "default_temperature": 0.7,
            "default_max_tokens": None,
            "default_stream": False,
            "auto_retry": True,
            "retry_attempts": 3,
            "request_timeout": 120
        },
        "ui_preferences": {
            "theme": "light",
            "show_provider_icons": True,
            "show_model_descriptions": True,
            "auto_switch_on_failure": True,
            "show_cost_estimates": False
        },
        "fallback_providers": [
            "ollama"
        ],
        "last_updated": datetime.now().isoformat(),
        "version": "1.0.0"
    }
    
    # Write providers.json
    providers_file = config_dir / "providers.json"
    with open(providers_file, 'w', encoding='utf-8') as f:
        json.dump(providers_config, f, indent=2, ensure_ascii=False)
    
    print(f"✅ Created {providers_file}")
    
    # Write defaults.json
    defaults_file = config_dir / "defaults.json"
    with open(defaults_file, 'w', encoding='utf-8') as f:
        json.dump(defaults_config, f, indent=2, ensure_ascii=False)
    
    print(f"✅ Created {defaults_file}")
    
    print("\n🎉 Configuration files created successfully!")
    print("\n📝 Next steps:")
    print("1. Update API keys in config/providers.json for external providers")
    print("2. Set is_active: true for providers you want to use")
    print("3. Modify defaults in config/defaults.json as needed")
    print("4. Run your main application: python main.py")

if __name__ == "__main__":
    create_config_files()
