
import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { UserPlus, Mail, Lock, User, Briefcase, GraduationCap, Mic } from 'lucide-react';
import useVoiceSignup from '../hooks/useVoiceSignup';

export default function Signup() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [name, setName] = useState("");
    const [role, setRole] = useState("STUDENT"); // Default to STUDENT
    const [disability, setDisability] = useState("None");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const { signup } = useAuth();
    const navigate = useNavigate();

    // Voice Signup Integration
    const { startVoiceFlow, voiceData, step, error: voiceError } = useVoiceSignup(signup);
    const [hasInteracted, setHasInteracted] = useState(false);

    useEffect(() => {
        if (voiceData.name) setName(voiceData.name);
        if (voiceData.email) setEmail(voiceData.email);
        if (voiceData.password) setPassword(voiceData.password);
        if (voiceData.role) setRole(voiceData.role);
        if (voiceData.disability) setDisability(voiceData.disability);
    }, [voiceData]);

    async function handleSubmit(e) {
        e.preventDefault();

        if (password.length < 6) {
            return setError("Password must be at least 6 characters");
        }

        try {
            setError("");
            setLoading(true);
            await signup(email, password, role, name, disability);
            navigate("/");
        } catch (err) {
            setError("Failed to create an account: " + err.message);
        }
        setLoading(false);
    }

    const colors = {
        bg: '#FFFFFF',
        cardBg: '#FAFAF7',
        textMain: '#2F2F2F',
        textBody: '#4A4A4A',
        textMuted: '#7A7A7A',
        accentMain: '#8FB8A2', // Sage Green
        accentBlue: '#9BBBD4', // Powder Blue
        accentAmber: '#F2C572', // Warm Amber
        border: '#E3E5DF',
        error: '#E58B7B'
    };

    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            background: colors.bg,
            fontFamily: '"Inter", sans-serif',
            position: 'relative'
        }}>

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
                    <p style={{ color: '#7A7A7A' }}>Tap anywhere to start the signup process</p>
                </div>
            )}

            <style>
                {`
                    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Nunito:wght@600;700;800&display=swap');
                `}
            </style>
            <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4 }}
                style={{
                    width: '100%',
                    maxWidth: '960px', // Extensive width
                    background: colors.cardBg,
                    borderRadius: '32px',
                    padding: '2rem',
                    boxShadow: '0 8px 40px rgba(0, 0, 0, 0.04)',
                    border: `1px solid ${colors.border}`,
                    display: 'grid',
                    gridTemplateColumns: 'minmax(300px, 1fr) 1.2fr',
                    gap: '2rem',
                    alignItems: 'stretch' // Stretch to fill height
                }}
            >
                {/* Left Side: Branding & Info (Visual interest) */}
                <div style={{
                    padding: '2rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    background: '#F0F2EE', // Subtle contrast 
                    borderRadius: '24px',
                }}>
                    <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: colors.accentMain, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '2rem', color: '#fff', boxShadow: '0 4px 12px rgba(143, 184, 162, 0.4)' }}>
                        <UserPlus size={28} />
                    </div>
                    <h2 style={{
                        fontFamily: '"Nunito", sans-serif',
                        fontSize: '2.5rem',
                        fontWeight: '800',
                        color: colors.textMain,
                        lineHeight: '1.1',
                        marginBottom: '1rem'
                    }}>
                        Calm Focus.<br />
                        <span style={{ color: colors.accentBlue }}>Better Learning.</span>
                    </h2>
                    <p style={{ color: colors.textBody, fontSize: '1.1rem', lineHeight: '1.6', marginBottom: 'auto' }}>
                        Designed for diverse minds. Join HackNova to experience accessible education tailored for ADHD, visual, and auditory needs.
                    </p>

                    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '2rem 0' }}>
                        <img
                            src="/assets/signup_illustration.png"
                            alt="Study Illustration"
                            style={{
                                maxWidth: '100%',
                                maxHeight: '250px',
                                objectFit: 'contain',
                                filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.05))'
                            }}
                        />
                    </div>

                    <div style={{ borderTop: '1px solid #E3E5DF', paddingTop: '1.5rem' }}>
                        <p style={{ fontSize: '0.9rem', color: colors.textMuted, fontStyle: 'italic' }}>
                            "A streamlined interface that respects your attention."
                        </p>
                    </div>
                </div>

                {/* Right Side: Form (Simplified, concise) */}
                <form onSubmit={handleSubmit} style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1.25rem',
                    background: '#FFFFFF',
                    padding: '2.5rem',
                    borderRadius: '24px',
                    boxShadow: '0 4px 24px rgba(0,0,0,0.02)',
                    border: `1px solid ${colors.border}`,
                    justifyContent: 'center'
                }}>
                    <h3 style={{ fontFamily: '"Nunito", sans-serif', fontSize: '1.5rem', fontWeight: '700', color: colors.textMain, marginBottom: '0.5rem' }}>Create Account</h3>

                    {error && (
                        <div style={{ background: '#F9E0DB', color: '#B95C4C', padding: '0.75rem', borderRadius: '12px', fontSize: '0.9rem', textAlign: 'center' }}>
                            {error}
                        </div>
                    )}

                    {voiceError && <div className="error-message" style={{ background: 'rgba(255,0,0,0.1)', padding: '0.5rem', borderRadius: '8px', color: colors.error }}>{voiceError}</div>}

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

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        {/* Full Name */}
                        <div>
                            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: colors.textMain, marginBottom: '0.5rem' }}>Full Name</label>
                            <input
                                type="text"
                                style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '12px', border: `1px solid ${colors.border}`, background: '#FAFAF7', color: colors.textMain, fontSize: '0.95rem', outline: 'none' }}
                                value={name} onChange={(e) => setName(e.target.value)} required placeholder="Jane Doe"
                                onFocus={(e) => e.target.style.borderColor = colors.accentMain}
                                onBlur={(e) => e.target.style.borderColor = colors.border}
                            />
                        </div>
                        {/* Disability - Compact */}
                        <div>
                            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: colors.textMain, marginBottom: '0.5rem' }}>Needs</label>
                            <select
                                value={disability} onChange={(e) => setDisability(e.target.value)}
                                style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '12px', border: `1px solid ${colors.border}`, background: '#FAFAF7', color: colors.textMain, fontSize: '0.95rem', outline: 'none', cursor: 'pointer' }}
                            >
                                <option value="None">None</option>
                                <option value="ADHD">ADHD</option>
                                <option value="Deaf">Deaf</option>
                                <option value="Blind">Blind</option>
                                <option value="Mute">Mute</option>
                            </select>
                        </div>
                    </div>

                    {/* Email */}
                    <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: colors.textMain, marginBottom: '0.5rem' }}>Email</label>
                        <div style={{ position: 'relative' }}>
                            <Mail size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: colors.textMuted }} />
                            <input
                                type="email"
                                style={{ width: '100%', padding: '0.75rem 1rem 0.75rem 3rem', borderRadius: '12px', border: `1px solid ${colors.border}`, background: '#FAFAF7', color: colors.textMain, fontSize: '0.95rem', outline: 'none' }}
                                value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="student@example.com"
                                onFocus={(e) => e.target.style.borderColor = colors.accentMain}
                                onBlur={(e) => e.target.style.borderColor = colors.border}
                            />
                        </div>
                    </div>

                    {/* Password */}
                    <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: colors.textMain, marginBottom: '0.5rem' }}>Password</label>
                        <div style={{ position: 'relative' }}>
                            <Lock size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: colors.textMuted }} />
                            <input
                                type="password"
                                style={{ width: '100%', padding: '0.75rem 1rem 0.75rem 3rem', borderRadius: '12px', border: `1px solid ${colors.border}`, background: '#FAFAF7', color: colors.textMain, fontSize: '0.95rem', outline: 'none' }}
                                value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••"
                                onFocus={(e) => e.target.style.borderColor = colors.accentMain}
                                onBlur={(e) => e.target.style.borderColor = colors.border}
                            />
                        </div>
                    </div>

                    {/* Compact Role - Horizontal */}
                    <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: colors.textMain, marginBottom: '0.5rem' }}>I am a...</label>
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <div
                                onClick={() => setRole("STUDENT")}
                                style={{
                                    flex: 1, cursor: 'pointer', padding: '0.75rem', borderRadius: '12px',
                                    border: `2px solid ${role === 'STUDENT' ? colors.accentBlue : 'transparent'}`,
                                    backgroundColor: role === 'STUDENT' ? '#E3EEF6' : '#FAFAF7',
                                    textAlign: 'center', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
                                }}
                            >
                                <GraduationCap size={20} color={role === 'STUDENT' ? '#5E7F99' : colors.textMuted} />
                                <span style={{ fontSize: '0.9rem', fontWeight: '700', color: role === 'STUDENT' ? '#5E7F99' : colors.textMuted }}>Student</span>
                            </div>
                            <div
                                onClick={() => setRole("TEACHER")}
                                style={{
                                    flex: 1, cursor: 'pointer', padding: '0.75rem', borderRadius: '12px',
                                    border: `2px solid ${role === 'TEACHER' ? colors.accentAmber : 'transparent'}`,
                                    backgroundColor: role === 'TEACHER' ? '#FFF2D6' : '#FAFAF7',
                                    textAlign: 'center', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
                                }}
                            >
                                <Briefcase size={20} color={role === 'TEACHER' ? '#C89B43' : colors.textMuted} />
                                <span style={{ fontSize: '0.9rem', fontWeight: '700', color: role === 'TEACHER' ? '#C89B43' : colors.textMuted }}>Teacher</span>
                            </div>
                        </div>
                    </div>

                    <button
                        disabled={loading}
                        style={{
                            width: '100%', padding: '1rem', marginTop: '0.5rem', borderRadius: '16px',
                            background: colors.accentAmber, color: colors.textMain, border: 'none',
                            fontSize: '1rem', fontWeight: '800', fontFamily: '"Nunito", sans-serif',
                            cursor: loading ? 'not-allowed' : 'pointer',
                            boxShadow: '0 4px 12px rgba(242, 197, 114, 0.4)',
                            transition: 'all 0.2s'
                        }}
                        onMouseOver={(e) => !loading && (e.target.style.background = '#C89B43')}
                        onMouseOut={(e) => !loading && (e.target.style.background = colors.accentAmber)}
                    >
                        {loading ? 'Creating Account...' : 'Sign Up'}
                    </button>

                    <div style={{ textAlign: 'center', fontSize: '0.9rem', color: colors.textMuted }}>
                        Already have an account? <Link to="/login" style={{ color: colors.accentBlue, fontWeight: '700', textDecoration: 'none' }}>Log In</Link>
                    </div>
                </form>
            </motion.div>
        </div>
    );
}
