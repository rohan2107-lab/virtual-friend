import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Send, Mic, MicOff, MessageSquare } from 'lucide-react';
import Lottie from 'lottie-react'; // Import Lottie Player
import talkingGirlData from './talking girl.json'; // Import your uploaded JSON
import './App.css';

function App() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([{ role: 'assistant', content: 'Hey Rohan! Kaisa raha din?' }]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [mode, setMode] = useState('text'); 
  const [currentEmotion, setCurrentEmotion] = useState('SUPPORTIVE');

  const recognitionRef = useRef(null);
  const chatEndRef = useRef(null);
  const modeRef = useRef(mode);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const lottieRef = useRef(); // Ref to control the animation playback

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  // Handle Lottie Playback based on speaking state
  useEffect(() => {
    if (lottieRef.current) {
      if (isSpeaking) {
        lottieRef.current.play();
      } else {
        lottieRef.current.stop(); // Stops at first frame when silent
      }
    }
  }, [isSpeaking]);

  // 1. Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'hi-IN';

      recognition.onstart = () => setIsListening(true);
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        handleSend(transcript);
      };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);
      recognitionRef.current = recognition;
    }
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // 2. Audio Visualizer Logic
  const visualizeAudio = (audioElement) => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      analyserRef.current = audioContextRef.current.createAnalyser();
      const source = audioContextRef.current.createMediaElementSource(audioElement);
      source.connect(analyserRef.current);
      analyserRef.current.connect(audioContextRef.current.destination);
    }

    analyserRef.current.fftSize = 256;
    const bufferLength = analyserRef.current.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const updateVisuals = () => {
      if (!audioElement.paused) {
        analyserRef.current.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) { sum += dataArray[i]; }
        const average = sum / bufferLength;
        
        const scale = 1 + (average / 150); 
        document.documentElement.style.setProperty('--riya-scale', scale);
        
        requestAnimationFrame(updateVisuals);
      } else {
        document.documentElement.style.setProperty('--riya-scale', 1);
      }
    };
    updateVisuals();
  };

  const toggleListen = () => {
    try {
      if (isListening) recognitionRef.current.stop();
      else recognitionRef.current.start();
    } catch (e) { console.error("Mic error:", e); }
  };

  const handleSend = async (textToProcess = null) => {
    const finalMsg = textToProcess || input;
    if (!finalMsg || !finalMsg.trim()) return;

    setMessages(prev => [...prev, { role: 'user', content: finalMsg }]);
    setInput('');
    setIsListening(false);

    try {
      // const response = await axios.post('http://127.0.0.1:8000/chat', { message: finalMsg });
      const response = await axios.post('https://riya-backend-yhgr.onrender.com/chat', { message: finalMsg });
      const { reply, emotion, audio_url } = response.data;
      
      setMessages(prev => [...prev, { role: 'assistant', content: reply }]);
      setCurrentEmotion(emotion || 'SUPPORTIVE');

      if (audio_url) {
        const audio = new Audio(`${audio_url}?t=${Date.now()}`);
        audio.crossOrigin = "anonymous";
        
        audio.onplay = () => {
          setIsSpeaking(true);
          visualizeAudio(audio);
        };
        
        audio.onended = () => {
          setIsSpeaking(false);
          if (modeRef.current === 'voice') {
            setTimeout(() => {
              if (!isListening) recognitionRef.current.start();
            }, 600);
          }
        };

        audio.onerror = () => {
          setIsSpeaking(false);
          if (modeRef.current === 'voice') {
            setTimeout(() => recognitionRef.current.start(), 1000);
          }
        };

        audio.play().catch(err => {
          if (modeRef.current === 'voice') recognitionRef.current.start();
        });

      } else {
        setIsSpeaking(false);
        if (modeRef.current === 'voice') {
          setTimeout(() => {
            if (!isListening) recognitionRef.current.start();
          }, 2000);
        }
      }
    } catch (err) {
      console.error("API Error:", err);
      setIsSpeaking(false);
      if (modeRef.current === 'voice') recognitionRef.current.start();
    }
  };

  return (
    <div className="app-container">
      <div className="mode-selector">
        <button className={mode === 'text' ? 'active' : ''} onClick={() => setMode('text')}>
          <MessageSquare size={16} /> Text
        </button>
        <button className={mode === 'voice' ? 'active' : ''} onClick={() => setMode('voice')}>
          <Mic size={16} /> Voice
        </button>
      </div>

      <div className="avatar-container">
        <div className="riya-visual">
          {/* Morphing ring remains active around the girl */}
          <div className={`riya-core ${isSpeaking ? 'speaking' : ''} ${currentEmotion}`}>
             <Lottie 
                lottieRef={lottieRef}
                animationData={talkingGirlData} 
                loop={true} 
                autoplay={false}
                style={{ width: '100%', height: '100%', transform: 'scale(1.5)' }} 
             />
          </div>
          {isListening && <div className="listening-ring"></div>}
        </div>
      </div>

      <div className="chat-window">
        {messages.map((msg, i) => (
          <div key={i} className={`message-row ${msg.role}`}>
            <div className="bubble">{msg.content}</div>
          </div>
        ))}
        <div ref={chatEndRef} />
      </div>

      <div className="input-area">
        <button className={`mic-btn ${isListening ? 'listening' : ''}`} onClick={toggleListen}>
          {isListening ? <MicOff size={20} /> : <Mic size={20} />}
        </button>
        <input 
          value={input} 
          onChange={(e) => setInput(e.target.value)}
          placeholder={isListening ? "Listening..." : "Riya se baat karo..."}
          onKeyPress={(e) => e.key === 'Enter' && handleSend()}
        />
        <button className="send-btn" onClick={() => handleSend()}>
          <Send size={20} />
        </button>
      </div>
    </div>
  );
}

export default App;