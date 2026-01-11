import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Trash, Save, CheckCircle, FileText, List, Mic, Image as ImageIcon } from 'lucide-react';
import { AssignmentService } from '../services/assignmentService';
import { QuestionService } from '../services/questionService';

export default function CreateAssignmentModal({ isOpen, onClose, classroomId, teacherId, onSuccess }) {
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);

    // Metadata State
    const [metadata, setMetadata] = useState({
        title: '',
        description: '',
        type: 'MCQ', // 'MCQ' or 'WRITTEN'
        totalMarks: 100,
        dueDate: ''
    });

    // Questions State
    const [questions, setQuestions] = useState([]);

    // --- Helpers ---
    const addQuestion = () => {
        const newQ = {
            id: Date.now(), // Temp ID
            text: '',
            marks: 5,
            // MCQ specific
            options: [
                { text: '', isCorrect: false },
                { text: '', isCorrect: false }
            ],
            // Written specific
            allowedInputMethods: ['TEXT']
        };
        setQuestions([...questions, newQ]);
    };

    const updateQuestion = (index, field, value) => {
        const newQs = [...questions];
        newQs[index][field] = value;
        setQuestions(newQs);
    };

    const updateOption = (qIndex, oIndex, field, value) => {
        const newQs = [...questions];

        if (field === 'isCorrect') {
            // Ensure only one correct answer for simplicity (or radio behavior)
            newQs[qIndex].options.forEach((opt, i) => {
                opt.isCorrect = i === oIndex; // Set this one true, others false
            });
        } else {
            newQs[qIndex].options[oIndex][field] = value;
        }
        setQuestions(newQs);
    };

    const addOption = (qIndex) => {
        const newQs = [...questions];
        newQs[qIndex].options.push({ text: '', isCorrect: false });
        setQuestions(newQs);
    };

    const toggleInputMethod = (qIndex, method) => {
        const newQs = [...questions];
        const methods = newQs[qIndex].allowedInputMethods;
        if (methods.includes(method)) {
            newQs[qIndex].allowedInputMethods = methods.filter(m => m !== method);
        } else {
            newQs[qIndex].allowedInputMethods = [...methods, method];
        }
        setQuestions(newQs);
    };

    const removeQuestion = (index) => {
        setQuestions(questions.filter((_, i) => i !== index));
    };

    // --- Submission ---
    const handleSave = async (status = 'DRAFT') => {
        try {
            setLoading(true);

            // Calculate total marks from questions
            const calculatedTotalMarks = questions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);

            // 1. Create Assignment Doc
            const assignmentId = await AssignmentService.createAssignment({
                classroomId,
                teacherId,
                title: metadata.title,
                description: metadata.description,
                type: metadata.type,
                totalMarks: calculatedTotalMarks, // Use calculated total
                dueDate: metadata.dueDate
            });

            // 2. Add Questions
            // Use Promise.all for parallel uploads
            const questionPromises = questions.map((q, i) => {
                return QuestionService.addQuestion(assignmentId, {
                    type: metadata.type, // Inherit from assignment for now
                    text: q.text,
                    marks: q.marks,
                    orderIndex: i + 1,
                    options: q.options,
                    allowedInputMethods: q.allowedInputMethods
                });
            });

            await Promise.all(questionPromises);

            // 3. Update Status if Publishing
            if (status === 'PUBLISHED') {
                await AssignmentService.updateAssignment(assignmentId, {
                    status: 'PUBLISHED',
                    publishedAt: new Date()
                });
            }

            setLoading(false);
            onSuccess();
            onClose();

        } catch (error) {
            console.error(error);
            alert("Failed to create assignment: " + error.message);
            setLoading(false);
        }
    };

    // Theme Constants - Sage Green & White Clarity
    const THEME = {
        bgOverlay: 'rgba(255, 255, 255, 0.9)',
        bgModal: '#FAFAF7', // Warm Off-White
        bgCard: '#FFFFFF', // Pure White for question cards
        text: '#2F2F2F', // Primary Text
        textSecondary: '#4A4A4A',
        muted: '#7A7A7A',
        border: '#E3E5DF',
        primary: '#8FB8A2', // Sage Green
        primaryDark: '#5F8F77',
        success: '#8FB8A2', // Sage can double as success
        error: '#E58B7B', // Soft Coral
        inputBg: '#FFFFFF'
    };

    if (!isOpen) return null;

    return (
        <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: THEME.bgOverlay, zIndex: 1100,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            backdropFilter: 'blur(8px)',
            fontFamily: '"Inter", sans-serif'
        }}>
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="card"
                style={{
                    width: '90%', maxWidth: '900px', height: '90vh',
                    display: 'flex', flexDirection: 'column', padding: 0,
                    overflow: 'hidden',
                    background: THEME.bgModal,
                    border: `1px solid ${THEME.border}`,
                    borderRadius: '24px',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.1)'
                }}
            >
                {/* Header */}
                <div style={{
                    padding: '2rem',
                    borderBottom: `1px solid ${THEME.border}`,
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    background: THEME.bgModal
                }}>
                    <div>
                        <h2 style={{ fontSize: '1.75rem', fontWeight: '700', margin: 0, color: THEME.text }}>Create Assignment</h2>
                        <p style={{ margin: '0.25rem 0 0', color: THEME.muted, fontSize: '0.95rem' }}>Design a clear, focused task for your students.</p>
                    </div>
                    <button
                        onClick={onClose}
                        style={{
                            background: 'transparent', border: 'none', color: THEME.muted,
                            cursor: 'pointer', padding: '8px', borderRadius: '50%',
                            transition: 'background 0.2s'
                        }}
                        onMouseEnter={(e) => e.target.style.background = '#EEEFEA'}
                        onMouseLeave={(e) => e.target.style.background = 'transparent'}
                    >
                        <X size={28} />
                    </button>
                </div>

                {/* Body */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '2.5rem' }}>

                    {/* Metadata Section */}
                    <div style={{ marginBottom: '3rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        <div className="form-group">
                            <label style={{ display: 'block', fontSize: '1rem', fontWeight: '600', color: THEME.text, marginBottom: '0.75rem' }}>Title</label>
                            <input
                                type="text"
                                className="input-field"
                                value={metadata.title}
                                onChange={e => setMetadata({ ...metadata, title: e.target.value })}
                                placeholder="e.g., Chapter 1 Understanding"
                                style={{
                                    padding: '1rem', borderRadius: '12px', border: `1px solid ${THEME.border}`,
                                    background: THEME.inputBg, fontSize: '1rem', color: THEME.text, width: '100%',
                                    outline: 'none', transition: 'border-color 0.2s'
                                }}
                                onFocus={(e) => e.target.style.borderColor = THEME.primary}
                                onBlur={(e) => e.target.style.borderColor = THEME.border}
                            />
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                            <div className="form-group">
                                <label style={{ display: 'block', fontSize: '1rem', fontWeight: '600', color: THEME.text, marginBottom: '0.75rem' }}>Assignment Type</label>
                                <select
                                    className="input-field"
                                    value={metadata.type}
                                    onChange={e => {
                                        setMetadata({ ...metadata, type: e.target.value });
                                        setQuestions([]); // Clear questions if type changes
                                    }}
                                    style={{
                                        padding: '1rem', borderRadius: '12px', border: `1px solid ${THEME.border}`,
                                        background: THEME.inputBg, fontSize: '1rem', color: THEME.text, width: '100%',
                                        outline: 'none'
                                    }}
                                >
                                    <option value="MCQ">Multiple Choice (MCQ)</option>
                                    <option value="WRITTEN">Written / Open Ended</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label style={{ display: 'block', fontSize: '1rem', fontWeight: '600', color: THEME.text, marginBottom: '0.75rem' }}>Due Date</label>
                                <input
                                    type="datetime-local"
                                    className="input-field"
                                    value={metadata.dueDate}
                                    onChange={e => setMetadata({ ...metadata, dueDate: e.target.value })}
                                    style={{
                                        padding: '1rem', borderRadius: '12px', border: `1px solid ${THEME.border}`,
                                        background: THEME.inputBg, fontSize: '1rem', color: THEME.text, width: '100%',
                                        outline: 'none'
                                    }}
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label style={{ display: 'block', fontSize: '1rem', fontWeight: '600', color: THEME.text, marginBottom: '0.75rem' }}>Description <span style={{ fontWeight: '400', color: THEME.muted }}>(Read aloud for accessibility)</span></label>
                            <textarea
                                className="input-field"
                                rows={3}
                                value={metadata.description}
                                onChange={e => setMetadata({ ...metadata, description: e.target.value })}
                                placeholder="Clear instructions for the students..."
                                style={{
                                    padding: '1rem', borderRadius: '12px', border: `1px solid ${THEME.border}`,
                                    background: THEME.inputBg, fontSize: '1rem', color: THEME.text, width: '100%',
                                    outline: 'none', resize: 'vertical'
                                }}
                            />
                        </div>
                    </div>

                    {/* Questions Section */}
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                            <h3 style={{ fontSize: '1.4rem', fontWeight: '700', color: THEME.text, margin: 0 }}>Questions</h3>
                            <button
                                onClick={addQuestion}
                                style={{
                                    display: 'flex', alignItems: 'center', gap: '8px',
                                    background: '#FFFFFF', border: `1px solid ${THEME.border}`,
                                    color: THEME.primary, padding: '0.75rem 1.25rem', borderRadius: '12px',
                                    fontWeight: '600', cursor: 'pointer', transition: 'all 0.2s',
                                    fontSize: '0.95rem'
                                }}
                                onMouseEnter={(e) => { e.currentTarget.style.borderColor = THEME.primary; e.currentTarget.style.background = '#F5F9F7'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.borderColor = THEME.border; e.currentTarget.style.background = '#FFFFFF'; }}
                            >
                                <Plus size={18} /> Add Question
                            </button>
                        </div>

                        {questions.length === 0 && (
                            <div style={{
                                textAlign: 'center', padding: '3rem', color: THEME.muted,
                                border: `2px dashed ${THEME.border}`, borderRadius: '16px',
                                background: 'rgba(255,255,255,0.5)'
                            }}>
                                <List size={40} style={{ opacity: 0.3, marginBottom: '1rem' }} />
                                <p>Start creating your {metadata.type === 'MCQ' ? 'multiple choice' : 'written'} questions.</p>
                            </div>
                        )}

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                            {questions.map((q, index) => (
                                <div key={q.id} style={{
                                    background: THEME.bgCard,
                                    padding: '2rem',
                                    borderRadius: '16px',
                                    border: `1px solid ${THEME.border}`,
                                    boxShadow: '0 4px 6px rgba(0,0,0,0.02)'
                                }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem', alignItems: 'center' }}>
                                        <span style={{
                                            fontWeight: '700', color: THEME.primaryDark,
                                            background: '#F0F5F2', padding: '4px 12px', borderRadius: '20px', fontSize: '0.9rem'
                                        }}>
                                            Question {index + 1}
                                        </span>
                                        <button
                                            onClick={() => removeQuestion(index)}
                                            style={{ color: THEME.error, background: 'transparent', border: 'none', cursor: 'pointer' }}
                                            title="Remove Question"
                                        >
                                            <Trash size={20} />
                                        </button>
                                    </div>

                                    <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                                        <input
                                            type="text"
                                            value={q.text}
                                            onChange={e => updateQuestion(index, 'text', e.target.value)}
                                            placeholder="Enter the question here..."
                                            style={{
                                                padding: '1rem', borderRadius: '12px', border: `1px solid ${THEME.border}`,
                                                background: '#FAFAF7', fontSize: '1.1rem', color: THEME.text, width: '100%',
                                                outline: 'none', fontWeight: '500'
                                            }}
                                        />
                                    </div>

                                    {/* MCQ Options */}
                                    {metadata.type === 'MCQ' && (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
                                            <label style={{ fontSize: '0.9rem', fontWeight: '600', color: THEME.textSecondary }}>Answer Options</label>
                                            {q.options.map((opt, oIndex) => (
                                                <div key={oIndex} style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                                                    <div
                                                        onClick={() => updateOption(index, oIndex, 'isCorrect', true)}
                                                        style={{
                                                            width: '28px', height: '28px', flexShrink: 0,
                                                            borderRadius: '50%',
                                                            border: `2px solid ${opt.isCorrect ? THEME.success : '#D1D5DB'}`,
                                                            background: opt.isCorrect ? THEME.success : 'transparent',
                                                            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                            transition: 'all 0.2s'
                                                        }}
                                                    >
                                                        {opt.isCorrect && <CheckCircle size={18} color="#fff" />}
                                                    </div>
                                                    <input
                                                        type="text"
                                                        style={{
                                                            flex: 1, padding: '0.75rem', borderRadius: '8px',
                                                            border: `1px solid ${opt.isCorrect ? THEME.success : THEME.border}`,
                                                            outline: 'none', background: '#FFFFFF', color: THEME.text
                                                        }}
                                                        value={opt.text}
                                                        onChange={e => updateOption(index, oIndex, 'text', e.target.value)}
                                                        placeholder={`Option ${oIndex + 1}`}
                                                    />
                                                </div>
                                            ))}
                                            <button
                                                onClick={() => addOption(index)}
                                                style={{
                                                    alignSelf: 'flex-start', background: 'transparent',
                                                    color: THEME.primary, border: 'none', cursor: 'pointer',
                                                    marginTop: '8px', fontSize: '0.9rem', fontWeight: '600',
                                                    padding: '4px 8px', borderRadius: '4px'
                                                }}
                                                onMouseEnter={(e) => e.target.style.background = '#F7FAF9'}
                                                onMouseLeave={(e) => e.target.style.background = 'transparent'}
                                            >
                                                + Add Another Option
                                            </button>
                                        </div>
                                    )}

                                    {/* Written Input Methods */}
                                    {metadata.type === 'WRITTEN' && (
                                        <div style={{ marginBottom: '2rem' }}>
                                            <label style={{ display: 'block', fontSize: '0.9rem', marginBottom: '0.75rem', color: THEME.textSecondary, fontWeight: '600' }}>Allowed Answer Formats</label>
                                            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                                                {[
                                                    { id: 'TEXT', icon: <FileText size={18} />, label: 'Text Typing' },
                                                    { id: 'AUDIO', icon: <Mic size={18} />, label: 'Voice Recording' },
                                                    { id: 'IMAGE', icon: <ImageIcon size={18} />, label: 'Image Upload' }
                                                ].map(method => (
                                                    <div
                                                        key={method.id}
                                                        onClick={() => toggleInputMethod(index, method.id)}
                                                        style={{
                                                            padding: '10px 16px', borderRadius: '12px',
                                                            border: '1px solid',
                                                            borderColor: q.allowedInputMethods.includes(method.id) ? THEME.primary : THEME.border,
                                                            background: q.allowedInputMethods.includes(method.id) ? '#F0F5F2' : '#FFFFFF',
                                                            color: q.allowedInputMethods.includes(method.id) ? THEME.primaryDark : THEME.muted,
                                                            fontSize: '0.9rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px',
                                                            fontWeight: '500', transition: 'all 0.2s'
                                                        }}
                                                    >
                                                        {method.icon} {method.label}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '12px', marginTop: '1rem', borderTop: `1px solid ${THEME.border}`, paddingTop: '1rem' }}>
                                        <label style={{ fontSize: '0.95rem', fontWeight: '600', color: THEME.text }}>Points:</label>
                                        <input
                                            type="number"
                                            style={{
                                                width: '80px', padding: '0.5rem', borderRadius: '8px',
                                                border: `1px solid ${THEME.border}`, textAlign: 'center',
                                                fontSize: '1rem', fontWeight: '600', color: THEME.text, outline: 'none'
                                            }}
                                            value={q.marks}
                                            onChange={e => updateQuestion(index, 'marks', Number(e.target.value))}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                </div>

                {/* Footer */}
                <div style={{
                    padding: '2rem', borderTop: `1px solid ${THEME.border}`,
                    display: 'flex', justifyContent: 'flex-end', gap: '1.5rem',
                    background: '#FAFAF7'
                }}>
                    <button
                        onClick={onClose}
                        style={{
                            background: 'transparent', border: 'none', color: THEME.muted,
                            fontWeight: '600', fontSize: '1rem', cursor: 'pointer'
                        }}
                    >
                        Cancel
                    </button>
                    <button
                        onClick={() => handleSave('DRAFT')}
                        disabled={loading}
                        style={{
                            background: '#FFFFFF', border: `1px solid ${THEME.border}`,
                            color: THEME.text, padding: '0.8rem 1.5rem', borderRadius: '12px',
                            fontWeight: '600', fontSize: '1rem', cursor: 'pointer'
                        }}
                    >
                        Save as Draft
                    </button>
                    <button
                        onClick={() => handleSave('PUBLISHED')}
                        disabled={loading || !metadata.title || questions.length === 0}
                        style={{
                            background: THEME.primary, border: 'none',
                            color: '#FFFFFF', padding: '0.8rem 2rem', borderRadius: '12px',
                            fontWeight: '600', fontSize: '1rem', cursor: 'pointer',
                            boxShadow: '0 4px 10px rgba(143, 184, 162, 0.4)',
                            opacity: (loading || !metadata.title || questions.length === 0) ? 0.7 : 1
                        }}
                    >
                        {loading ? 'Publishing...' : 'Publish Assignment'}
                    </button>
                </div>
            </motion.div>
        </div>
    );
}
