
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Search, Hash } from 'lucide-react';
import { EnrollmentService } from '../services/enrollmentService';
import { useAuth } from '../contexts/AuthContext';

export default function JoinClassroomModal({ isOpen, onClose, onClassJoined }) {
    const { currentUser } = useAuth();
    const [joinCode, setJoinCode] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    if (!isOpen) return null;

    async function handleSubmit(e) {
        e.preventDefault();
        setLoading(true);
        setError("");
        setSuccessMsg("");

        const code = joinCode.trim().toUpperCase();

        try {
            if (code.length < 4) {
                throw new Error("Code is too short.");
            }

            await EnrollmentService.joinClassroomByCode(code, currentUser);

            setSuccessMsg("Successfully joined class!");
            onClassJoined(); // Trigger parent refresh (e.g., Dashboard student list)

            // Keep success message for a moment before closing or letting user close
            setTimeout(() => {
                onClose();
                // Reset form after close
                setJoinCode("");
                setSuccessMsg("");
            }, 1500);

        } catch (err) {
            console.error(err);
            setError(err.message || "Failed to join class.");
        }
        setLoading(false);
    }

    const theme = {
        bg: '#FFFFFF',
        textMain: '#2F2F2F',
        textBody: '#4A4A4A',
        textMuted: '#7A7A7A',
        border: '#E3E5DF',
        inputBg: '#FAFAF7',
        primary: '#F2C572', // Warm Pastel Amber
        primaryHover: '#C89B43',
        errorBg: '#F9E0DB',
        errorText: '#B95C4C',
        successBg: '#DCEBE3',
        successText: '#5F8F77'
    };

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(255, 255, 255, 0.8)', // Lighter overlay
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            backdropFilter: 'blur(5px)'
        }}>
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="join-modal-card"
                style={{
                    width: '100%',
                    maxWidth: '420px',
                    margin: '1rem',
                    position: 'relative',
                    background: theme.bg,
                    borderRadius: '24px',
                    border: `1px solid ${theme.border}`,
                    boxShadow: '0 10px 40px rgba(0,0,0,0.08)',
                    padding: '2.5rem',
                    color: theme.textMain,
                    fontFamily: "'Nunito', sans-serif"
                }}
            >
                <button
                    onClick={onClose}
                    style={{
                        position: 'absolute',
                        top: '1.5rem',
                        right: '1.5rem',
                        background: 'transparent',
                        border: 'none',
                        color: theme.textMuted,
                        cursor: 'pointer',
                        padding: '4px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}
                >
                    <X size={20} />
                </button>

                <h2 style={{
                    fontSize: '1.75rem',
                    marginBottom: '0.5rem',
                    fontWeight: '800',
                    color: theme.textMain,
                    textAlign: 'center'
                }}>
                    Join a Class
                </h2>

                <p style={{
                    textAlign: 'center',
                    color: theme.textMuted,
                    marginBottom: '2rem',
                    fontSize: '0.95rem'
                }}>
                    Enter the code shared by your teacher
                </p>

                {error && (
                    <div style={{
                        backgroundColor: theme.errorBg,
                        color: theme.errorText,
                        padding: '0.75rem',
                        borderRadius: '12px',
                        marginBottom: '1rem',
                        fontSize: '0.9rem',
                        textAlign: 'center',
                        fontWeight: '600'
                    }}>
                        {error}
                    </div>
                )}

                {successMsg && (
                    <div style={{
                        backgroundColor: theme.successBg,
                        color: theme.successText,
                        padding: '0.75rem',
                        borderRadius: '12px',
                        marginBottom: '1rem',
                        fontSize: '0.9rem',
                        textAlign: 'center',
                        fontWeight: '600'
                    }}>
                        {successMsg}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div style={{ marginBottom: '1.5rem' }}>
                        <div style={{ position: 'relative' }}>
                            <Hash size={20} style={{
                                position: 'absolute',
                                left: '16px',
                                top: '50%',
                                transform: 'translateY(-50%)',
                                color: theme.textMuted
                            }} />
                            <input
                                type="text"
                                style={{
                                    width: '100%',
                                    padding: '1rem 1rem 1rem 3rem',
                                    backgroundColor: theme.inputBg,
                                    border: `2px solid ${theme.border}`,
                                    borderRadius: '16px',
                                    fontSize: '1.1rem',
                                    color: theme.textMain,
                                    textTransform: 'uppercase',
                                    letterSpacing: '3px',
                                    fontWeight: '700',
                                    outline: 'none',
                                    transition: 'border-color 0.2s'
                                }}
                                onFocus={(e) => e.target.style.borderColor = theme.primary}
                                onBlur={(e) => e.target.style.borderColor = theme.border}
                                value={joinCode}
                                onChange={(e) => setJoinCode(e.target.value)}
                                required
                                placeholder="CODE"
                            />
                        </div>
                    </div>

                    <button
                        disabled={loading || successMsg}
                        style={{
                            width: '100%',
                            padding: '1rem',
                            backgroundColor: theme.primary, // Sage Green
                            color: '#FFFFFF',
                            border: 'none',
                            borderRadius: '16px',
                            fontWeight: '700',
                            fontSize: '1.1rem',
                            cursor: (loading || successMsg) ? 'not-allowed' : 'pointer',
                            opacity: (loading || successMsg) ? 0.7 : 1,
                            transition: 'transform 0.1s',
                            boxShadow: '0 4px 12px rgba(143, 184, 162, 0.3)'
                        }}
                        onMouseEnter={(e) => !loading && (e.target.style.transform = 'translateY(-1px)')}
                        onMouseLeave={(e) => !loading && (e.target.style.transform = 'translateY(0)')}
                    >
                        {loading ? 'Joining...' : (successMsg ? 'Success!' : 'Join Class')}
                    </button>
                </form>
            </motion.div>
        </div>
    );
}
