# backend/app/services/ai_service_factory.py
from typing import Dict
import logging
from .base_ai_service import BaseAIService
from .gemini_generate import GeminiGenerateService

logger = logging.getLogger(__name__)


class AIServiceFactory:
    """The backend's one text service, shared by every caller."""

    _services: Dict[str, BaseAIService] = {}

    @classmethod
    def get_service(cls) -> BaseAIService:
        if "text" not in cls._services:
            logger.info("Creating new GeminiGenerateService instance")
            cls._services["text"] = GeminiGenerateService()
        return cls._services["text"]

    @classmethod
    def clear_cache(cls) -> None:
        """Drop cached service instances (tests / config reload)."""
        cls._services.clear()
