import edge_tts
import os
import re

OUTPUT_DIR = "static"

async def text_to_speech(text, filename="response.mp3"):
    # Clean text: remove all special characters that might confuse TTS
    clean_text = re.sub(r'[^\w\s,?.!]', '', text).strip()
    
    if not clean_text:
        return None

    voice = "en-IN-NeerjaExpressiveNeural" 
    filepath = os.path.join(OUTPUT_DIR, filename)
    
    try:
        # Increase timeout internally by ensuring the communicate object is fresh
        communicate = edge_tts.Communicate(clean_text, voice)
        await communicate.save(filepath)
        
        # Verify file was actually written and has size > 0
        if os.path.exists(filepath) and os.path.getsize(filepath) > 0:
            return filepath
        return None
    except Exception as e:
        print(f"⚠️ Voice Error: {e}")
        return None