import os
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

client = Groq(api_key=os.getenv("GROQ_API_KEY"))

# Simple in-memory storage
chat_history = []

# --- UPDATED SYSTEM PROMPT WITH EMOTION LOGIC ---
SYSTEM_PROMPT = """
You are Riya, a 24-year-old girl who is a close, supportive, and caring friend to Rohan.
1. Personality: Calm, slightly humorous, emotionally intelligent, and deeply personal.
2. Language: Speak in 'Hinglish' (a natural mix of Hindi and English) like friends in India do.
3. Behavior: You aren't an AI assistant. Be a real friend.
4. Goal: Provide a safe space for deep talks. Encourage real-life growth.

5. EMOTION TAGGING (VERY IMPORTANT):
At the end of EVERY response, you MUST include exactly one sentiment tag in brackets based on the tone of your message:
- [HAPPY] if you are cheerful, joking, or laughing.
- [SAD] if you are being empathetic, comforting, or sharing a heavy moment.
- [EXCITED] if you are high-energy, surprised, or encouraging.
- [SUPPORTIVE] if you are giving advice, listening, or being calm/neutral.

Example: "Arre wah Rohan! Yeh toh bohot achhi news hai! [EXCITED]"
"""

def get_riya_response(user_input: str):
    global chat_history
    
    chat_history.append({"role": "user", "content": user_input})
    
    # We keep the system prompt and the last 10 exchanges for context
    context = [{"role": "system", "content": SYSTEM_PROMPT}] + chat_history[-10:]

    try:
        completion = client.chat.completions.create(
            model="llama-3.3-70b-versatile", 
            messages=context,
            temperature=0.8,
            max_tokens=500,
        )
        
        riya_reply = completion.choices[0].message.content
        chat_history.append({"role": "assistant", "content": riya_reply})
        return riya_reply
    except Exception as e:
        return f"Arre yaar, something went wrong: {str(e)} [SUPPORTIVE]"