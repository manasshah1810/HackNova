import React, { useState, useEffect } from 'react';
import { Upload, FileText, Image as ImageIcon, X, CheckCircle, AlertCircle, Mic } from 'lucide-react';
import { GoogleDriveService } from '../../services/googleDriveService';
import VoiceRecorder from '../common/VoiceRecorder';
import useTTS from '../../hooks/useTTS';
import useVoiceWritten from '../../hooks/useVoiceWritten';
import { useAuth } from '../../contexts/AuthContext';

export default function WrittenAssignmentInterface({ assignment, onSubmit, submitting, theme }) {
    const { currentUser } = useAuth();
    const { speak } = useTTS();
    const [textResponse, setTextResponse] = useState('');
    const [attachment, setAttachment] = useState(null); // Image
    const [voiceAttachment, setVoiceAttachment] = useState(null); // Voice
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState(null);
    const [activeTab, setActiveTab] = useState(currentUser.disability === 'Blind' ? 'voice' : 'write'); // Auto-switch for blind

    // Voice Hook Integration
    const { status, timeLeft, stopRecording } = useVoiceWritten(
        currentUser,
        assignment,
        (newText) => setTextResponse(prev => prev + newText), // Append Transcript
        (blob) => handleVoiceRecordingComplete(blob) // Handle Audio File
    );

    // Fallback theme if not provided
    const safeTheme = theme || {
        bgSection: '#FAFAF7',
        border: '#E3E5DF',
        primary: '#8FB8A2',
        primaryLight: '#DCEBE3',
        primaryDark: '#5F8F77',
        text: '#2F2F2F',
        textSecondary: '#4A4A4A',
        muted: '#7A7A7A',
        bgMain: '#FFFFFF',
        success: '#8FB8A2'
    };

    // Auto-Read Question on Mount
    useEffect(() => {
        if (assignment && assignment.description) {
            // Slight delay to ensure page is settled
            setTimeout(() => {
                speak(`Writing Assignment: ${assignment.title}. Instructions: ${assignment.description}. You can type your answer, or switch to voice mode to record it.`);
            }, 1000);
        }
    }, [assignment]);

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            alert("Please upload an image file (JPG, PNG).");
            return;
        }

        await uploadFileToDrive(file, 'image');
    };

    const [voiceFileObj, setVoiceFileObj] = useState(null); // RAW file for transcription

    const handleVoiceRecordingComplete = async (blob) => {
        const file = new File([blob], `voice_response_${Date.now()}.webm`, { type: 'audio/webm' });
        setVoiceFileObj(file);
        await uploadFileToDrive(file, 'voice');
    };

    const uploadFileToDrive = async (file, type) => {
        setUploading(true);
        setUploadError(null);

        try {
            const folderId = await GoogleDriveService.findOrCreateFolder("HackNova_Submissions");
            const result = await GoogleDriveService.uploadFile(file, folderId);

            const fileData = {
                fileId: result.id,
                webViewLink: result.webViewLink,
                name: file.name,
                type: type // 'image' or 'voice'
            };

            if (type === 'image') setAttachment(fileData);
            else setVoiceAttachment(fileData);

            if (type === 'voice') speak("Voice recording uploaded successfully.");

        } catch (error) {
            console.error(error);
            setUploadError("Failed to upload file. Please try again.");
            if (type === 'voice') speak("Failed to upload voice recording. Please try again.");
        } finally {
            setUploading(false);
        }
    };

    const removeAttachment = () => setAttachment(null);
    const removeVoiceAttachment = () => setVoiceAttachment(null);

    const handleSubmit = () => {
        if (!textResponse.trim() && !attachment && !voiceAttachment) {
            alert("Please provide a written answer, upload an image, or record a voice response.");
            speak("Please provide an answer before submitting.");
            return;
        }

        // Pass data back to parent
        onSubmit({
            type: 'WRITTEN',
            textResponse,
            attachments: [
                attachment,
                voiceAttachment
            ].filter(Boolean), // Remove nulls
            voiceFile: voiceFileObj // Hidden field for ProcessingService
        });
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

            {/* Instructions */}
            <div className="card" style={{ padding: '1.5rem', background: safeTheme.bgSection, borderLeft: `4px solid ${safeTheme.primary}`, borderRadius: '16px', border: `1px solid ${safeTheme.border}` }}>
                <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.2rem', marginBottom: '0.5rem', color: safeTheme.text }}>
                    <FileText size={20} color={safeTheme.primaryDark} /> Instructions
                </h3>
                <p style={{ color: safeTheme.textSecondary, fontSize: '1rem', lineHeight: '1.5' }}>
                    {assignment.description}
                </p>
                <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem' }}>
                    <button
                        onClick={() => speak(assignment.description)}
                        style={{
                            background: '#FFFFFF', border: `1px solid ${safeTheme.border}`, color: safeTheme.textSecondary,
                            padding: '0.5rem 1rem', borderRadius: '12px', cursor: 'pointer', fontWeight: '500',
                            display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem'
                        }}
                    >
                        <Mic size={14} /> Read Instructions
                    </button>
                </div>
            </div>

            {/* Mode Switcher */}
            <div style={{ display: 'flex', gap: '1rem', borderBottom: `1px solid ${safeTheme.border}` }}>
                <button
                    onClick={() => setActiveTab('write')}
                    style={{
                        padding: '1rem 0.5rem',
                        background: 'transparent',
                        border: 'none',
                        borderBottom: activeTab === 'write' ? `3px solid ${safeTheme.primary}` : '3px solid transparent',
                        color: activeTab === 'write' ? safeTheme.primary : safeTheme.muted,
                        fontWeight: activeTab === 'write' ? '700' : '500',
                        fontSize: '1rem',
                        cursor: 'pointer',
                        transition: 'color 0.2s'
                    }}
                >
                    Write / Upload Image
                </button>
                <button
                    onClick={() => setActiveTab('voice')}
                    style={{
                        padding: '1rem 0.5rem',
                        background: 'transparent',
                        border: 'none',
                        borderBottom: activeTab === 'voice' ? `3px solid ${safeTheme.primary}` : '3px solid transparent',
                        color: activeTab === 'voice' ? safeTheme.primary : safeTheme.muted,
                        fontWeight: activeTab === 'voice' ? '700' : '500',
                        fontSize: '1rem',
                        cursor: 'pointer',
                        display: 'flex', alignItems: 'center', gap: '6px',
                        transition: 'color 0.2s'
                    }}
                >
                    <Mic size={16} /> Voice Answer
                </button>
            </div>

            {/* WRITE MODE */}
            {activeTab === 'write' && (
                <div className="fade-in">
                    <label htmlFor="written-answer" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: safeTheme.text }}>Your Answer:</label>
                    <textarea
                        id="written-answer"
                        value={textResponse}
                        onChange={(e) => setTextResponse(e.target.value)}
                        placeholder="Type your answer here..."
                        style={{
                            width: '100%',
                            minHeight: '200px',
                            padding: '1rem',
                            borderRadius: '16px',
                            background: safeTheme.bgSection,
                            border: `1px solid ${safeTheme.border}`,
                            color: safeTheme.text,
                            fontSize: '1rem',
                            resize: 'vertical',
                            fontFamily: 'inherit',
                            marginBottom: '2rem',
                            lineHeight: '1.5',
                            outlineColor: safeTheme.primary
                        }}
                    />

                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: safeTheme.text }}>Attach Image (Optional):</label>

                    {!attachment ? (
                        <div style={{
                            border: `2px dashed ${safeTheme.border}`,
                            borderRadius: '16px',
                            padding: '2rem',
                            textAlign: 'center',
                            background: uploading ? 'rgba(143, 184, 162, 0.05)' : '#FFFFFF',
                            transition: 'all 0.2s ease'
                        }}>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleFileChange}
                                style={{ display: 'none' }}
                                id="image-upload"
                            />
                            <label
                                htmlFor="image-upload"
                                style={{
                                    cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '8px',
                                    background: '#FFFFFF', border: `1px solid ${safeTheme.border}`,
                                    padding: '0.6rem 1.2rem', borderRadius: '12px', color: safeTheme.textSecondary,
                                    fontWeight: '500', transition: 'all 0.2s'
                                }}
                                onMouseEnter={(e) => { e.target.style.borderColor = safeTheme.primary; e.target.style.color = safeTheme.primary }}
                                onMouseLeave={(e) => { e.target.style.borderColor = safeTheme.border; e.target.style.color = safeTheme.textSecondary }}
                            >
                                <Upload size={16} /> Select Image
                            </label>
                            {uploadError && !voiceAttachment && (
                                <div style={{ marginTop: '1rem', color: safeTheme.error }}>{uploadError}</div>
                            )}
                        </div>
                    ) : (
                        <div className="card" style={{ padding: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: safeTheme.primaryLight, border: `1px solid ${safeTheme.border}`, borderRadius: '16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                <ImageIcon size={24} color={safeTheme.primaryDark} />
                                <div>
                                    <div style={{ fontWeight: '600', color: safeTheme.primaryDark, fontSize: '1rem' }}>Image Attached</div>
                                    <div style={{ fontSize: '0.85rem', color: safeTheme.textSecondary }}>{attachment.name}</div>
                                </div>
                            </div>
                            <button onClick={removeAttachment} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: safeTheme.textSecondary }}><X size={20} /></button>
                        </div>
                    )}
                </div>
            )}

            {/* VOICE MODE */}
            {activeTab === 'voice' && (
                <div className="fade-in">
                    {/* Status Display */}
                    {status === 'COUNTDOWN' && (
                        <div style={{ textAlign: 'center', marginBottom: '1rem', padding: '1rem', background: '#FFF3CD', color: '#856404', borderRadius: '12px', fontWeight: 'bold' }}>
                            Recording in {timeLeft}...
                        </div>
                    )}
                    {status === 'RECORDING' && (
                        <div style={{ textAlign: 'center', marginBottom: '1rem', padding: '1rem', background: '#D4EDDA', color: '#155724', borderRadius: '12px', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                            <div className="pulsating-circle" style={{ width: '10px', height: '10px', background: 'red', borderRadius: '50%' }}></div>
                            Recording... Say "Stop Recording" to finish.
                            <button onClick={stopRecording} style={{ marginLeft: '10px', padding: '4px 8px', fontSize: '0.8rem', cursor: 'pointer' }}>Stop Now</button>
                        </div>
                    )}
                    {status === 'PROCESSING' && (
                        <div style={{ textAlign: 'center', marginBottom: '1rem', color: safeTheme.primary }}>Processing audio...</div>
                    )}

                    <p style={{ marginBottom: '1rem', color: safeTheme.textSecondary, fontSize: '1rem' }}>
                        Click the microphone below to record your answer. Speak clearly.
                    </p>

                    {!voiceAttachment ? (
                        <VoiceRecorder
                            onRecordingComplete={handleVoiceRecordingComplete}
                        />
                    ) : (
                        <div className="card" style={{ padding: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: safeTheme.primaryLight, border: `1px solid ${safeTheme.border}`, borderRadius: '16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                <Mic size={24} color={safeTheme.primaryDark} />
                                <div>
                                    <div style={{ fontWeight: '600', color: safeTheme.primaryDark, fontSize: '1rem' }}>Voice Answer Recorded</div>
                                    <div style={{ fontSize: '0.85rem', color: safeTheme.textSecondary }}>Ready to submit</div>
                                </div>
                            </div>
                            <button onClick={removeVoiceAttachment} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: safeTheme.textSecondary }}><X size={20} /></button>
                        </div>
                    )}

                    {uploading && <p style={{ textAlign: 'center', marginTop: '1rem', color: safeTheme.primary }}>Uploading recording...</p>}
                </div>
            )}

            {/* Submit Button */}
            <div style={{ marginTop: '2rem', textAlign: 'center' }}>
                <button
                    onClick={handleSubmit}
                    disabled={submitting || uploading}
                    style={{
                        fontSize: '1.1rem', padding: '0.75rem 3rem', display: 'inline-flex', alignItems: 'center', gap: '10px',
                        background: safeTheme.primary, color: '#FFFFFF', border: 'none', borderRadius: '16px',
                        cursor: (submitting || uploading) ? 'not-allowed' : 'pointer', fontWeight: '700',
                        boxShadow: '0 4px 12px rgba(143, 184, 162, 0.3)', transition: 'transform 0.2s',
                        opacity: (submitting || uploading) ? 0.7 : 1
                    }}
                    onMouseEnter={(e) => !(submitting || uploading) && (e.currentTarget.style.transform = 'translateY(-2px)')}
                    onMouseLeave={(e) => !(submitting || uploading) && (e.currentTarget.style.transform = 'translateY(0)')}
                >
                    {submitting ? 'Submitting...' : 'Submit Assignment'} <CheckCircle size={18} />
                </button>
            </div>
        </div>
    );
}
