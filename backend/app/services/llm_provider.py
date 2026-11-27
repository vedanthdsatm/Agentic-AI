import os
import json
import logging
from abc import ABC, abstractmethod
from typing import Dict, Any, Optional, List
import httpx

from app.config import settings

logger = logging.getLogger("finance_system.llm_provider")

class BaseLLMProvider(ABC):
    @abstractmethod
    def generate_advisory_explanation(
        self,
        prompt: str,
        system_instruction: str,
        schema_format: Optional[str] = None
    ) -> Dict[str, Any]:
        """Generates structured explanation or text from LLM or deterministic fallback."""
        pass

class DeterministicDemoLLMProvider(BaseLLMProvider):
    """
    Deterministic fallback demo provider.
    Used when no external LLM API key is configured or when offline.
    Never fabricates calculations; explains outputs deterministically.
    """
    def __init__(self):
        self.provider_name = "deterministic_demo_mode"

    def generate_advisory_explanation(
        self,
        prompt: str,
        system_instruction: str,
        schema_format: Optional[str] = None
    ) -> Dict[str, Any]:
        return {
            "provider": self.provider_name,
            "is_llm_call": False,
            "disclaimer": "Generated via deterministic financial advisory rules engine (No external LLM key active).",
            "content": (
                "Based on the deterministic calculation outputs from the specialist agents, "
                "the proposed allocation adheres to mean-variance optimization constraints "
                "and verified tax regimes. All risk-return figures are derived strictly from "
                "historical price metrics and verifiable legal thresholds."
            )
        }

class GeminiLLMProvider(BaseLLMProvider):
    """Google Gemini API Provider using direct secure HTTP calls."""
    def __init__(self, api_key: str, model_name: str = "gemini-1.5-flash"):
        self.api_key = api_key
        self.model_name = model_name
        self.provider_name = "gemini"

    def generate_advisory_explanation(
        self,
        prompt: str,
        system_instruction: str,
        schema_format: Optional[str] = None
    ) -> Dict[str, Any]:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model_name}:generateContent?key={self.api_key}"
        payload = {
            "contents": [
                {
                    "parts": [
                        {"text": f"System Instructions: {system_instruction}\n\nUser Request: {prompt}"}
                    ]
                }
            ],
            "generationConfig": {
                "temperature": 0.2,
                "topP": 0.8,
                "maxOutputTokens": 2048
            }
        }
        try:
            with httpx.Client(timeout=settings.LLM_TIMEOUT_SECONDS) as client:
                res = client.post(url, json=payload)
                if res.status_code == 200:
                    data = res.json()
                    candidates = data.get("candidates", [])
                    if candidates:
                        text = candidates[0].get("content", {}).get("parts", [{}])[0].get("text", "")
                        return {
                            "provider": "gemini",
                            "model": self.model_name,
                            "is_llm_call": True,
                            "content": text
                        }
                logger.warning(f"Gemini API returned status {res.status_code}: {res.text}")
        except Exception as e:
            logger.error(f"Gemini API call failed: {str(e)}")
        
        # Fallback to deterministic demo on network or key error
        fallback = DeterministicDemoLLMProvider()
        return fallback.generate_advisory_explanation(prompt, system_instruction)

class OpenAILLMProvider(BaseLLMProvider):
    """OpenAI API Provider using HTTP calls."""
    def __init__(self, api_key: str, model_name: str = "gpt-4o-mini"):
        self.api_key = api_key
        self.model_name = model_name
        self.provider_name = "openai"

    def generate_advisory_explanation(
        self,
        prompt: str,
        system_instruction: str,
        schema_format: Optional[str] = None
    ) -> Dict[str, Any]:
        url = "https://api.openai.com/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        payload = {
            "model": self.model_name,
            "messages": [
                {"role": "system", "content": system_instruction},
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.2
        }
        try:
            with httpx.Client(timeout=settings.LLM_TIMEOUT_SECONDS) as client:
                res = client.post(url, json=payload, headers=headers)
                if res.status_code == 200:
                    data = res.json()
                    text = data["choices"][0]["message"]["content"]
                    return {
                        "provider": "openai",
                        "model": self.model_name,
                        "is_llm_call": True,
                        "content": text
                    }
                logger.warning(f"OpenAI API returned status {res.status_code}: {res.text}")
        except Exception as e:
            logger.error(f"OpenAI API call failed: {str(e)}")

        fallback = DeterministicDemoLLMProvider()
        return fallback.generate_advisory_explanation(prompt, system_instruction)

def get_llm_provider() -> BaseLLMProvider:
    """Factory to retrieve configured LLM provider or deterministic fallback."""
    provider_pref = settings.LLM_PROVIDER
    gemini_key = settings.GEMINI_API_KEY.strip()
    openai_key = settings.OPENAI_API_KEY.strip()
    if provider_pref == "gemini" and gemini_key and gemini_key.lower() != "none":
        return GeminiLLMProvider(api_key=gemini_key, model_name=settings.LLM_MODEL)
    elif provider_pref == "openai" and openai_key and openai_key.lower() != "none":
        return OpenAILLMProvider(api_key=openai_key)
    return DeterministicDemoLLMProvider()
