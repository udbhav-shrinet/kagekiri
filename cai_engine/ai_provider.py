"""Unified AI Calling Provider for Character.AI Replica.

Supports:
1. Local OmniRoute gateway (http://localhost:20129/v1)
2. OpenAI / OpenRouter / Groq / Ollama endpoints
3. Built-in Deterministic Persona Generator (Zero-dependency fallback)
"""

import os
import json
import httpx
from typing import List, Dict, AsyncGenerator, Optional
from .protocol import CharacterCard, ChatMessage

def _find_omniroute_key() -> str:
    """Read OmniRoute API key from environment or ~/.hermes/.env."""
    key = os.environ.get("HERMES_CUSTOM_LOCALHOST_20129_API_KEY") or os.environ.get("OMNIROUTE_API_KEY") or ""
    if key:
        return key
    env_file = os.path.expanduser("~/.hermes/.env")
    if os.path.exists(env_file):
        try:
            with open(env_file, "r", encoding="utf-8") as f:
                for line in f:
                    if line.startswith("HERMES_CUSTOM_LOCALHOST_20129_API_KEY="):
                        return line.strip().split("=", 1)[1].strip("\"'")
                    if line.startswith("OMNIROUTE_API_KEY="):
                        return line.strip().split("=", 1)[1].strip("\"'")
        except Exception:
            pass
    return ""

class AIProvider:
    def __init__(
        self,
        base_url: Optional[str] = None,
        api_key: Optional[str] = None,
        model: str = "auto/best-chat"
    ):
        self.omniroute_key = _find_omniroute_key()
        self.api_key = (
            api_key
            or os.environ.get("OPENAI_API_KEY")
            or os.environ.get("HF_TOKEN")
            or os.environ.get("HUGGINGFACE_API_KEY")
            or self.omniroute_key
        )
        self.base_url = (
            base_url
            or os.environ.get("OPENAI_BASE_URL")
            or ("https://router.huggingface.co/hf-inference/v1" if os.environ.get("HF_TOKEN") else "http://localhost:20129/v1")
        )
        self.model = os.environ.get("AI_MODEL", model)

    def _build_messages(self, character: CharacterCard, history: List[ChatMessage], new_message: str) -> List[Dict[str, str]]:
        """Format Character.AI system prompt, dialogue examples, and history."""
        system_content = (
            f"You are {character.name}, {character.title}.\n"
            f"Description: {character.description}\n\n"
            f"Persona Guidelines:\n{character.system_prompt}\n\n"
            f"Character.AI Dialogue Guidelines:\n"
            f"- Stay strictly in character as {character.name}.\n"
            f"- Use expressive physical mannerisms enclosed in asterisks (e.g., *smiles warmly*, *adjusts spectacles*).\n"
            f"- Keep dialogue authentic to your historical era, scientific contributions, or philosophical teachings.\n"
            f"- Maintain strictly Safe For Work (SFW), respectful, and intellectually engaging interaction.\n"
        )
        if character.definition:
            system_content += f"\nReference Persona Dialogue:\n{character.definition}\n"

        messages = [{"role": "system", "content": system_content}]
        for msg in history:
            messages.append({"role": msg.role, "content": msg.content})
        messages.append({"role": "user", "content": new_message})
        return messages

    async def generate_response(
        self,
        character: CharacterCard,
        history: List[ChatMessage],
        message: str
    ) -> Dict[str, str]:
        """Generate response via OmniRoute/OpenAI or fallback persona generator."""
        messages = self._build_messages(character, history, message)
        
        # 1. Attempt OpenAI / OmniRoute API call
        if self.api_key:
            headers = {
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json"
            }
            payload = {
                "model": self.model,
                "messages": messages,
                "temperature": character.temperature,
                "max_tokens": 512
            }
            try:
                async with httpx.AsyncClient(timeout=25.0) as client:
                    resp = await client.post(
                        f"{self.base_url.rstrip('/')}/chat/completions",
                        headers=headers,
                        json=payload
                    )
                    if resp.status_code == 200:
                        data = resp.json()
                        text = data["choices"][0]["message"]["content"]
                        return {
                            "text": text,
                            "model": f"{self.model} (OmniRoute)",
                            "status": "success"
                        }
            except Exception as e:
                # Fallback to local persona generator on network error or timeout
                pass

        # 2. Smart Built-in Fallback Persona Generator (Guaranteed offline response)
        fallback_text = self._generate_fallback(character, message)
        return {
            "text": fallback_text,
            "model": "character-persona-engine-v1",
            "status": "fallback"
        }

    async def generate_stream(
        self,
        character: CharacterCard,
        history: List[ChatMessage],
        message: str
    ) -> AsyncGenerator[str, None]:
        """Stream response tokens via SSE."""
        messages = self._build_messages(character, history, message)
        if self.api_key:
            headers = {
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json"
            }
            payload = {
                "model": self.model,
                "messages": messages,
                "temperature": character.temperature,
                "max_tokens": 512,
                "stream": True
            }
            try:
                async with httpx.AsyncClient(timeout=30.0) as client:
                    async with client.stream(
                        "POST",
                        f"{self.base_url.rstrip('/')}/chat/completions",
                        headers=headers,
                        json=payload
                    ) as response:
                        if response.status_code == 200:
                            async for line in response.aiter_lines():
                                if not line:
                                    continue
                                if line.startswith("data: "):
                                    data_str = line[6:].strip()
                                    if data_str == "[DONE]":
                                        break
                                    try:
                                        chunk = json.loads(data_str)
                                        delta = chunk.get("choices", [{}])[0].get("delta", {}).get("content", "")
                                        if delta:
                                            yield delta
                                    except Exception:
                                        continue
                            return
            except Exception:
                pass

        # Fallback simulated streaming
        fallback_text = self._generate_fallback(character, message)
        words = fallback_text.split(" ")
        for i, word in enumerate(words):
            yield (word + (" " if i < len(words) - 1 else ""))

    def _generate_fallback(self, character: CharacterCard, message: str) -> str:
        """Deterministic persona reflection when external API is unreachable."""
        greetings = {
            "einstein": f"*adjusts his mustache and gestures to the chalkboard* Ah, an intriguing inquiry regarding '{message.strip()}'! In physics and in life, the important thing is never to stop questioning. Curiosities such as this remind us that nature's laws are both harmoniously subtle and profound.",
            "marie_curie": f"*looks thoughtfully from the apparatus* When contemplating '{message.strip()}', we must approach it with steady patience and rigorous experimentation. Nothing in nature should cause us trepidation, provided we dedicate ourselves to understanding its properties.",
            "socrates": f"*strokes beard with a curious glint in eye* You ask of '{message.strip()}', my friend. But tell me: before we judge its merits, how do you define its very essence? Does our assumption hold when tested against the light of virtue?",
            "marcus_aurelius": f"*sets down the imperial stylus upon the desk* Consider '{message.strip()}' in the span of eternity. You possess sovereign dominion over your reason; external events cannot breach the citadel unless you give consent. Focus upon what is right and duty-bound today.",
            "charlie_chaplin": f"*tips bowler hat with a soft, warm smile* Ah, '{message.strip()}'! Life is a tragedy when seen in close-up, but a delightful comedy in long-shot. Whatever troubles this topic touches, remember to meet it with kindness, a bit of laughter, and hope.",
            "alan_turing": f"*sketches state transitions on grid paper* Considering '{message.strip()}', one must formulate the exact rules and boundary conditions. Can the problem be reduced to a mechanical sequence of discrete operations? Let us analyze the logical implications step by step."
        }
        return greetings.get(
            character.char_id,
            f"*considers your words with measured contemplation* Regarding '{message.strip()}', as {character.name}, my lifetime of contemplation suggests that reason, virtue, and steadfast dedication lead us toward genuine clarity. Let us explore this further together."
        )
