
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Book, Type, FileText } from 'lucide-react';
import { ClassroomService } from '../services/classroomService';
import { useAuth } from '../contexts/AuthContext';

export default function CreateClassroomModal({ isOpen, onClose, onClassCreated }) {
    const { currentUser } = useAuth();
    const [name, setName] = useState("");
    const [subject, setSubject] = useState("");
    const [description, setDescription] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [createdClass, setCreatedClass] = useState(null); // Updated state

    if (!isOpen) return null;

    async function handleSubmit(e) {
        e.preventDefault();
        setLoading(true);
        setError("");

        try {
            // Pass currentUser to the service for role validation
            const newClass = await ClassroomService.createClassroom({
                name,
                subject,
                description
            }, currentUser);

            setCreatedClass(newClass); // Store created class to show code
            onClassCreated(); // callback to refresh list (in background)

            // Clear form for next time (though we stay on success screen for now)
            setName("");
            setSubject("");
            setDescription("");
        } catch (err) {
            console.error(err);
            setError(err.message || "Failed to create classroom. Please try again.");
        }
        setLoading(false);
    }

    function handleClose() {
        setCreatedClass(null);
        onClose();
    }

    const theme = {
        bg: '#FFFFFF',
        textMain: '#2F2F2F',
        textBody: '#4A4A4A',
        textMuted: '#7A7A7A',
        border: '#E3E5DF',
        inputBg: '#FAFAF7',
        primary: '#F2C572', // Main Yellow
        primaryHover: '#C89B43', // Dark Yellow
        accentBg: '#FFF2D6', // Light Yellow
        errorBg: '#F9E0DB',
        errorText: '#B95C4C',
        successBg: '#DCEBE3',
        successText: '#5F8F77',
        codeBg: '#FAFAF7',
        codeText: '#2D3748'
    };

    // ... (rest of render logic remains same, but styles update below)

    // Using this block to target the INPUT STYLES specifically to remove bold:
    // Searching for fontWeight: '600' or '700' in inputs and labels and changing to '500' or 'normal'.

    // NOTE: Since I am replacing the theme definition and I can't easily target multiple lines with replace, 
    // I will target the separate chunks for Theme and then the Input Styles if needed, 
    // but actually, I will just REPLACE THE THEME OBJECT first.
    // AND THEN separately replace the fontWeight in the inputs.

    // Let's do theme first.


    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(255, 255, 255, 0.8)',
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
                className="create-modal-card"
                style={{
                    width: '100%',
                    maxWidth: '480px',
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
                    onClick={handleClose}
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

                {createdClass ? (
                    <div style={{ textAlign: 'center' }}>
                        <div style={{
                            width: '64px',
                            height: '64px',
                            borderRadius: '50%',
                            backgroundColor: theme.successBg,
                            color: theme.successText,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            margin: '0 auto 1.5rem auto'
                        }}>
                            <Book size={32} />
                        </div>
                        <h2 style={{ fontSize: '1.75rem', marginBottom: '0.5rem', fontWeight: '800', color: theme.textMain }}>Classroom Created!</h2>
                        <p style={{ color: theme.textBody, marginBottom: '2rem', fontSize: '0.95rem' }}>
                            Your new classroom <strong>{createdClass.name}</strong> is ready.
                        </p>

                        <div style={{
                            background: theme.codeBg,
                            border: `2px dashed ${theme.primary}`,
                            borderRadius: '16px',
                            padding: '1.5rem',
                            marginBottom: '2rem',
                            cursor: 'pointer',
                            position: 'relative',
                            transition: 'background-color 0.2s'
                        }}
                            onClick={() => {
                                navigator.clipboard.writeText(createdClass.joinCode);
                                alert("Code copied to clipboard!");
                            }}
                            title="Click to Copy"
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = theme.accentBg}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = theme.codeBg}
                        >
                            <p style={{ textTransform: 'uppercase', fontSize: '0.8rem', color: theme.textMuted, marginBottom: '0.5rem', fontWeight: '700', letterSpacing: '1px' }}>
                                Class Join Code
                            </p>
                            <div style={{ fontSize: '2.5rem', fontWeight: '800', fontFamily: 'monospace', letterSpacing: '4px', color: theme.textMain }}>
                                {createdClass.joinCode}
                            </div>
                            <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: theme.primary, fontWeight: '600' }}>
                                (Click to Copy)
                            </div>
                        </div>

                        <p style={{ fontSize: '0.9rem', color: theme.textMuted, marginBottom: '1.5rem' }}>
                            Share this code with your students so they can join your class.
                        </p>

                        <button
                            onClick={handleClose}
                            style={{
                                width: '100%',
                                padding: '1rem',
                                backgroundColor: theme.primary,
                                color: '#FFFFFF',
                                border: 'none',
                                borderRadius: '16px',
                                fontWeight: '700',
                                fontSize: '1.1rem',
                                cursor: 'pointer',
                                boxShadow: '0 4px 12px rgba(143, 184, 162, 0.3)'
                            }}
                        >
                            Done
                        </button>
                    </div>
                ) : (
                    <>
                        <h2 style={{ fontSize: '1.75rem', marginBottom: '1.5rem', fontWeight: '800', textAlign: 'center', color: theme.textMain }}>Create New Class</h2>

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

                        <form onSubmit={handleSubmit}>
                            <div style={{ marginBottom: '1.25rem' }}>
                                <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '500', marginBottom: '0.5rem', color: theme.textMain }}>Class Name</label>
                                <div style={{ position: 'relative' }}>
                                    <Book size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: theme.textMuted }} />
                                    <input
                                        type="text"
                                        style={{
                                            width: '100%',
                                            padding: '0.875rem 1rem 0.875rem 3rem',
                                            backgroundColor: theme.inputBg,
                                            border: `2px solid ${theme.border}`,
                                            borderRadius: '12px',
                                            fontSize: '1rem',
                                            color: theme.textMain,
                                            fontWeight: '500',
                                            outline: 'none',
                                            transition: 'border-color 0.2s'
                                        }}
                                        onFocus={(e) => e.target.style.borderColor = theme.primary}
                                        onBlur={(e) => e.target.style.borderColor = theme.border}
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        required
                                        placeholder="Ex. Introduction to Physics"
                                    />
                                </div>
                            </div>

                            <div style={{ marginBottom: '1.25rem' }}>
                                <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '500', marginBottom: '0.5rem', color: theme.textMain }}>Subject</label>
                                <div style={{ position: 'relative' }}>
                                    <Type size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: theme.textMuted }} />
                                    <input
                                        type="text"
                                        style={{
                                            width: '100%',
                                            padding: '0.875rem 1rem 0.875rem 3rem',
                                            backgroundColor: theme.inputBg,
                                            border: `2px solid ${theme.border}`,
                                            borderRadius: '12px',
                                            fontSize: '1rem',
                                            color: theme.textMain,
                                            fontWeight: '500',
                                            outline: 'none',
                                            transition: 'border-color 0.2s'
                                        }}
                                        onFocus={(e) => e.target.style.borderColor = theme.primary}
                                        onBlur={(e) => e.target.style.borderColor = theme.border}
                                        value={subject}
                                        onChange={(e) => setSubject(e.target.value)}
                                        required
                                        placeholder="Ex. Science"
                                    />
                                </div>
                            </div>

                            <div style={{ marginBottom: '1.5rem' }}>
                                <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '500', marginBottom: '0.5rem', color: theme.textMain }}>Description (Optional)</label>
                                <div style={{ position: 'relative' }}>
                                    <FileText size={18} style={{ position: 'absolute', left: '16px', top: '1rem', color: theme.textMuted }} />
                                    <textarea
                                        style={{
                                            width: '100%',
                                            padding: '0.875rem 1rem 0.875rem 3rem',
                                            backgroundColor: theme.inputBg,
                                            border: `2px solid ${theme.border}`,
                                            borderRadius: '12px',
                                            fontSize: '1rem',
                                            color: theme.textMain,
                                            fontWeight: '500',
                                            outline: 'none',
                                            minHeight: '100px',
                                            resize: 'vertical',
                                            transition: 'border-color 0.2s',
                                            fontFamily: 'inherit'
                                        }}
                                        onFocus={(e) => e.target.style.borderColor = theme.primary}
                                        onBlur={(e) => e.target.style.borderColor = theme.border}
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                        placeholder="Briefly describe what this class is about..."
                                    />
                                </div>
                            </div>

                            <button
                                disabled={loading}
                                style={{
                                    width: '100%',
                                    padding: '1rem',
                                    backgroundColor: theme.primary,
                                    color: '#FFFFFF',
                                    border: 'none',
                                    borderRadius: '16px',
                                    fontWeight: '700',
                                    fontSize: '1.1rem',
                                    cursor: loading ? 'not-allowed' : 'pointer',
                                    opacity: loading ? 0.7 : 1,
                                    boxShadow: '0 4px 12px rgba(143, 184, 162, 0.3)',
                                    transition: 'transform 0.1s'
                                }}
                                onMouseEnter={(e) => !loading && (e.target.style.transform = 'translateY(-1px)')}
                                onMouseLeave={(e) => !loading && (e.target.style.transform = 'translateY(0)')}
                            >
                                {loading ? 'Creating...' : 'Create Classroom'}
                            </button>
                        </form>
                    </>
                )}
            </motion.div>
        </div>
    );
}
