import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ClassroomService } from '../services/classroomService';
import { MaterialService } from '../services/materialService';
import { SubmissionService } from '../services/submissionService';
import { AssignmentService } from '../services/assignmentService';
import UploadMaterialModal from '../components/UploadMaterialModal';
import CreateAssignmentModal from '../components/CreateAssignmentModal';
import { motion, AnimatePresence } from 'framer-motion';
import ChatInterface from '../components/ChatInterface';
import MindMapModal from '../components/MindMapModal';
import { ArrowLeft, Plus, FileText, Download, Clock, Mic, PlayCircle, X, MessageSquare, Bot, ClipboardList, Network } from 'lucide-react';
import useTTS from '../hooks/useTTS';
import useVoiceClassroom from '../hooks/useVoiceClassroom'; // New Import
import './ClassroomPage.css'; // Theme Overrides

export default function ClassroomPage() {
    const { id } = useParams();
    const { currentUser } = useAuth();
    const navigate = useNavigate();

    const [activeTab, setActiveTab] = useState('MATERIALS'); // MATERIALS | ASSIGNMENTS
    const [assignments, setAssignments] = useState([]);

    const [classroom, setClassroom] = useState(null);
    const [loading, setLoading] = useState(true);
    const [materials, setMaterials] = useState([]);
    const [mySubmissions, setMySubmissions] = useState([]);

    // Voice Assistive
    useVoiceClassroom(currentUser, materials, assignments, id, (material) => {
        if (material.processingStatus?.textExtracted) {
            setSelectedMaterial(material);
            setIsReadingModalOpen(true);
            toggleSpeech(material.extractedText);
        } else {
            toggleSpeech(`Sorry, this file is not yet processed for reading. Opening document view.`);
            window.open(material.driveViewLink, '_blank');
        }
    });

    // Modals & UI State
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [isAssignmentModalOpen, setIsAssignmentModalOpen] = useState(false);
    const [isReadingModalOpen, setIsReadingModalOpen] = useState(false);
    const [selectedMaterial, setSelectedMaterial] = useState(null);
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [isMindMapOpen, setIsMindMapOpen] = useState(false);

    // TTS
    const { speak, cancel: stopSpeech, isSpeaking } = useTTS();
    const toggleSpeech = (text) => {
        if (isSpeaking) {
            stopSpeech();
        } else {
            speak(text);
        }
    };

    useEffect(() => {
        if (id) fetchClassroomData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    async function fetchClassroomData() {
        setLoading(true);
        try {
            const classData = await ClassroomService.getClassroomById(id);
            if (!classData) {
                // Let UI handle not-found
                setClassroom(null);
                setLoading(false);
                return;
            }
            setClassroom(classData);

            // Fetch based on Role
            const isTeacherRole = currentUser.role === 'TEACHER' && classData.teacherId === currentUser.uid;

            // Parallel Fetch with Safe Fallbacks
            const [mats, assigns, mySubs] = await Promise.all([
                MaterialService.getClassroomMaterials(id).catch(err => { console.error(err); return []; }),
                isTeacherRole
                    ? AssignmentService.getClassroomAssignments(id).catch(err => { console.error(err); return []; })
                    : AssignmentService.getStudentAssignments(id).catch(err => { console.error(err); return []; }),
                !isTeacherRole
                    ? SubmissionService.getUserClassroomSubmissions(id, currentUser.uid).catch(err => { console.error(err); return []; })
                    : Promise.resolve([])
            ]);

            // Ensure Arrays
            setMaterials(Array.isArray(mats) ? mats : []);
            setAssignments(Array.isArray(assigns) ? assigns : []);
            setMySubmissions(Array.isArray(mySubs) ? mySubs : []);

            // Sort Materials
            if (Array.isArray(mats)) {
                mats.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
                setMaterials([...mats]);
            }

        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }

    // ... checks ...

    const handlePublish = async (aId) => {
        if (!window.confirm("Publish this assignment for all students?")) return;
        await AssignmentService.publishAssignment(aId);
        fetchClassroomData();
    };

    const handleClose = async (aId) => {
        if (!window.confirm("Close this assignment? Students won't be able to submit.")) return;
        await AssignmentService.closeAssignment(aId);
        fetchClassroomData();
    };

    // ...

    // --- THEME CONSTANTS (Mapped to CSS Variables for JS usage where needed) ---
    const THEME = {
        primary: '#F2C572', // Amber
        secondary: '#E58B7B', // Coral
        success: '#8FB8A2', // Sage
        info: '#9BBBD4', // Blue
        text: '#2F2F2F',
        muted: '#7A7A7A'
    };

    if (loading) return (
        <div className="classroom-theme" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
            <div style={{ color: THEME.muted }}>Loading Classroom...</div>
        </div>
    );

    if (!classroom) return (
        <div className="classroom-theme" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
            <div style={{ color: THEME.secondary, fontWeight: 'bold' }}>Classroom not found</div>
        </div>
    );

    const isTeacher = currentUser.role === 'TEACHER' && classroom.teacherId === currentUser.uid;

    return (
        <div className="classroom-theme">
            <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
                {/* Header */}
                <div style={{ marginBottom: '2.5rem' }}>
                    <button
                        onClick={() => navigate('/')}
                        style={{
                            background: 'transparent', border: 'none',
                            color: THEME.muted, display: 'flex', alignItems: 'center', gap: '8px',
                            cursor: 'pointer', marginBottom: '1.5rem', fontWeight: 500
                        }}
                    >
                        <ArrowLeft size={18} /> Back to Dashboard
                    </button>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                        <div>
                            <h1 style={{
                                fontSize: '2.5rem', marginBottom: '0.5rem',
                                color: THEME.text, letterSpacing: '-0.02em'
                            }}>
                                {classroom.name}
                            </h1>
                            <p style={{ color: THEME.muted, fontSize: '1.1rem' }}>{classroom.subject}</p>
                        </div>
                        {isTeacher && (
                            <div style={{ display: 'flex', gap: '1rem' }}>
                                <button
                                    onClick={() => setIsUploadModalOpen(true)}
                                    className="btn btn-secondary"
                                    style={{ padding: '0.75rem 1.25rem' }}
                                >
                                    <Plus size={18} style={{ marginRight: '8px' }} /> Upload Material
                                </button>
                                <button
                                    onClick={() => setIsAssignmentModalOpen(true)}
                                    className="btn btn-primary"
                                    style={{ padding: '0.75rem 1.25rem' }}
                                >
                                    <ClipboardList size={18} style={{ marginRight: '8px' }} /> Create Assignment
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Content Tabs */}
                <div className="classroom-tabs">
                    <div
                        onClick={() => setActiveTab('MATERIALS')}
                        className={`classroom-tab ${activeTab === 'MATERIALS' ? 'active' : ''}`}
                    >
                        Study Materials
                    </div>
                    <div
                        onClick={() => setActiveTab('ASSIGNMENTS')}
                        className={`classroom-tab ${activeTab === 'ASSIGNMENTS' ? 'active' : ''}`}
                    >
                        Assignments
                    </div>
                    <div className="classroom-tab" style={{ cursor: 'not-allowed', opacity: 0.5 }}>People</div>
                </div>

                {/* View: MATERIALS */}
                {activeTab === 'MATERIALS' && (
                    materials.length === 0 ? (
                        <div style={{
                            padding: '4rem', textAlign: 'center',
                            background: 'var(--cp-bg-secondary)', borderRadius: '1rem',
                            color: THEME.muted
                        }}>
                            <FileText size={48} style={{ opacity: 0.3, marginBottom: '1rem', color: THEME.secondary }} />
                            <p>No study materials uploaded yet.</p>
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gap: '1.25rem' }}>
                            <AnimatePresence>
                                {materials.map(material => (
                                    <motion.div
                                        key={material.id}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="card"
                                        style={{ display: 'flex', alignItems: 'center', padding: '1.5rem', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}
                                    >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                                            <div className="material-icon-wrapper" style={{
                                                background: material.fileType === 'AUDIO' ? 'var(--cp-accent-info-light)' : 'var(--cp-accent-primary-light)',
                                                color: material.fileType === 'AUDIO' ? 'var(--cp-accent-info)' : 'var(--cp-accent-primary-dark)',
                                            }}>
                                                {material.fileType === 'AUDIO' ? <Mic size={24} /> : <FileText size={24} />}
                                            </div>
                                            <div>
                                                <h3 style={{ fontSize: '1.1rem', marginBottom: '0.25rem', color: THEME.text }}>{material.title}</h3>
                                                <div style={{ display: 'flex', gap: '1rem', fontSize: '0.85rem', color: THEME.muted }}>
                                                    <span>{new Date(material.createdAt?.seconds * 1000).toLocaleDateString()}</span>
                                                    <span style={{
                                                        display: 'flex', alignItems: 'center', gap: '4px',
                                                        color: material.processingStatus?.textExtracted ? THEME.success : '#C89B43'
                                                    }}>
                                                        {material.processingStatus?.textExtracted ? <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>✓ Processed</span> : "Processing..."}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                                            <a
                                                href={material.driveViewLink}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="btn btn-secondary"
                                                style={{ fontSize: '0.9rem', padding: '0.5rem 1rem' }}
                                            >
                                                <PlayCircle size={16} style={{ marginRight: '6px' }} /> View
                                            </a>
                                            <a
                                                href={material.driveDownloadLink || material.driveViewLink}
                                                download
                                                target="_blank"
                                                rel="noreferrer"
                                                className="btn btn-secondary"
                                                style={{ fontSize: '0.9rem', padding: '0.5rem 1rem' }}
                                            >
                                                <Download size={16} style={{ marginRight: '6px' }} /> Download
                                            </a>
                                            {material.processingStatus?.textExtracted && (
                                                <>
                                                    <button
                                                        onClick={() => { setSelectedMaterial(material); setIsReadingModalOpen(true); }}
                                                        className="btn btn-secondary"
                                                        style={{
                                                            fontSize: '0.9rem', padding: '0.5rem 1rem',
                                                            borderColor: THEME.primary, color: THEME.text
                                                        }}
                                                    >
                                                        <FileText size={16} style={{ marginRight: '6px', color: THEME.primary }} /> Read
                                                    </button>
                                                    <button
                                                        onClick={() => navigate(`/material/view/${material.id}`)}
                                                        className="btn btn-secondary"
                                                        style={{
                                                            fontSize: '0.9rem', padding: '0.5rem 1rem',
                                                            background: 'var(--cp-accent-secondary-light)', border: 'none', color: '#B95C4C'
                                                        }}
                                                    >
                                                        <Bot size={16} style={{ marginRight: '6px' }} /> Ask AI
                                                    </button>
                                                    <button
                                                        onClick={() => { setSelectedMaterial(material); setIsMindMapOpen(true); }}
                                                        className="btn btn-secondary"
                                                        style={{
                                                            fontSize: '0.9rem', padding: '0.5rem 1rem',
                                                            background: 'var(--cp-accent-info-light)', border: 'none', color: THEME.info
                                                        }}
                                                    >
                                                        <Network size={16} style={{ marginRight: '6px' }} /> Mind Map
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        </div>
                    )
                )}

                {/* View: ASSIGNMENTS */}
                {activeTab === 'ASSIGNMENTS' && (
                    assignments.length === 0 ? (
                        <div style={{
                            padding: '4rem', textAlign: 'center',
                            background: 'var(--cp-bg-secondary)', borderRadius: '1rem',
                            color: THEME.muted
                        }}>
                            <ClipboardList size={48} style={{ opacity: 0.3, marginBottom: '1rem', color: THEME.primary }} />
                            <p>No assignments found.</p>
                            {isTeacher && <p>Create one to get started.</p>}
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gap: '1.25rem' }}>
                            {assignments.map(assign => (
                                <motion.div key={assign.id} className="card" style={{ padding: '1.75rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                                        <div style={{ flex: 1 }}>
                                            <h3 style={{
                                                fontSize: '1.25rem', marginBottom: '0.5rem',
                                                display: 'flex', alignItems: 'center', gap: '12px', color: THEME.text
                                            }}>
                                                {assign.title}
                                                {/* Status Badge */}
                                                <span className="tag" style={{
                                                    background: assign.status === 'PUBLISHED' ? 'var(--cp-accent-success-light)' : assign.status === 'CLOSED' ? 'var(--cp-accent-secondary-light)' : 'var(--cp-accent-primary-light)',
                                                    color: assign.status === 'PUBLISHED' ? THEME.success : assign.status === 'CLOSED' ? THEME.secondary : '#C89B43'
                                                }}>
                                                    {assign.status}
                                                </span>
                                            </h3>
                                            <p style={{ color: THEME.textSecondary, marginBottom: '0.75rem', fontSize: '1rem', lineHeight: '1.5' }}>{assign.description}</p>
                                            <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.9rem', color: THEME.muted }}>
                                                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                    <strong style={{ color: THEME.text }}>Marks:</strong> {assign.totalMarks}
                                                </span>
                                                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                    Since: {new Date(assign.createdAt?.seconds * 1000).toLocaleDateString()}
                                                </span>
                                                {assign.dueDate && (
                                                    <span style={{ color: THEME.secondary, fontWeight: 500, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                        Due: {new Date(assign.dueDate.seconds ? assign.dueDate.seconds * 1000 : assign.dueDate).toLocaleString()}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Controls */}
                                        <div style={{ display: 'flex', gap: '0.75rem' }}>
                                            {isTeacher ? (
                                                <>
                                                    {assign.status === 'DRAFT' && (
                                                        <button onClick={() => handlePublish(assign.id)} className="btn btn-primary" style={{ fontSize: '0.9rem' }}>Publish</button>
                                                    )}
                                                    {(assign.status === 'PUBLISHED' || assign.status === 'CLOSED') && (
                                                        <>
                                                            {assign.status === 'PUBLISHED' && (
                                                                <button onClick={() => handleClose(assign.id)} className="btn btn-secondary" style={{ fontSize: '0.9rem', color: THEME.secondary, borderColor: 'var(--cp-accent-secondary-light)' }}>Close</button>
                                                            )}
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    navigate(`/classroom/${classroom.id}/assignment/${assign.id}/review`);
                                                                }}
                                                                className="btn btn-secondary"
                                                                style={{ fontSize: '0.9rem' }}
                                                            >
                                                                Review Submissions
                                                            </button>
                                                        </>
                                                    )}
                                                </>
                                            ) : (
                                                (() => {
                                                    const userSub = mySubmissions.find(s => s.assignmentId === assign.id);

                                                    if (userSub) {
                                                        return (
                                                            <div style={{ textAlign: 'right' }}>
                                                                <div className="tag" style={{
                                                                    background: 'var(--cp-accent-success-light)',
                                                                    color: THEME.success,
                                                                    marginBottom: userSub.status === 'GRADED' ? '6px' : '0',
                                                                    display: 'inline-block'
                                                                }}>
                                                                    Submitted
                                                                </div>
                                                                {userSub.status === 'GRADED' && (
                                                                    <div style={{ fontSize: '0.9rem', color: THEME.text }}>
                                                                        Score: <b style={{ color: THEME.primary }}>{userSub.score}</b> <span style={{ color: THEME.muted, fontSize: '0.8rem' }}>/ {assign.totalMarks}</span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        );
                                                    }

                                                    return (
                                                        <div>
                                                            {assign.status === 'PUBLISHED' ? (
                                                                <button
                                                                    onClick={() => navigate(`/classroom/${classroom.id}/assignment/${assign.id}`)}
                                                                    className="btn btn-primary"
                                                                >
                                                                    Start Assignment
                                                                </button>
                                                            ) : (
                                                                <button className="btn btn-secondary" disabled style={{ opacity: 0.6, cursor: 'not-allowed' }}>Closed</button>
                                                            )}
                                                        </div>
                                                    );
                                                })()
                                            )}
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    )
                )}

                {/* Teacher Modals */}
                {isTeacher && (
                    <UploadMaterialModal
                        isOpen={isUploadModalOpen}
                        onClose={() => setIsUploadModalOpen(false)}
                        classroom={classroom}
                        currentUser={currentUser}
                        onUploadSuccess={fetchClassroomData}
                    />
                )}

                {isTeacher && (
                    <CreateAssignmentModal
                        isOpen={isAssignmentModalOpen}
                        onClose={() => setIsAssignmentModalOpen(false)}
                        classroomId={classroom.id}
                        teacherId={currentUser.uid}
                        onSuccess={() => {
                            fetchClassroomData();
                        }}
                    />
                )}

                {/* Reading Modal */}
                {isReadingModalOpen && selectedMaterial && (
                    <div style={{
                        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                        zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }} className="reading-modal-overlay">
                        <motion.div
                            initial={{ opacity: 0, y: 50 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="card"
                            style={{
                                width: '90%', maxWidth: '800px', height: '85vh',
                                display: 'flex', flexDirection: 'column', padding: 0, overflow: 'hidden',
                                background: '#FFFFFF', boxShadow: '0 20px 50px rgba(0,0,0,0.1)'
                            }}
                        >
                            {/* Modal Header */}
                            <div style={{
                                padding: '1.5rem', borderBottom: '1px solid var(--cp-border)',
                                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                background: 'var(--cp-bg-tertiary)'
                            }}>
                                <div>
                                    <h2 style={{ fontSize: '1.25rem', marginBottom: '0.25rem', color: THEME.text }}>{selectedMaterial.title}</h2>
                                    <p style={{ fontSize: '0.9rem', color: THEME.muted }}>Distraction-Free Reader</p>
                                </div>

                                <div style={{ display: 'flex', gap: '10px' }}>
                                    {/* TTS Controls */}
                                    {selectedMaterial.extractedText && (
                                        <button
                                            onClick={() => toggleSpeech(selectedMaterial.extractedText)}
                                            className="btn"
                                            style={{
                                                background: isSpeaking ? THEME.secondary : THEME.primary,
                                                color: isSpeaking ? '#fff' : THEME.text,
                                                display: 'flex', gap: '6px', alignItems: 'center', padding: '0.5rem 1rem'
                                            }}
                                        >
                                            {isSpeaking ? <><X size={18} /> Stop</> : <><Mic size={18} /> Read</>}
                                        </button>
                                    )}

                                    <button
                                        onClick={() => {
                                            stopSpeech();
                                            setIsReadingModalOpen(false);
                                        }}
                                        style={{ background: 'transparent', border: 'none', color: THEME.muted, cursor: 'pointer' }}
                                    >
                                        <X size={24} />
                                    </button>
                                </div>
                            </div>

                            {/* Modal Body */}
                            <div style={{
                                padding: '3rem', overflowY: 'auto', flex: 1,
                                lineHeight: '1.8', fontSize: '1.15rem', whiteSpace: 'pre-wrap',
                                color: THEME.textPrimary, fontFamily: 'Georgia, serif' // Serif for better reading ease sometimes, or stick to sans.
                            }}>
                                {isSpeaking && (
                                    <div style={{
                                        marginBottom: '1.5rem', padding: '1rem',
                                        background: 'var(--cp-accent-primary-light)',
                                        borderLeft: `4px solid ${THEME.primary}`,
                                        display: 'flex', alignItems: 'center', gap: '10px',
                                        borderRadius: '4px', color: THEME.text
                                    }}>
                                        <div style={{
                                            width: '10px', height: '10px', background: THEME.primary,
                                            borderRadius: '50%'
                                        }}></div>
                                        <span style={{ fontWeight: '600' }}>Reading aloud...</span>
                                    </div>
                                )}
                                {selectedMaterial.extractedText || <span style={{ color: THEME.muted, fontStyle: 'italic' }}>Text content is currently unavailable.</span>}
                            </div>
                        </motion.div>
                    </div>
                )}

                <MindMapModal
                    isOpen={isMindMapOpen}
                    onClose={() => setIsMindMapOpen(false)}
                    contextText={selectedMaterial?.extractedText}
                    title={selectedMaterial?.title}
                />

                {/* Chat Drawer */}
                {isChatOpen && selectedMaterial && (
                    <div style={{
                        position: 'fixed', bottom: '2rem', right: '2rem',
                        width: '400px', height: '600px',
                        zIndex: 1300,
                        boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
                        borderRadius: '1rem',
                        overflow: 'hidden',
                        display: 'flex', flexDirection: 'column'
                    }}>
                        <ChatInterface
                            material={selectedMaterial}
                            currentUser={currentUser}
                            onClose={() => setIsChatOpen(false)}
                        />
                    </div>
                )}
            </div>
        </div>
    );
}
