"""Character.AI reverse-engineered protocol schemas and models.

Reverse engineered from Character.ai Neo v2 REST and WebSocket endpoints.
References:
- kalil0321/reverse-api-engineer (HAR/traffic extraction patterns)
- morluto/rea (Protocol deconstruction and interface reconstruction)
"""

from typing import List, Dict, Optional, Any
from pydantic import BaseModel, Field
import uuid
import time

class VoiceConfig(BaseModel):
    voice_id: str = "en-US-Standard"
    pitch: float = 1.0
    rate: float = 1.0
    lang: str = "en-US"

class CharacterCard(BaseModel):
    char_id: str
    name: str
    title: str
    greeting: str
    description: str
    definition: str = ""  # Character.AI dialogue example spec: {{char}}: ... {{user}}: ...
    categories: List[str] = Field(default_factory=list)
    avatar_url: str = ""
    system_prompt: str = ""
    voice_config: VoiceConfig = Field(default_factory=VoiceConfig)
    temperature: float = 0.75
    suggested_prompts: List[str] = Field(default_factory=list)

class Author(BaseModel):
    author_id: str
    name: str
    is_human: bool = False

class Candidate(BaseModel):
    candidate_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    raw_content: str
    create_time: float = Field(default_factory=time.time)

class TurnKey(BaseModel):
    chat_id: str
    turn_id: str = Field(default_factory=lambda: str(uuid.uuid4()))

class Turn(BaseModel):
    turn_key: TurnKey
    author: Author
    candidates: List[Candidate] = Field(default_factory=list)

class NeoTurnRequest(BaseModel):
    """Character.AI Neo v2 turn request payload."""
    character_id: str
    turn: Turn
    previous_annotations: Dict[str, Any] = Field(default_factory=dict)

class ChatMessage(BaseModel):
    role: str  # "user" | "assistant" | "system"
    content: str

class ChatRequest(BaseModel):
    character_id: str
    message: str
    history: List[ChatMessage] = Field(default_factory=list)
    stream: bool = False
    temperature: Optional[float] = None

class ChatResponse(BaseModel):
    character_id: str
    character_name: str
    message: str
    turn_id: str
    model: str
    status: str = "success"
