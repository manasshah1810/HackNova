
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { EnrollmentService } from '../services/enrollmentService';
import { motion } from 'framer-motion';

export default function JoinClassroomPage() {
    const { classroomId } = useParams();
    const { currentUser } = useAuth();
    const navigate = useNavigate();
    const [status, setStatus] = useState('loading'); // loading, joining, success, error
    const [error, setError] = useState("");

    useEffect(() => {
        // If no user, redirect to signup but keep reference to return
        // Ideally, we pass ?redirect=/join/xyz. 
        // For simplicity, we assume the user will login and then click the link again 
        // OR we can store in sessionStorage.
        if (!currentUser) return;

        // If user is TEACHER, they can't join.
        if (currentUser.role === 'TEACHER') {
            setError("Teachers cannot join classrooms as students.");
            setStatus('error');
            return;
        }

        joinClass();
    }, [currentUser, classroomId]);

    async function joinClass() {
        if (!classroomId) return;
        setStatus('joining');
        try {
            await EnrollmentService.joinClassroomById(classroomId, currentUser);
            setStatus('success');
            // Redirect after delay
            setTimeout(() => {
                navigate('/');
            }, 2000);
        } catch (err) {
            console.error(err);
            setError(err.message || "Failed to join classroom.");
            setStatus('error');
        }
    }

    if (!currentUser) {
        // Store redirect for after login
        sessionStorage.setItem('redirectAfterLogin', `/join/${classroomId}`);
        return <Navigate to="/login" replace />;
    }

    return (
        <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100vh',
            background: 'var(--bg-primary)',
            color: 'var(--text-primary)'
        }}>
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="card"
                style={{ padding: '2rem', textAlign: 'center', maxWidth: '400px' }}
            >
                {status === 'joining' && <div>Joining classroom...</div>}

                {status === 'success' && (
                    <div style={{ color: 'var(--success)' }}>
                        <h2>Successfully Joined!</h2>
                        <p>Redirecting to dashboard...</p>
                    </div>
                )}

                {status === 'error' && (
                    <div style={{ color: 'var(--error)' }}>
                        <h2>Error</h2>
                        <p>{error}</p>
                        <button onClick={() => navigate('/')} className="btn btn-secondary" style={{ marginTop: '1rem' }}>
                            Go to Dashboard
                        </button>
                    </div>
                )}
            </motion.div>
        </div>
    );
}
