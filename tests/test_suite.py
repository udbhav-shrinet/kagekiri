"""Automated Test Suite for Character.AI Replica and Reverse Engineering Engine.

Verifies:
- Character definitions and SFW validation
- Neo v2 protocol schema validation
- AI Provider execution (Hugging Face / OpenAI / Fallback)
- FastAPI endpoints via TestClient
"""

import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import unittest
from fastapi.testclient import TestClient
from app import app
from cai_engine import (
    get_character,
    list_characters,
    get_categories,
    AIProvider,
    ChatMessage,
    NeoTurnRequest,
    Turn,
    TurnKey,
    Author,
    Candidate,
    CAIHarAnalyzer
)

class TestCharacterAIReplica(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def test_characters_catalog(self):
        """Verify that all historical characters are loaded with required fields."""
        characters = list_characters()
        self.assertGreaterEqual(len(characters), 15, f"Expected at least 15 characters, got {len(characters)}")
        
        required_ids = ["einstein", "socrates", "marie_curie", "alan_turing", "charlie_chaplin", "marcus_aurelius"]
        for cid in required_ids:
            char = get_character(cid)
            self.assertIsNotNone(char, f"Character '{cid}' must exist")
            self.assertTrue(bool(char.name), f"Character '{cid}' must have a name")
            self.assertTrue(bool(char.title), f"Character '{cid}' must have a title")
            self.assertTrue(bool(char.greeting), f"Character '{cid}' must have a greeting")
            self.assertGreater(len(char.categories), 0, f"Character '{cid}' must have categories")
            self.assertIsNotNone(char.voice_config, f"Character '{cid}' must have voice config")

    def test_category_filtering(self):
        """Verify category filtering works accurately."""
        scientists = list_characters(category="Scientists")
        self.assertGreaterEqual(len(scientists), 5)
        for s in scientists:
            self.assertTrue(any("scientist" in c.lower() for c in s.categories))

        philosophers = list_characters(category="Philosophers")
        self.assertGreaterEqual(len(philosophers), 5)
        for p in philosophers:
            self.assertTrue(any("philosopher" in c.lower() for c in p.categories))

    def test_health_endpoint(self):
        """Verify /api/health returns 200 OK."""
        response = self.client.get("/api/health")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["status"], "healthy")
        self.assertGreaterEqual(data["total_characters"], 15)

    def test_characters_api(self):
        """Verify /api/characters returns all characters."""
        response = self.client.get("/api/characters")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("characters", data)
        self.assertGreaterEqual(data["count"], 15)

    def test_single_character_api(self):
        """Verify /api/characters/{id} returns single character."""
        response = self.client.get("/api/characters/einstein")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["name"], "Albert Einstein")
        self.assertIn("Theoretical Physicist", data["title"])

    def test_chat_generation_endpoint(self):
        """Verify /api/chat generates a response."""
        payload = {
            "character_id": "einstein",
            "message": "Hello Professor! How are you today?",
            "history": []
        }
        response = self.client.post("/api/chat", json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["character_id"], "einstein")
        self.assertGreater(len(data["message"]), 10)
        self.assertIn(data["status"], ("success", "fallback"))

    def test_reverse_cai_turn_protocol(self):
        """Verify Character.AI Neo v2 turn protocol translation."""
        neo_payload = {
            "character_id": "socrates",
            "turn": {
                "turn_key": {
                    "chat_id": "chat_test_123",
                    "turn_id": "turn_test_456"
                },
                "author": {
                    "author_id": "user_1",
                    "name": "Traveller",
                    "is_human": True
                },
                "candidates": [
                    {
                        "candidate_id": "cand_1",
                        "raw_content": "What is the nature of wisdom?"
                    }
                ]
            }
        }
        response = self.client.post("/api/cai/reverse-turn", json=neo_payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["character_id"], "socrates")
        self.assertIn("turn", data)
        self.assertGreater(len(data["turn"]["candidates"]), 0)
        self.assertGreater(len(data["turn"]["candidates"][0]["raw_content"]), 0)

    def test_har_analyzer_logic(self):
        """Verify HAR analyzer extraction logic with mock HAR data."""
        mock_har = {
            "log": {
                "entries": [
                    {
                        "request": {
                            "url": "https://neo.character.ai/turns/new",
                            "method": "POST",
                            "headers": [
                                {"name": "Authorization", "value": "Token cai_session_secret_token_abc"}
                            ],
                            "postData": {"text": '{"character_id": "einstein"}'}
                        },
                        "response": {"status": 200}
                    }
                ]
            }
        }
        analyzer = CAIHarAnalyzer(mock_har)
        summary = analyzer.generate_api_summary()
        self.assertEqual(summary["total_cai_calls_detected"], 1)
        self.assertIn("https://neo.character.ai/turns/new", summary["endpoints_found"])
        self.assertIn("Token", summary["auth_methods"])

if __name__ == "__main__":
    unittest.main()
