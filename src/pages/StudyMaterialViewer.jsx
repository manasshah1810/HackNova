import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { AIService } from '../services/aiService';
import { ArrowLeft, Send, Bot, User, FileText, Sparkles } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { motion, AnimatePresence } from 'framer-motion';

export default function StudyMaterialViewer() {
    const { materialId } = useParams();
    const navigate = useNavigate();

    const [material, setMaterial] = useState(null);
    const [loading, setLoading] = useState(true);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState("");
    const [isTyping, setIsTyping] = useState(false);

    // Auto-scroll for chat
    const chatEndRef = useRef(null);

    useEffect(() => {
        const fetchMaterial = async () => {
            try {
                const docRef = doc(db, 'materials', materialId);
                const docSnap = await getDoc(docRef);

                if (docSnap.exists()) {
                    const data = docSnap.data();
                    setMaterial({ id: docSnap.id, ...data });

                    // Initial Greeting from AI
                    setMessages([
                        {
                            id: 'welcome',
                            role: 'ai',
                            text: `Hello! I've analyzed **${data.fileName}**. \n\nAsk me anything about this document, and I'll find the answer for you!`
                        }
                    ]);
                } else {
                    alert("Material not found");
                    navigate(-1);
                }
            } catch (error) {
                console.error("Error fetching material:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchMaterial();
    }, [materialId, navigate]);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!input.trim() || !material) return;

        const userMessage = { id: Date.now(), role: 'user', text: input };
        setMessages(prev => [...prev, userMessage]);
        setInput("");
        setIsTyping(true);

        try {
            // Get Answer from Gemini
            // Note: We use the 'extractedText' field from Firestore
            const context = material.extractedText || "No text could be extracted from this file. I can only answer general questions.";

            const aiResponseText = await AIService.askDocument(context, userMessage.text, messages.map(m => ({
                role: m.role === 'ai' ? 'model' : 'user',
                text: m.text
            })));

            const aiMessage = {
                id: Date.now() + 1,
                role: 'ai',
                text: aiResponseText
            };

            setMessages(prev => [...prev, aiMessage]);
        } catch (error) {
            setMessages(prev => [...prev, {
                id: Date.now(),
                role: 'ai',
                text: "I'm sorry, I encountered an error analyzing the document. Please try again."
            }]);
        } finally {
            setIsTyping(false);
        }
    };

    if (loading) {
        return (
            <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div className="animate-pulse">Loading Document Analysis...</div>
            </div>
        );
    }

    return (
        <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#f8fafc' }}>
            {/* Header */}
            <div style={{
                height: '60px',
                background: 'white',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                padding: '0 1.5rem',
                justifyContent: 'space-between',
                flexShrink: 0
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <button
                        onClick={() => navigate(-1)}
                        className="btn-icon"
                        style={{ color: '#64748b', cursor: 'pointer', background: 'none', border: 'none' }}
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <FileText size={18} color="#4f46e5" />
                        <span style={{ fontWeight: '600', color: '#1e293b' }}>{material.fileName}</span>
                    </div>
                </div>
                <div style={{ fontSize: '0.85rem', color: '#64748b' }}>
                    AI Study Assistant Active
                </div>
            </div>

            {/* Main Content - Split Layout */}
            <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

                {/* PDF Viewer (Left) */}
                <div style={{ flex: 1, background: '#e2e8f0', position: 'relative' }}>
                    <iframe
                        src={material.viewLink}
                        style={{ width: '100%', height: '100%', border: 'none' }}
                        title="PDF Viewer"
                    />
                </div>

                {/* AI Chat (Right) */}
                <div style={{
                    width: '400px',
                    background: 'white',
                    borderLeft: '1px solid #e2e8f0',
                    display: 'flex',
                    flexDirection: 'column',
                    boxShadow: '-4px 0 15px rgba(0,0,0,0.03)'
                }}>
                    {/* Chat Messages */}
                    <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        {messages.map((msg) => (
                            <div
                                key={msg.id}
                                style={{
                                    display: 'flex',
                                    gap: '0.75rem',
                                    flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
                                }}
                            >
                                <div style={{
                                    width: '32px', height: '32px', borderRadius: '50%',
                                    background: msg.role === 'ai' ? '#4f46e5' : '#f1f5f9',
                                    color: msg.role === 'ai' ? 'white' : '#64748b',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    flexShrink: 0,
                                    marginTop: '4px'
                                }}>
                                    {msg.role === 'ai' ? <Sparkles size={16} /> : <User size={16} />}
                                </div>

                                <div style={{
                                    background: msg.role === 'ai' ? '#f8fafc' : '#4f46e5',
                                    color: msg.role === 'ai' ? '#334155' : 'white',
                                    padding: '1rem',
                                    borderRadius: '1rem',
                                    borderTopLeftRadius: msg.role === 'ai' ? '2px' : '1rem',
                                    borderTopRightRadius: msg.role === 'user' ? '2px' : '1rem',
                                    fontSize: '0.9rem',
                                    lineHeight: '1.5',
                                    maxWidth: '85%',
                                    boxShadow: msg.role === 'ai' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none'
                                }}>
                                    <ReactMarkdown>{msg.text}</ReactMarkdown>
                                </div>
                            </div>
                        ))}

                        {isTyping && (
                            <div style={{ display: 'flex', gap: '0.75rem' }}>
                                <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#4f46e5', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Sparkles size={16} />
                                </div>
                                <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '1rem', borderTopLeftRadius: '2px' }}>
                                    <div className="typing-dot" style={{ display: 'inline-block', width: '6px', height: '6px', background: '#94a3b8', borderRadius: '50%', marginRight: '4px', animation: 'bounce 1.4s infinite ease-in-out both' }}></div>
                                    <div className="typing-dot" style={{ display: 'inline-block', width: '6px', height: '6px', background: '#94a3b8', borderRadius: '50%', marginRight: '4px', animation: 'bounce 1.4s infinite ease-in-out both', animationDelay: '0.16s' }}></div>
                                    <div className="typing-dot" style={{ display: 'inline-block', width: '6px', height: '6px', background: '#94a3b8', borderRadius: '50%', animation: 'bounce 1.4s infinite ease-in-out both', animationDelay: '0.32s' }}></div>
                                </div>
                            </div>
                        )}
                        <div ref={chatEndRef} />
                    </div>

                    {/* Input Area */}
                    <div style={{ padding: '1.5rem', borderTop: '1px solid #e2e8f0', background: 'white' }}>
                        <form onSubmit={handleSendMessage} style={{ position: 'relative' }}>
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Ask about this document..."
                                style={{
                                    width: '100%',
                                    padding: '1rem 3rem 1rem 1.25rem',
                                    borderRadius: '99px',
                                    border: '1px solid #e2e8f0',
                                    background: '#f8fafc',
                                    outline: 'none',
                                    fontSize: '0.95rem',
                                    color: '#334155',
                                    transition: 'all 0.2s'
                                }}
                                disabled={isTyping}
                            />
                            <button
                                type="submit"
                                disabled={!input.trim() || isTyping}
                                style={{
                                    position: 'absolute',
                                    right: '8px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    width: '36px',
                                    height: '36px',
                                    borderRadius: '50%',
                                    background: input.trim() ? '#4f46e5' : '#cbd5e1',
                                    color: 'white',
                                    border: 'none',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: input.trim() ? 'pointer' : 'default',
                                    transition: 'all 0.2s'
                                }}
                            >
                                <Send size={16} />
                            </button>
                        </form>
                    </div>
                </div>
            </div>

            <style>{`
                @keyframes bounce {
                    0%, 80%, 100% { transform: scale(0); } 
                    40% { transform: scale(1); }
                }
            `}</style>
        </div>
    );
}
