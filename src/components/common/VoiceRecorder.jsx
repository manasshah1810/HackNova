import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Play, Trash2, RefreshCw } from 'lucide-react';

export default function VoiceRecorder({ onRecordingComplete, onDelete, isRecordingProp }) {
    const [isRecording, setIsRecording] = useState(false);
    const [audioBlob, setAudioBlob] = useState(null);
    const [audioUrl, setAudioUrl] = useState(null);
    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);

    // Optional: Allow parent to control recording state for keyboard shortcuts
    useEffect(() => {
        if (isRecordingProp !== undefined && isRecordingProp !== isRecording) {
            if (isRecordingProp) startRecording();
            else stopRecording();
        }
    }, [isRecordingProp]);

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorderRef.current = new MediaRecorder(stream);
            audioChunksRef.current = [];

            mediaRecorderRef.current.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    audioChunksRef.current.push(event.data);
                }
            };

            mediaRecorderRef.current.onstop = () => {
                const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                const url = URL.createObjectURL(blob);
                setAudioBlob(blob);
                setAudioUrl(url);
                if (onRecordingComplete) {
                    onRecordingComplete(blob);
                }

                // Stop all tracks to release mic
                stream.getTracks().forEach(track => track.stop());
            };

            mediaRecorderRef.current.start();
            setIsRecording(true);
        } catch (error) {
            console.error("Error accessing microphone:", error);
            alert("Could not access microphone. Please check permissions.");
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
        }
    };

    const deleteRecording = () => {
        setAudioBlob(null);
        setAudioUrl(null);
        if (onDelete) onDelete();
    };

    return (
        <div className="voice-recorder" style={{
            padding: '1.5rem',
            borderRadius: '1rem',
            background: isRecording ? 'rgba(239, 68, 68, 0.1)' : 'var(--bg-secondary)',
            border: isRecording ? '2px solid var(--error)' : '2px dashed var(--border-color)',
            textAlign: 'center',
            transition: 'all 0.3s ease'
        }}>

            {!audioBlob ? (
                <div>
                    <div style={{ marginBottom: '1rem', color: isRecording ? 'var(--error)' : 'var(--text-secondary)' }}>
                        {isRecording ? "Recording in progress..." : "Click microphone to start recording"}
                    </div>

                    {!isRecording ? (
                        <button
                            onClick={startRecording}
                            className="btn-icon"
                            style={{
                                width: '64px', height: '64px', borderRadius: '50%', background: 'var(--accent-primary)', color: '#fff',
                                display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', border: 'none',
                                boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3)'
                            }}
                            title="Start Recording"
                            aria-label="Start Voice Recording"
                        >
                            <Mic size={32} />
                        </button>
                    ) : (
                        <button
                            onClick={stopRecording}
                            className="pulse-animation"
                            style={{
                                width: '64px', height: '64px', borderRadius: '50%', background: 'var(--error)', color: '#fff',
                                display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', border: 'none',
                                boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)'
                            }}
                            title="Stop Recording"
                            aria-label="Stop Voice Recording"
                        >
                            <Square size={24} fill="currentColor" />
                        </button>
                    )}
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ fontSize: '0.9rem', color: 'var(--success)', fontWeight: '500' }}>Recording Captured</div>

                    <audio src={audioUrl} controls style={{ width: '100%', maxWidth: '300px' }} />

                    <div style={{ display: 'flex', gap: '1rem' }}>
                        <button
                            onClick={deleteRecording}
                            style={{
                                background: 'transparent', border: '1px solid var(--error)', color: 'var(--error)',
                                padding: '0.5rem 1rem', borderRadius: '0.5rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
                            }}
                        >
                            <Trash2 size={16} /> Delete & Retake
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
