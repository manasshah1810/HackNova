
import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Mic, X, MessageSquare, Loader2, StopCircle, RefreshCw } from 'lucide-react';
import { AIService } from '../services/aiService';

export default function ChatInterface({ material, currentUser, onClose }) {
    const [input, setInput] = useState("");
    const [messages, setMessages] = useState([
        { role: 'ai', text: `Hi ${currentUser.name.split(' ')[0]}! I've read "${material.title}". Ask me anything about it.` }
    ]);
    const [loading, setLoading] = useState(false);
    const [isListening, setIsListening] = useState(false);

    const messagesEndRef = useRef(null);
    const recognitionRef = useRef(null);

    // Scroll to bottom
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    // Setup Speech Recognition
    useEffect(() => {
        if ('webkitSpeechRecognition' in window) {
            const recognition = new window.webkitSpeechRecognition();
            recognition.continuous = false;
            recognition.lang = 'en-US';

            recognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                setInput(transcript);
                setIsListening(false);
                // Optional: Auto-submit?
                // handleSend(null, transcript);
            };

            recognition.onerror = () => setIsListening(false);
            recognition.onend = () => setIsListening(false);

            recognitionRef.current = recognition;
        }
    }, []);

    const toggleListening = () => {
        if (!recognitionRef.current) {
            alert("Voice input not supported in this browser.");
            return;
        }

        if (isListening) {
            recognitionRef.current.stop();
        } else {
            recognitionRef.current.start();
            setIsListening(true);
        }
    };

    const handleSend = async (e, textOverride = null) => {
        if (e) e.preventDefault();
        const textToUse = textOverride || input;

        if (!textToUse.trim()) return;

        // Add User Message
        const userMsg = { role: 'user', text: textToUse };
        setMessages(prev => [...prev, userMsg]);
        setInput("");
        setLoading(true);

        try {
            // Call AI
            // We pass the material's extractedText as context.
            const context = material.extractedText || "(No text content found in document)";

            // Pass recent history (last 5 messages)
            const history = messages.slice(-5);

            const answer = await AIService.askDocument(context, textToUse, history);

            const aiMsg = { role: 'ai', text: answer };
            setMessages(prev => [...prev, aiMsg]);

            // Auto-speak the response if user used voice? (Optional cool feature)
            // if (textOverride) speak(answer); 

        } catch (err) {
            setMessages(prev => [...prev, { role: 'ai', text: "Sorry, I encountered an error. Please try again." }]);
        } finally {
            setLoading(false);
        }
    };

    // Theme Constants (matching ClassroomPage.css)
    const THEME = {
        bgMain: '#FFFFFF',
        bgSecondary: '#FAFAF7',
        bgChat: '#F5F6F2',
        primary: '#F2C572', // Amber
        primaryLight: '#FFF2D6',
        text: '#2F2F2F',
        muted: '#7A7A7A',
        border: '#E3E5DF',
        userBubble: '#FFF2D6', // Using Light Amber for user to be softer
        aiBubble: '#FFFFFF',    // White for AI on off-white background
        accent: '#8FB8A2' // Sage for "Study Assistant" icon
    };

    return (
        <div style={{
            display: 'flex', flexDirection: 'column', height: '100%',
            background: THEME.bgMain,
            borderLeft: `1px solid ${THEME.border}`,
            position: 'relative',
            fontFamily: "'Inter', sans-serif"
        }}>
            {/* Header */}
            <div style={{
                padding: '1.25rem',
                borderBottom: `1px solid ${THEME.border}`,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: THEME.bgSecondary
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                        width: '36px', height: '36px', borderRadius: '10px',
                        background: THEME.accent,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: 'white',
                        boxShadow: '0 2px 5px rgba(0,0,0,0.05)'
                    }}>
                        <MessageSquare size={18} />
                    </div>
                    <div>
                        <h3 style={{ fontSize: '1rem', fontWeight: '700', color: THEME.text, margin: 0 }}>Study Assistant</h3>
                        <p style={{ fontSize: '0.8rem', color: THEME.muted, margin: 0 }}>Powered by AI</p>
                    </div>
                </div>
                <button
                    onClick={onClose}
                    style={{ background: 'transparent', border: 'none', color: THEME.muted, cursor: 'pointer', padding: '4px' }}
                >
                    <X size={20} />
                </button>
            </div>

            {/* Messages */}
            <div style={{
                flex: 1, overflowY: 'auto', padding: '1.5rem',
                display: 'flex', flexDirection: 'column', gap: '1.25rem',
                background: THEME.bgSecondary // Slight off-white for chat area
            }}>
                {messages.map((msg, idx) => (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        key={idx}
                        style={{
                            alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                            maxWidth: '85%'
                        }}
                    >
                        <div style={{
                            padding: '1rem 1.25rem',
                            borderRadius: '16px',
                            borderTopRightRadius: msg.role === 'user' ? '4px' : '16px',
                            borderTopLeftRadius: msg.role === 'ai' ? '4px' : '16px',
                            background: msg.role === 'user' ? THEME.primary : '#FFFFFF',
                            color: THEME.text,
                            fontSize: '0.95rem',
                            lineHeight: '1.6',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.03)',
                            border: msg.role === 'ai' ? `1px solid ${THEME.border}` : 'none'
                        }}>
                            {msg.text}
                        </div>
                    </motion.div>
                ))}
                {loading && (
                    <div style={{ alignSelf: 'flex-start', padding: '0.5rem 1rem', background: '#FFFFFF', borderRadius: '16px', border: `1px solid ${THEME.border}` }}>
                        <Loader2 className="spin" size={18} color={THEME.muted} />
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={handleSend} style={{
                padding: '1.25rem',
                borderTop: `1px solid ${THEME.border}`,
                background: '#FFFFFF'
            }}>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <div style={{ position: 'relative', flex: 1 }}>
                        <input
                            style={{
                                width: '100%', padding: '0.9rem', paddingRight: '3rem',
                                borderRadius: '12px',
                                border: `1px solid ${THEME.border}`,
                                background: '#FAFAF7',
                                fontSize: '0.95rem',
                                color: THEME.text,
                                outline: 'none'
                            }}
                            placeholder={isListening ? "Listening..." : "Ask a question..."}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            disabled={loading || isListening}
                            onFocus={(e) => e.target.style.borderColor = THEME.primary}
                            onBlur={(e) => e.target.style.borderColor = THEME.border}
                        />
                        <button
                            type="button"
                            onClick={toggleListening}
                            style={{
                                position: 'absolute',
                                right: '10px',
                                top: '50%',
                                transform: 'translateY(-50%)',
                                border: 'none',
                                background: 'transparent',
                                color: isListening ? '#E58B7B' : THEME.muted,
                                cursor: 'pointer'
                            }}
                        >
                            {isListening ? <StopCircle size={20} /> : <Mic size={20} />}
                        </button>
                    </div>
                    <button
                        type="button"
                        onClick={handleSend}
                        disabled={!input.trim() || loading}
                        style={{
                            padding: '0 16px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                            background: THEME.primary,
                            color: THEME.text,
                            border: 'none',
                            borderRadius: '12px',
                            cursor: (!input.trim() || loading) ? 'not-allowed' : 'pointer',
                            opacity: (!input.trim() || loading) ? 0.6 : 1,
                            fontWeight: '600'
                        }}
                    >
                        <Send size={20} />
                    </button>
                </div>
            </form>
        </div>
    );
}
