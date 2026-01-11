
import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogIn, Mail, Lock, Mic } from 'lucide-react';
import useVoiceLogin from '../hooks/useVoiceLogin';

export default function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    // Voice Login Integration
    const { startVoiceFlow, voiceData, step, error: voiceError } = useVoiceLogin(login);
    const [hasInteracted, setHasInteracted] = useState(false);

    useEffect(() => {
        if (voiceData.email) setEmail(voiceData.email);
        if (voiceData.password) setPassword(voiceData.password);
    }, [voiceData]);

    // Note: Auto-start removed to comply with browser Autoplay Policy.
    // User must click the overlay to start.

    async function handleSubmit(e) {
        e.preventDefault();

        try {
            setError("");
            setLoading(true);
            await login(email, password);
            navigate("/");
        } catch (err) {
            setError("Failed to log in: " + err.message);
        }
        setLoading(false);
    }

    return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', backgroundColor: '#FFFFFF', position: 'relative' }}>

            {/* Interaction Overlay for Autoplay Policy */}
            {!hasInteracted && (
                <div
                    onClick={() => { setHasInteracted(true); startVoiceFlow(); }}
                    style={{
                        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                        backgroundColor: 'rgba(255,255,255,0.85)',
                        backdropFilter: 'blur(5px)',
                        zIndex: 9999,
                        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                        cursor: 'pointer',
                        color: '#2F2F2F'
                    }}
                >
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 0.5, repeat: Infinity, repeatType: 'reverse' }}
                        style={{ background: '#8FB8A2', padding: '2rem', borderRadius: '50%', marginBottom: '1.5rem', boxShadow: '0 8px 32px rgba(143, 184, 162, 0.4)' }}
                    >
                        <Mic size={48} color="white" />
                    </motion.div>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: '800', marginBottom: '0.5rem' }}>Enable Voice Assistance</h2>
                    <p style={{ color: '#7A7A7A' }}>Tap anywhere to start</p>
                </div>
            )}

            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
                className="card"
                style={{ width: '100%', maxWidth: '400px', backgroundColor: '#F5F6F2', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
            >
                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    <h2 style={{ fontSize: '2rem', fontWeight: '700', marginBottom: '0.5rem', color: '#2F2F2F' }}>Welcome</h2>
                    <p style={{ color: '#7A7A7A' }}>Sign in to ClassMate+</p>
                </div>

                {error && <div className="error-message">{error}</div>}
                {voiceError && <div className="error-message" style={{ background: 'rgba(255,0,0,0.1)' }}>{voiceError}</div>}

                {/* Voice Status Indicator */}
                <div style={{ textAlign: 'center', marginBottom: '1rem', height: '20px' }}>
                    {hasInteracted && step !== 'IDLE' && (
                        <motion.div
                            animate={{ scale: [1, 1.2, 1] }}
                            transition={{ repeat: Infinity, duration: 1.5 }}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#8FB8A2' }}
                        >
                            <Mic size={16} /> <span style={{ fontSize: '0.8rem' }}>Listening... ({step.replace(/_/g, ' ')})</span>
                        </motion.div>
                    )}
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="input-group">
                        <label className="label" style={{ color: '#7A7A7A' }}>Email</label>
                        <div style={{ position: 'relative' }}>
                            <Mail size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#7A7A7A' }} />
                            <input
                                type="email"
                                className="input-field"
                                style={{ paddingLeft: '2.5rem', backgroundColor: '#F5F6F2', color: '#7A7A7A' }}
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                placeholder="you@example.com"
                            />
                        </div>
                    </div>

                    <div className="input-group">
                        <label className="label" style={{ color: '#7A7A7A' }}>Password</label>
                        <div style={{ position: 'relative' }}>
                            <Lock size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#7A7A7A' }} />
                            <input
                                type="password"
                                className="input-field"
                                style={{ paddingLeft: '2.5rem', backgroundColor: '#F5F6F2', color: '#7A7A7A' }}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                placeholder="••••••••"
                            />
                        </div>
                    </div>

                    <button disabled={loading} className="btn" style={{ width: '100%', marginTop: '1rem', backgroundColor: '#F2C572', color: '#2F2F2F' }}>
                        {loading ? 'Logging In...' : (
                            <>
                                <LogIn size={18} style={{ marginRight: '8px' }} />
                                Log In
                            </>
                        )}
                    </button>
                </form>

                <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.875rem', color: '#7A7A7A' }}>
                    Don't have an account? <Link to="/signup" style={{ color: '#7A7A7A', fontWeight: '600' }}>Sign Up</Link>
                </div>
            </motion.div>
        </div>
    );
}
