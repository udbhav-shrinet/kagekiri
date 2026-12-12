"""True Character.AI Live API Client & WebSocket Proxy.

Reverse-engineered from Character.ai Neo v2 production traffic.
Connects directly to Character.ai's backend servers using an authenticated
session token (cai_token) extracted from browser cookies or HAR captures.

References:
- kalil0321/reverse-api-engineer (HAR traffic extraction & auth cookies)
- morluto/rea (Protocol deconstruction and WebSocket/REST interface modeling)
"""

import os
import json
import httpx
from typing import Dict, Any, Optional, Generator

class CAILiveClient:
    """Direct client for Character.ai's production Neo v2 API."""

    BASE_URL = "https://neo.character.ai"

    def __init__(self, session_token: Optional[str] = None):
        self.session_token = session_token or os.environ.get("CAI_SESSION_TOKEN", "")
        self.headers = {
            "Content-Type": "application/json",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Origin": "https://character.ai",
            "Referer": "https://character.ai/"
        }
        if self.session_token:
            # Character.ai accepts Token auth or session cookies
            self.headers["Authorization"] = f"Token {self.session_token}"

    def get_user_info(self) -> Dict[str, Any]:
        """Fetch authenticated user profile from Character.ai."""
        with httpx.Client(base_url=self.BASE_URL, headers=self.headers, timeout=15.0) as client:
            resp = client.get("/chat/user/")
            resp.raise_for_status()
            return resp.json()

    def get_character_card(self, character_id: str) -> Dict[str, Any]:
        """Fetch official character card directly from Character.ai backend."""
        with httpx.Client(base_url=self.BASE_URL, headers=self.headers, timeout=15.0) as client:
            resp = client.get(f"/chat/character/info/{character_id}")
            resp.raise_for_status()
            return resp.json()

    def send_turn(
        self,
        character_id: str,
        chat_id: str,
        turn_id: str,
        candidate_id: str,
        text: str
    ) -> Dict[str, Any]:
        """Send a message turn to Character.ai's Neo v2 endpoint (POST /turns/new).

        Exact payload structure reverse-engineered from production traffic.
        """
        payload = {
            "character_id": character_id,
            "turn": {
                "turn_key": {
                    "chat_id": chat_id,
                    "turn_id": turn_id
                },
                "author": {
                    "author_id": "user_local",
                    "name": "User",
                    "is_human": True
                },
                "candidates": [
                    {
                        "candidate_id": candidate_id,
                        "raw_content": text
                    }
                ]
            },
            "previous_annotations": {}
        }

        with httpx.Client(base_url=self.BASE_URL, headers=self.headers, timeout=30.0) as client:
            resp = client.post("/turns/new", json=payload)
            resp.raise_for_status()
            return resp.json()
