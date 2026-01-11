
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, User, CheckCircle, Clock } from 'lucide-react';
import { EnrollmentService } from '../services/enrollmentService';

export default function ClassroomStudentsModal({ isOpen, onClose, classroomId }) {
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (isOpen && classroomId) {
            loadStudents();
        }
    }, [isOpen, classroomId]);

    async function loadStudents() {
        setLoading(true);
        try {
            const data = await EnrollmentService.getClassroomStudents(classroomId);
            setStudents(data);
        } catch (error) {
            console.error("Failed to load students", error);
        } finally {
            setLoading(false);
        }
    }

    if (!isOpen) return null;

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
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="card"
                style={{
                    width: '100%',
                    maxWidth: '600px',
                    height: '80vh',
                    margin: '1rem',
                    position: 'relative',
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    flexDirection: 'column',
                    padding: 0,
                    overflow: 'hidden'
                }}
            >
                {/* Header */}
                <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h2 className="page-title" style={{ fontSize: '1.25rem', margin: 0 }}>Class Students</h2>
                    <button
                        onClick={onClose}
                        style={{ background: 'transparent', color: 'var(--text-secondary)' }}
                    >
                        <X size={24} />
                    </button>
                </div>

                {/* Content */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem' }}>
                    {loading ? (
                        <div style={{ textAlign: 'center', color: 'var(--text-secondary)', marginTop: '2rem' }}>Loading students...</div>
                    ) : students.length === 0 ? (
                        <div style={{ textAlign: 'center', color: 'var(--text-secondary)', marginTop: '2rem' }}>
                            <p>No students have joined this class yet.</p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {students.map(student => (
                                <div key={student.id} style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    padding: '1rem',
                                    background: 'var(--bg-secondary)',
                                    borderRadius: '0.5rem',
                                    border: '1px solid var(--border-color)'
                                }}>
                                    <div style={{
                                        width: '40px',
                                        height: '40px',
                                        borderRadius: '50%',
                                        background: 'var(--bg-primary)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        marginRight: '1rem',
                                        color: 'var(--text-secondary)'
                                    }}>
                                        <User size={20} />
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
                                            {student.studentName || 'Pending User'}
                                        </div>
                                        <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                                            {student.studentEmail}
                                        </div>
                                    </div>
                                    <div style={{ textAlign: 'right' }}>
                                        {student.status === 'ACTIVE' ? (
                                            <div style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '6px',
                                                color: 'var(--success)',
                                                fontSize: '0.75rem',
                                                fontWeight: '600',
                                                background: 'rgba(34, 197, 94, 0.1)',
                                                padding: '4px 8px',
                                                borderRadius: '999px'
                                            }}>
                                                <CheckCircle size={12} /> Active
                                            </div>
                                        ) : (
                                            <div style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '6px',
                                                color: '#eab308',
                                                fontSize: '0.75rem',
                                                fontWeight: '600',
                                                background: 'rgba(234, 179, 8, 0.1)',
                                                padding: '4px 8px',
                                                borderRadius: '999px'
                                            }}>
                                                <Clock size={12} /> Pending
                                            </div>
                                        )}
                                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                                            via {student.enrollmentMethod === 'CODE' ? 'Join Code' : 'Email Invite'}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </motion.div>
        </div>
    );
}
