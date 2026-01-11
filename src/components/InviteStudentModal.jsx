
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Mail, Send, Check } from 'lucide-react';
import { EnrollmentService } from '../services/enrollmentService';
import { useAuth } from '../contexts/AuthContext';

export default function InviteStudentModal({ isOpen, onClose, classroomId }) {
    const { currentUser } = useAuth();
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [successMsg, setSuccessMsg] = useState("");
    const [status, setStatus] = useState(""); // 'ACTIVE' or 'PENDING'

    if (!isOpen) return null;

    async function handleSubmit(e) {
        e.preventDefault();
        setLoading(true);
        setError("");
        setSuccessMsg("");
        setStatus("");

        try {
            // 1. Register pending invite in backend
            const result = await EnrollmentService.inviteStudentByEmail(classroomId, email, currentUser.uid);

            setStatus(result.status);

            // 2. Generate Invite Link
            const inviteLink = `${window.location.origin}/join/${classroomId}`;
            const subject = "Invitation to join classroom";
            const body = `Hello,\n\nYou have been invited to join a classroom on HackNova.\n\nClick the link below to join:\n${inviteLink}\n\nBest,\n${currentUser.name || 'Your Teacher'}`;

            // 3. Open Mail Client (Real Email)
            window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

            if (result.status === "ACTIVE") {
                setSuccessMsg(`Student added! Email client opened.`);
            } else {
                setSuccessMsg(`Invitation registered! Email client opened.`);
            }

            setEmail(""); // Clear input

            // Auto close after success
            setTimeout(() => {
                onClose();
                setSuccessMsg("");
                setStatus("");
            }, 3500);

        } catch (err) {
            console.error(err);
            setError(err.message || "Failed to invite student.");
        }
        setLoading(false);
    }

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            backdropFilter: 'blur(5px)'
        }}>
            <motion.div
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 50 }}
                className="card"
                style={{
                    width: '100%',
                    maxWidth: '500px',
                    margin: '1rem',
                    position: 'relative',
                    border: '1px solid var(--accent-primary)',
                    boxShadow: '0 0 25px rgba(99, 102, 241, 0.15)'
                }}
            >
                <button
                    onClick={onClose}
                    style={{
                        position: 'absolute',
                        top: '1rem',
                        right: '1rem',
                        background: 'transparent',
                        color: 'var(--text-secondary)'
                    }}
                >
                    <X size={24} />
                </button>

                <h2 className="page-title" style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>
                    Invite Students
                </h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                    This will send a real email with a join link to the student.
                </p>

                {error && <div className="error-message">{error}</div>}

                {successMsg && (
                    <div style={{
                        backgroundColor: status === 'ACTIVE' ? 'rgba(34, 197, 94, 0.1)' : 'rgba(234, 179, 8, 0.1)',
                        color: status === 'ACTIVE' ? 'var(--success)' : '#eab308',
                        padding: '1rem',
                        borderRadius: '0.5rem',
                        marginBottom: '1rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem'
                    }}>
                        <div style={{
                            background: status === 'ACTIVE' ? 'rgba(34, 197, 94, 0.2)' : 'rgba(234, 179, 8, 0.2)',
                            borderRadius: '50%',
                            padding: '4px'
                        }}>
                            <Check size={16} />
                        </div>
                        <div>
                            <div style={{ fontWeight: '600' }}>{status === 'ACTIVE' ? 'Added Successfully' : 'Invitation Registered'}</div>
                            <div style={{ fontSize: '0.875rem', opacity: 0.9 }}>{successMsg}</div>
                        </div>
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="input-group">
                        <label className="label">Student Email</label>
                        <div style={{ position: 'relative' }}>
                            <Mail size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                            <input
                                type="email"
                                className="input-field"
                                style={{ paddingLeft: '2.5rem' }}
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                placeholder="student@example.com"
                            />
                        </div>
                    </div>

                    <button
                        disabled={loading || successMsg}
                        className="btn btn-primary"
                        style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                    >
                        {loading ? 'Processing...' : (successMsg ? 'Sent' : <>Send Invitation <Send size={16} /></>)}
                    </button>
                    <div style={{ marginTop: '10px', fontSize: '0.8rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
                        (This relies on your default email client to send the mail)
                    </div>
                </form>
            </motion.div>
        </div>
    );
}
