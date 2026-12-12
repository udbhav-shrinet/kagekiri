"""Typed API Client for Character.AI Replica and Reverse Engineered Protocol.

Architecture pattern modeled after kalil0321/reverse-api-engineer output:
- Fully typed Pydantic request/response models
- Async (httpx) and synchronous execution support
- Stream processing for character responses
- Compatible with local replica server or live upstream reverse proxy
"""

import httpx
from typing import List, Dict, Any, Optional, AsyncGenerator
from cai_engine.protocol import (
    CharacterCard,
    ChatMessage,
    ChatRequest,
    ChatResponse,
    NeoTurnRequest,
    Turn,
    Author,
    Candidate,
    TurnKey
)
import uuid

class CharacterAIClient:
    """Typed client for Character.AI Replica API."""

    def __init__(self, base_url: str = "http://localhost:8000", session_token: Optional[str] = None):
        self.base_url = base_url.rstrip("/")
        self.session_token = session_token
        self._headers = {"Content-Type": "application/json"}
        if self.session_token:
            self._headers["Authorization"] = f"Token {self.session_token}"

    def list_characters(self, category: Optional[str] = None) -> List[Dict[str, Any]]:
        """Fetch available characters, optionally filtered by category."""
        params = {"category": category} if category else {}
        with httpx.Client(base_url=self.base_url, timeout=10.0) as client:
            resp = client.get("/api/characters", params=params)
            resp.raise_for_status()
            return resp.json().get("characters", [])

    def get_character(self, character_id: str) -> Dict[str, Any]:
        """Fetch full character card definition."""
        with httpx.Client(base_url=self.base_url, timeout=10.0) as client:
            resp = client.get(f"/api/characters/{character_id}")
            resp.raise_for_status()
            return resp.json()

    def chat(
        self,
        character_id: str,
        message: str,
        history: Optional[List[Dict[str, str]]] = None
    ) -> ChatResponse:
        """Send message to character and receive complete response."""
        payload = {
            "character_id": character_id,
            "message": message,
            "history": history or []
        }
        with httpx.Client(base_url=self.base_url, timeout=30.0) as client:
            resp = client.post("/api/chat", json=payload, headers=self._headers)
            resp.raise_for_status()
            return ChatResponse(**resp.json())

    async def chat_async(
        self,
        character_id: str,
        message: str,
        history: Optional[List[Dict[str, str]]] = None
    ) -> ChatResponse:
        """Asynchronously send message to character."""
        payload = {
            "character_id": character_id,
            "message": message,
            "history": history or []
        }
        async with httpx.AsyncClient(base_url=self.base_url, timeout=30.0) as client:
            resp = await client.post("/api/chat", json=payload, headers=self._headers)
            resp.raise_for_status()
            return ChatResponse(**resp.json())

    async def chat_stream(
        self,
        character_id: str,
        message: str,
        history: Optional[List[Dict[str, str]]] = None
    ) -> AsyncGenerator[str, None]:
        """Stream response tokens using Server-Sent Events."""
        payload = {
            "character_id": character_id,
            "message": message,
            "history": history or [],
            "stream": True
        }
        async with httpx.AsyncClient(base_url=self.base_url, timeout=40.0) as client:
            async with client.stream("POST", "/api/chat/stream", json=payload, headers=self._headers) as response:
                async for line in response.aiter_lines():
                    if line.startswith("data: "):
                        token = line[6:]
                        if token == "[DONE]":
                            break
                        yield token

    def send_neo_turn(self, character_id: str, chat_id: str, text: str) -> Dict[str, Any]:
        """Send turn matching Character.AI Neo v2 internal protocol schema."""
        turn_payload = NeoTurnRequest(
            character_id=character_id,
            turn=Turn(
                turn_key=TurnKey(chat_id=chat_id, turn_id=str(uuid.uuid4())),
                author=Author(author_id="user_local", name="User", is_human=True),
                candidates=[Candidate(raw_content=text)]
            )
        )
        with httpx.Client(base_url=self.base_url, timeout=30.0) as client:
            resp = client.post("/api/cai/reverse-turn", json=turn_payload.model_dump(), headers=self._headers)
            resp.raise_for_status()
            return resp.json()
