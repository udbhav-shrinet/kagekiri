"""FastAPI Server for Character.AI Replica and Reverse Engineering Engine.

Provides REST and SSE endpoints for:
- Character catalog and metadata
- Real-time AI chat completion and streaming
- Reverse-engineered Character.AI Neo v2 turn protocol translation
- HAR file analysis tool for network captures
- Serving the frontend web replica
"""

import os
import uuid
from typing import Optional, List
from fastapi import FastAPI, HTTPException, Query, UploadFile, File
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse, StreamingResponse, JSONResponse, FileResponse
from fastapi.middleware.cors import CORSMiddleware
import json

from cai_engine import (
    get_character,
    list_characters,
    get_categories,
    AIProvider,
    ChatRequest,
    ChatResponse,
    NeoTurnRequest,
    ChatMessage,
    Turn,
    Author,
    Candidate,
    TurnKey,
    CAIHarAnalyzer
)

app = FastAPI(
    title="Character.AI Replica & Reverse API Engine",
    description="Replica of Character.AI with reverse-engineered Neo v2 protocols and historical SFW characters.",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

ai_provider = AIProvider()

@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "character-ai-replica",
        "omniroute_configured": bool(ai_provider.omniroute_key or ai_provider.api_key),
        "total_characters": len(list_characters())
    }

@app.get("/api/characters")
async def get_all_characters(category: Optional[str] = Query(None)):
    characters = list_characters(category)
    return {
        "count": len(characters),
        "characters": [c.model_dump() for c in characters]
    }

@app.get("/api/categories")
async def get_all_categories():
    return {"categories": get_categories()}

@app.get("/api/characters/{char_id}")
async def get_single_character(char_id: str):
    char = get_character(char_id)
    if not char:
        raise HTTPException(status_code=404, detail=f"Character '{char_id}' not found.")
    return char.model_dump()

@app.post("/api/chat", response_model=ChatResponse)
async def chat_endpoint(request: ChatRequest):
    char = get_character(request.character_id)
    if not char:
        raise HTTPException(status_code=404, detail=f"Character '{request.character_id}' not found.")

    res = await ai_provider.generate_response(char, request.history, request.message)
    return ChatResponse(
        character_id=char.char_id,
        character_name=char.name,
        message=res["text"],
        turn_id=str(uuid.uuid4()),
        model=res["model"],
        status=res["status"]
    )

@app.post("/api/chat/stream")
async def chat_stream_endpoint(request: ChatRequest):
    char = get_character(request.character_id)
    if not char:
        raise HTTPException(status_code=404, detail=f"Character '{request.character_id}' not found.")

    async def event_generator():
        try:
            async for chunk in ai_provider.generate_stream(char, request.history, request.message):
                yield f"data: {chunk}\n\n"
            yield "data: [DONE]\n\n"
        except Exception as e:
            yield f"data: [ERROR: {str(e)}]\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")

@app.post("/api/cai/reverse-turn")
async def reverse_cai_turn(neo_req: NeoTurnRequest):
    """Reverse-engineered Character.AI Neo v2 turn protocol endpoint.
    Accepts raw Character.ai turn objects and maps them into AI generation."""
    char = get_character(neo_req.character_id)
    if not char:
        raise HTTPException(status_code=404, detail="Character not found")

    user_text = ""
    if neo_req.turn.candidates:
        user_text = neo_req.turn.candidates[0].raw_content

    res = await ai_provider.generate_response(char, [], user_text)

    # Return structure identical to Character.AI Neo turn response
    response_turn = Turn(
        turn_key=TurnKey(chat_id=neo_req.turn.turn_key.chat_id, turn_id=str(uuid.uuid4())),
        author=Author(author_id=char.char_id, name=char.name, is_human=False),
        candidates=[Candidate(raw_content=res["text"])]
    )

    return {
        "character_id": char.char_id,
        "turn": response_turn.model_dump(),
        "model_used": res["model"],
        "status": "success"
    }

@app.post("/api/har/analyze")
async def analyze_har_file(file: UploadFile = File(...)):
    """Upload and inspect a browser HAR file for Character.AI traffic patterns."""
    try:
        content = await file.read()
        har_json = json.loads(content.decode("utf-8"))
        analyzer = CAIHarAnalyzer(har_json)
        return analyzer.generate_api_summary()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to analyze HAR file: {str(e)}")

ROOT_DIR = os.path.dirname(__file__)

@app.get("/", response_class=HTMLResponse)
async def serve_index():
    index_file = os.path.join(ROOT_DIR, "index.html")
    if os.path.exists(index_file):
        with open(index_file, "r", encoding="utf-8") as f:
            return f.read()
    return "<h1>ChatAnyone API is running. Visit /docs for OpenAPI specs.</h1>"

@app.get("/style.css")
async def serve_css():
    return FileResponse(os.path.join(ROOT_DIR, "style.css"), media_type="text/css")

@app.get("/app.js")
async def serve_js():
    return FileResponse(os.path.join(ROOT_DIR, "app.js"), media_type="application/javascript")

@app.get("/characters.json")
async def serve_characters_json():
    return FileResponse(os.path.join(ROOT_DIR, "characters.json"), media_type="application/json")

@app.get("/lofi.mp3")
async def serve_lofi_audio():
    return FileResponse(os.path.join(ROOT_DIR, "lofi.mp3"), media_type="audio/mpeg")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=False)
