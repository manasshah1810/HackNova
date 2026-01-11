import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { AssignmentService } from '../services/assignmentService';
import { QuestionService } from '../services/questionService';
import MCQQuestion from '../components/assignment/MCQQuestion';
import WrittenAssignmentInterface from '../components/assignment/WrittenAssignmentInterface';
import { ArrowLeft, Save, Send, Clock, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import useTTS from '../hooks/useTTS';
import useVoiceMCQ from '../hooks/useVoiceMCQ';

import { SubmissionService } from '../services/submissionService';

export default function TakeAssignmentPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { currentUser } = useAuth();
    const { speak } = useTTS();

    const [assignment, setAssignment] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [answers, setAnswers] = useState({}); // { questionId: selectedIndex }
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
    const [hasSubmitted, setHasSubmitted] = useState(false);

    // Fetch Data
    useEffect(() => {
        async function loadData() {
            setLoading(true);
            try {
                // 0. Check if already submitted
                const existingSub = await SubmissionService.getStudentSubmission(id, currentUser.uid);
                if (existingSub) {
                    setHasSubmitted(true);
                    setLoading(false);
                    return;
                }

                // 1. Get Assignment
                const assign = await AssignmentService.getAssignmentById(id);
                if (!assign) throw new Error("Assignment not found");

                if (assign.status !== 'PUBLISHED') {
                    setError("This assignment is not currently open.");
                    setLoading(false);
                    return;
                }
                setAssignment(assign);

                // 2. Get Questions (Only for MCQ)
                if (assign.type !== 'WRITTEN') {
                    const qs = await QuestionService.getAssignmentQuestions(id);
                    setQuestions(qs);
                }

                // 3. Load Saved Draft (Local Storage for robustness)
                if (assign.type !== 'WRITTEN') {
                    const savedAnswers = localStorage.getItem(`assignment_${id}_uid_${currentUser.uid}`);
                    if (savedAnswers) {
                        setAnswers(JSON.parse(savedAnswers));
                    }
                }

            } catch (e) {
                console.error(e);
                setError(e.message);
            } finally {
                if (!hasSubmitted) setLoading(false);
            }
        }
        loadData();
    }, [id, currentUser.uid, hasSubmitted]);

    // Save Progress Locally on Change
    const handleAnswerChange = (questionId, optionIndex) => {
        setAnswers(prev => {
            const newAnswers = { ...prev, [questionId]: optionIndex };
            localStorage.setItem(`assignment_${id}_uid_${currentUser.uid}`, JSON.stringify(newAnswers));
            return newAnswers;
        });
    };

    // Global Keyboard Navigation (MCQ Only)
    useEffect(() => {
        if (!assignment || assignment.type === 'WRITTEN') return;

        const handleKeyDown = (e) => {
            // Only handle if questions are loaded
            if (questions.length === 0) return;

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveQuestionIndex(prev => Math.min(prev + 1, questions.length - 1));
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveQuestionIndex(prev => Math.max(prev - 1, 0));
            } else if (['1', '2', '3', '4'].includes(e.key)) {
                // Numeric Input Handling (MCQ)
                e.preventDefault();
                const optionIndex = parseInt(e.key);
                const activeQ = questions[activeQuestionIndex];

                if (activeQ) {
                    const optionExists = activeQ.options.some(o => o.index === optionIndex);
                    if (optionExists) {
                        handleAnswerChange(activeQ.id, optionIndex);
                        speak(`Option ${optionIndex} selected.`);
                    }
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [questions, activeQuestionIndex, answers, speak, assignment]);

    // Auto-Scroll to Active Question (MCQ Only)
    useEffect(() => {
        if (assignment && assignment.type !== 'WRITTEN' && questions.length > 0) {
            const activeQ = questions[activeQuestionIndex];
            if (activeQ) {
                const el = document.getElementById(`question-${activeQ.id}`);
                if (el) {
                    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            }
        }
    }, [activeQuestionIndex, questions, assignment]);


    // Calculate Progress (MCQ)
    const answeredCount = Object.keys(answers).length;
    const progressPercentage = questions.length > 0 ? (answeredCount / questions.length) * 100 : 0;

    // Generic Submit Function (Used by both MCQ and Written)
    const handleFinalSubmit = async (submissionPayload) => {
        setSubmitting(true);
        try {
            // Extract hidden file objects for processing if any
            const { voiceFile, ...cleanPayload } = submissionPayload;

            const submission = {
                assignmentId: id,
                studentId: currentUser.uid,
                classroomId: assignment.classroomId,
                studentName: currentUser.name || currentUser.email,
                ...cleanPayload
            };

            const submissionId = await SubmissionService.submitAssignment(submission);

            // Trigger Transcription if voice answer exists
            if (voiceFile) {
                // Fire and forget (Client side simulation of backend trigger)
                ProcessingService.transcribeSubmissionAudio(submissionId, voiceFile).catch(err =>
                    console.error("Transcription Trigger Failed:", err)
                );
            }

            // CLEAR Draft
            localStorage.removeItem(`assignment_${id}_uid_${currentUser.uid}`);

            speak("Assignment submitted successfully. Great job.");
            alert("Assignment Submitted Successfully!");
            navigate(-1);

        } catch (e) {
            console.error(e);
            alert("Failed to user submission: " + e.message);
        } finally {
            setSubmitting(false);
        }
    };

    // MCQ Specific Submit Wrapper
    const handleMCQSubmit = async () => {
        if (answeredCount < questions.length) {
            if (!window.confirm(`You have unanswered questions (${questions.length - answeredCount} remaining). Are you sure?`)) return;
        } else {
            if (!window.confirm("Are you sure you want to submit? This cannot be undone.")) return;
        }

        handleFinalSubmit({ answers });
    };

    // Voice Assistive for MCQ (Blind Users)
    useVoiceMCQ(currentUser, questions, activeQuestionIndex, setActiveQuestionIndex, answers, setAnswers, () => handleFinalSubmit({ answers }));

    // Theme Constants - Sage Green & White Clarity
    const THEME = {
        bgMain: '#FFFFFF',
        bgSection: '#FAFAF7', // Warm Off-White
        text: '#2F2F2F', // Primary Text
        textSecondary: '#4A4A4A',
        muted: '#7A7A7A',
        border: '#E3E5DF',
        primary: '#8FB8A2', // Sage Green
        primaryLight: '#DCEBE3',
        primaryDark: '#5F8F77',
        error: '#E58B7B', // Soft Coral
        success: '#8FB8A2',
    };

    if (loading) return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            background: '#FAFAF7',
            color: THEME.muted,
            fontFamily: '"Inter", sans-serif',
            fontSize: '1.2rem'
        }}>
            Loading Assignment...
        </div>
    );

    if (hasSubmitted) {
        return (
            <div className="container" style={{ padding: '4rem', textAlign: 'center', fontFamily: '"Inter", sans-serif', background: THEME.bgMain, minHeight: '100vh' }}>
                <div className="card" style={{ maxWidth: '600px', margin: '0 auto', padding: '3rem', background: THEME.bgSection, borderRadius: '24px', border: `1px solid ${THEME.border}`, boxShadow: '0 4px 20px rgba(0,0,0,0.02)' }}>
                    <h2 style={{ color: THEME.primary, marginBottom: '1.5rem', fontSize: '2rem' }}>Assignment Submitted</h2>
                    <p style={{ color: THEME.textSecondary, marginBottom: '2rem', fontSize: '1.1rem', lineHeight: '1.6' }}>
                        You have already submitted this assignment. You cannot attempt it again.
                    </p>
                    <button
                        onClick={() => navigate(-1)}
                        style={{
                            background: THEME.primary, color: '#FFFFFF', border: 'none',
                            padding: '0.75rem 2rem', borderRadius: '12px', fontSize: '1rem', fontWeight: '600',
                            cursor: 'pointer', boxShadow: '0 4px 10px rgba(143, 184, 162, 0.4)'
                        }}
                    >
                        Back to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    if (error) return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            background: '#FAFAF7',
            color: THEME.error,
            fontFamily: '"Inter", sans-serif',
            fontSize: '1.2rem'
        }}>
            {error}
        </div>
    );

    return (
        <div style={{ minHeight: '100vh', width: '100%', background: THEME.bgSection, fontFamily: '"Inter", sans-serif' }}>
            <div style={{ maxWidth: '900px', margin: '0 auto', paddingTop: '2rem', paddingBottom: '4rem' }}>
                {/* Header */}
                <header style={{ marginBottom: '2rem', padding: '0 1rem' }}>
                    <button
                        onClick={() => navigate(-1)}
                        style={{
                            background: 'transparent', border: 'none', color: THEME.muted,
                            display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer', marginBottom: '1rem',
                            fontSize: '1rem', fontWeight: '500', padding: '8px 0'
                        }}
                    >
                        <ArrowLeft size={20} /> Back
                    </button>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '0.5rem' }}>
                                <h1 style={{ fontSize: '2rem', margin: 0, color: THEME.text, fontWeight: '700', letterSpacing: '-0.02em' }}>{assignment.title}</h1>
                                {assignment.type === 'WRITTEN' && <span style={{ background: '#F0F5F2', color: THEME.primaryDark, padding: '4px 12px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: '600' }}>Written</span>}
                            </div>
                            <p style={{ color: THEME.textSecondary, fontSize: '1rem', lineHeight: '1.5', maxWidth: '600px' }}>{assignment.description}</p>
                        </div>
                        <div style={{ textAlign: 'right', color: THEME.muted, fontSize: '0.9rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'flex-end', marginBottom: '4px' }}>
                                <Clock size={14} /> Due: {assignment.dueDate ? new Date(assignment.dueDate.seconds * 1000).toLocaleDateString() : 'No Due Date'}
                            </div>
                            <div style={{ fontWeight: '600', color: THEME.primary }}>Total Marks: {assignment.totalMarks}</div>
                        </div>
                    </div>
                </header>

                {/* CONTENT switching based on Type */}
                {assignment.type === 'WRITTEN' ? (
                    <div style={{ padding: '0 1rem' }}>
                        <WrittenAssignmentInterface
                            assignment={assignment}
                            onSubmit={handleFinalSubmit}
                            submitting={submitting}
                            theme={THEME}
                        />
                    </div>
                ) : (
                    <div style={{ padding: '0 1rem' }}>
                        {/* Progress Bar (MCQ Only) */}
                        <div style={{ position: 'sticky', top: '0', zIndex: 10, background: 'rgba(250, 250, 247, 0.95)', padding: '1rem 0', borderBottom: `1px solid ${THEME.border}`, marginBottom: '2rem', backdropFilter: 'blur(5px)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.85rem', color: THEME.textSecondary, fontWeight: '500' }}>
                                <span>Your Progress</span>
                                <span>{answeredCount} of {questions.length} answered</span>
                            </div>
                            <div style={{ width: '100%', height: '8px', background: '#F5F6F2', borderRadius: '5px', overflow: 'hidden' }}>
                                <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${progressPercentage}%` }}
                                    style={{ height: '100%', background: THEME.primary, borderRadius: '5px' }}
                                />
                            </div>
                        </div>

                        {/* Questions List */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                            {questions.map((q, idx) => (
                                <MCQQuestion
                                    key={q.id}
                                    question={q}
                                    questionIndex={idx}
                                    isActive={idx === activeQuestionIndex}
                                    selectedParam={answers[q.id]}
                                    onSelect={(idx) => handleAnswerChange(q.id, idx)}
                                    theme={THEME}
                                    disableAutoRead={currentUser.disability === 'Blind'}
                                />
                            ))}
                        </div>

                        {/* Submit Action */}
                        <div style={{ marginTop: '3rem', padding: '2rem', background: '#FFFFFF', borderRadius: '24px', textAlign: 'center', border: `1px solid ${THEME.border}` }}>
                            {answeredCount < questions.length && (
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', color: '#E58B7B', marginBottom: '1rem', fontSize: '1rem', fontWeight: '500' }}>
                                    <AlertTriangle size={18} />
                                    You have {questions.length - answeredCount} unanswered questions.
                                </div>
                            )}

                            <button
                                onClick={handleMCQSubmit}
                                disabled={submitting}
                                style={{
                                    fontSize: '1.1rem', padding: '0.75rem 3rem', display: 'inline-flex', alignItems: 'center', gap: '10px',
                                    background: THEME.primary, color: '#FFFFFF', border: 'none', borderRadius: '16px',
                                    cursor: submitting ? 'not-allowed' : 'pointer', fontWeight: '700',
                                    boxShadow: '0 4px 12px rgba(143, 184, 162, 0.3)', transition: 'transform 0.2s',
                                    opacity: submitting ? 0.7 : 1
                                }}
                                onMouseEnter={(e) => !submitting && (e.currentTarget.style.transform = 'translateY(-2px)')}
                                onMouseLeave={(e) => !submitting && (e.currentTarget.style.transform = 'translateY(0)')}
                            >
                                {submitting ? 'Submitting...' : 'Submit Assignment'} <Send size={18} />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
