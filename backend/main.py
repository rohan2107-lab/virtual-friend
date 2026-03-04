from fastapi import FastAPI, Request # Added Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from brain import get_riya_response
from voice import text_to_speech 
import os
import re

app = FastAPI()

if not os.path.exists("static"):
    os.makedirs("static")

app.mount("/static", StaticFiles(directory="static"), name="static")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatRequest(BaseModel):
    message: str

@app.post("/chat")
async def chat_endpoint(chat_data: ChatRequest, request: Request): # Added request here
    # 1. Get raw text
    raw_response = get_riya_response(chat_data.message)
    
    # 2. Extract emotion
    emotion_match = re.search(r"\[([A-Z]+)\]", raw_response)
    emotion = emotion_match.group(1) if emotion_match else "SUPPORTIVE"

    # 3. Clean text
    clean_text = re.sub(r"\[.*?\]", "", raw_response).strip()
    
    # 4. Generate audio
    audio_file = await text_to_speech(clean_text)
    
    # 5. DYNAMIC URL FIX: Detects if it's localhost or Render
    base_url = str(request.base_url).rstrip('/')
    
    return {
        "reply": clean_text,
        "emotion": emotion,
        "audio_url": f"{base_url}/static/response.mp3" if audio_file else None
    }

if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port)