import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AssignmentService } from '../services/assignmentService';
import { SubmissionService } from '../services/submissionService';
import { QuestionService } from '../services/questionService';
import { ArrowLeft, User, CheckCircle, Clock, FileText, Mic, Image as ImageIcon, ExternalLink, Save } from 'lucide-react';

export default function TeacherAssignmentView() {
    const { classroomId, assignmentId } = useParams();
    const navigate = useNavigate();

    const [assignment, setAssignment] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [submissions, setSubmissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedSubmission, setSelectedSubmission] = useState(null);
    const [grading, setGrading] = useState({ score: '', feedback: '' });

    useEffect(() => {
        async function loadData() {
            setLoading(true);
            try {
                const [assign, qs, subs] = await Promise.all([
                    AssignmentService.getAssignmentById(assignmentId),
                    QuestionService.getAssignmentQuestions(assignmentId), // Helper needed to get FULL question data including correct answers for grading context? Student view strips them. Teacher view needs them.
                    SubmissionService.getAssignmentSubmissions(assignmentId)
                ]);

                // Assuming QuestionService.getAssignmentQuestions returns stripped data. 
                // In a real app we'd have a separate `getTeacherQuestions` or just trust the teacher knows.
                // For hackathon, we'll use what we have, or fetch raw if needed.
                // Actually `getAssignmentQuestions` in current `QuestionService` (from memory) returns full docs if auth allows.

                setAssignment(assign);
                setQuestions(qs);
                setSubmissions(subs);

            } catch (e) {
                console.error(e);
                alert("Failed to load data");
            } finally {
                setLoading(false);
            }
        }
        loadData();
    }, [assignmentId]);

    const handleSelectSubmission = (sub) => {
        setSelectedSubmission(sub);
        setGrading({
            score: sub.score || '',
            feedback: sub.feedback || ''
        });
    };

    const handleSaveGrade = async () => {
        if (!selectedSubmission) return;

        try {
            // Persist to Firestore
            await SubmissionService.gradeSubmission(selectedSubmission.id, {
                score: grading.score,
                feedback: grading.feedback
            });

            alert(`Grade saved: ${grading.score}/${assignment.totalMarks}`);

            // Update local state to reflect changes
            setSubmissions(prev => prev.map(s => s.id === selectedSubmission.id ? {
                ...s,
                score: grading.score,
                feedback: grading.feedback,
                status: 'GRADED'
            } : s));

            // Also update selectedSubmission to keep UI in sync
            setSelectedSubmission(prev => ({
                ...prev,
                score: grading.score,
                feedback: grading.feedback,
                status: 'GRADED'
            }));

        } catch (error) {
            console.error(error);
            alert("Failed to save grade");
        }
    };

    if (loading) return <div className="p-8 text-center">Loading Reviews...</div>;

    return (
        <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem', display: 'flex', gap: '2rem', height: 'calc(100vh - 80px)' }}>

            {/* Left Sidebar: Submission List */}
            <div style={{ width: '300px', borderRight: '1px solid var(--border-color)', overflowY: 'auto' }}>
                <button onClick={() => navigate(-1)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '1rem', color: 'var(--text-secondary)' }}>
                    <ArrowLeft size={16} /> Back
                </button>

                <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>Submissions ({submissions.length})</h2>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {submissions.map(sub => (
                        <div
                            key={sub.id}
                            onClick={() => handleSelectSubmission(sub)}
                            style={{
                                padding: '1rem',
                                borderRadius: '0.5rem',
                                background: selectedSubmission?.id === sub.id ? 'var(--accent-primary)' : 'var(--bg-secondary)',
                                color: selectedSubmission?.id === sub.id ? '#fff' : 'var(--text-primary)',
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                            }}
                        >
                            <div style={{ fontWeight: '600' }}>{sub.studentName}</div>
                            <div style={{ fontSize: '0.8rem', opacity: 0.8, display: 'flex', justifyContent: 'space-between' }}>
                                <span>{new Date(sub.submittedAt.seconds * 1000).toLocaleDateString()}</span>
                                <span>{sub.status}</span>
                            </div>
                        </div>
                    ))}
                    {submissions.length === 0 && <p style={{ color: 'var(--text-secondary)', fontStyle: 'italic' }}>No submissions yet.</p>}
                </div>
            </div>

            {/* Right: Detail View */}
            <div style={{ flex: 1, overflowY: 'auto', paddingRight: '1rem' }}>
                {!selectedSubmission ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-secondary)' }}>
                        Select a submission to review
                    </div>
                ) : (
                    <div>
                        <header style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem', marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <h2 style={{ fontSize: '1.8rem', marginBottom: '0.2rem' }}>{selectedSubmission.studentName}</h2>
                                <p style={{ color: 'var(--text-secondary)' }}>Submitted: {new Date(selectedSubmission.submittedAt.seconds * 1000).toLocaleString()}</p>
                            </div>
                            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                                <input
                                    type="number"
                                    placeholder="Score"
                                    value={grading.score}
                                    onChange={e => setGrading({ ...grading, score: e.target.value })}
                                    style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid var(--border-color)', width: '80px' }}
                                />
                                <span style={{ color: 'var(--text-secondary)' }}>/ {assignment.totalMarks}</span>
                                <button onClick={handleSaveGrade} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                    <Save size={16} /> Save
                                </button>
                            </div>
                        </header>

                        {/* CONTENT DISPLAY */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

                            {/* WRITTEN ANSWERS */}
                            {assignment.type === 'WRITTEN' && (
                                <div className="card" style={{ padding: '1.5rem', background: 'var(--bg-secondary)' }}>

                                    {/* Text Response */}
                                    {selectedSubmission.textResponse && (
                                        <div style={{ marginBottom: '2rem' }}>
                                            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1rem' }}><FileText size={20} /> Text Response</h3>
                                            <p style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }}>{selectedSubmission.textResponse}</p>
                                        </div>
                                    )}

                                    {/* Attachments (Images/Voice) */}
                                    {selectedSubmission.attachments && selectedSubmission.attachments.length > 0 && (
                                        <div>
                                            <h3 style={{ marginBottom: '1rem' }}>Attachments</h3>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                                {selectedSubmission.attachments.map((att, idx) => (
                                                    <div key={idx} className="card" style={{ padding: '1rem', border: '1px solid var(--border-color)' }}>

                                                        {/* IMAGE */}
                                                        {att.type === 'image' && (
                                                            <div>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '0.5rem' }}>
                                                                    <ImageIcon size={18} /> <strong>Image:</strong> {att.name}
                                                                </div>
                                                                <img src={att.webViewLink} alt="Student Work" style={{ maxWidth: '100%', borderRadius: '8px', maxHeight: '400px', objectFit: 'contain' }} />
                                                            </div>
                                                        )}

                                                        {/* VOICE */}
                                                        {att.type === 'voice' && (
                                                            <div>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1rem' }}>
                                                                    <Mic size={18} color="var(--accent-primary)" /> <strong>Voice Answer</strong>
                                                                </div>

                                                                {/* Audio Player */}
                                                                {/* Note: Drive webViewLinks might not play directly in <audio> tag depending on auth. 
                                                                    For Hackathon, we used mock/public links which work. */}
                                                                <audio controls src={att.webViewLink} style={{ width: '100%', marginBottom: '1rem' }} />

                                                                {/* TRANSCRIPT */}
                                                                <div style={{ background: 'rgba(255,255,255,0.05)', padding: '1rem', borderRadius: '8px', borderLeft: '4px solid var(--accent-primary)' }}>
                                                                    <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>AI Transcript</h4>
                                                                    {selectedSubmission.transcript ? (
                                                                        <p style={{ fontStyle: 'italic', color: 'var(--text-primary)' }}>{selectedSubmission.transcript}</p>
                                                                    ) : (
                                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)' }}>
                                                                            <Clock size={14} /> Transcription pending...
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* MCQ ANSWERS */}
                            {/* ... (Logic to show Questions + Selected Answer) ... */}
                            {assignment.type !== 'WRITTEN' && questions.map((q, idx) => {
                                const studentSelection = selectedSubmission.answers ? selectedSubmission.answers[q.id] : null;
                                return (
                                    <div key={q.id} className="card" style={{ padding: '1.5rem', background: 'var(--bg-secondary)', borderLeft: studentSelection ? '4px solid var(--accent-primary)' : '4px solid transparent' }}>
                                        <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>
                                            Q{idx + 1}: {q.questionText}
                                        </h3>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                            {q.options.map(opt => (
                                                <div
                                                    key={opt.index}
                                                    style={{
                                                        padding: '0.75rem',
                                                        borderRadius: '6px',
                                                        background: studentSelection === opt.index ? 'var(--accent-primary)' : 'rgba(255,255,255,0.05)',
                                                        color: studentSelection === opt.index ? '#fff' : 'inherit',
                                                        opacity: studentSelection === opt.index ? 1 : 0.7
                                                    }}
                                                >

                                                    {opt.index}. {opt.text}
                                                    {studentSelection === opt.index && <span style={{ marginLeft: '10px', fontSize: '0.8rem', background: 'rgba(0,0,0,0.2)', padding: '2px 6px', borderRadius: '4px' }}>SELECTED</span>}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
