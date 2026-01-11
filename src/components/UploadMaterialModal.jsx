
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, UploadCloud, FileText, Music, Presentation, Check } from 'lucide-react';
import { MaterialService } from '../services/materialService';

export default function UploadMaterialModal({ isOpen, onClose, classroom, currentUser, onUploadSuccess }) {
    const [file, setFile] = useState(null);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState("");
    const [progress, setProgress] = useState(0); // Fake progress for UX

    if (!isOpen) return null;

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            const selectedFile = e.target.files[0];
            // Simple validation
            // Allowed: pdf, ppt, pptx, mp3, waav, m4a
            const allowedTypes = [
                'application/pdf',
                'application/vnd.ms-powerpoint',
                'application/vnd.openxmlformats-officedocument.presentationml.presentation',
                'audio/mpeg',
                'audio/wav',
                'audio/x-m4a'
            ];
            // We can also check extensions if mime type varies
            // But let's accept mostly everything for Hackathon or be lenient?
            // "PDF, PPT, or audio files" from prompt.

            setFile(selectedFile);
            if (!title) {
                // Auto-fill title
                setTitle(selectedFile.name.split('.')[0]);
            }
        }
    };

    const handleUpload = async (e) => {
        e.preventDefault();
        if (!file || !title) return;

        setUploading(true);
        setError("");
        setProgress(10);

        // Fake progress interval
        const interval = setInterval(() => {
            setProgress((prev) => {
                if (prev >= 90) return prev;
                return prev + 10;
            });
        }, 500);

        try {
            const metadata = {
                title,
                description,
                classroomId: classroom.id,
                classroomName: classroom.name,
                teacherId: currentUser.uid,
                teacherName: currentUser.name || currentUser.email
            };

            await MaterialService.uploadMaterial(metadata, file);

            clearInterval(interval);
            setProgress(100);

            setTimeout(() => {
                onUploadSuccess();
                onClose();
                // Reset form
                setFile(null);
                setTitle("");
                setDescription("");
                setUploading(false);
                setProgress(0);
            }, 1000);

        } catch (err) {
            clearInterval(interval);
            console.error(err);
            setError("Upload failed. Please check your connection and try again.");
            setUploading(false);
        }
    };

    return (
        <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.7)', zIndex: 1100,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            backdropFilter: 'blur(5px)'
        }}>
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="card"
                style={{ width: '100%', maxWidth: '500px', padding: '2rem', position: 'relative' }}
            >
                <button
                    onClick={onClose}
                    style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'transparent', color: 'var(--text-secondary)' }}
                >
                    <X size={24} />
                </button>

                <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <UploadCloud /> Upload Material
                </h2>

                {error && <div className="error-message">{error}</div>}

                {uploading ? (
                    <div style={{ textAlign: 'center', padding: '2rem 0' }}>
                        <div style={{ marginBottom: '1rem' }}>Uploading to secured storage...</div>
                        <div style={{ width: '100%', height: '8px', background: '#334155', borderRadius: '4px', overflow: 'hidden' }}>
                            <div style={{ width: `${progress}%`, height: '100%', background: 'var(--accent-primary)', transition: 'width 0.3s ease' }} />
                        </div>
                        <div style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{progress}%</div>
                    </div>
                ) : (
                    <form onSubmit={handleUpload}>
                        {/* File Drop Area */}
                        <div style={{
                            border: '2px dashed #475569',
                            borderRadius: '0.5rem',
                            padding: '2rem',
                            textAlign: 'center',
                            marginBottom: '1.5rem',
                            cursor: 'pointer',
                            background: file ? 'rgba(99, 102, 241, 0.05)' : 'transparent'
                        }}
                            onClick={() => document.getElementById('fileInput').click()}
                        >
                            <input
                                id="fileInput"
                                type="file"
                                style={{ display: 'none' }}
                                onChange={handleFileChange}
                                accept=".pdf,.ppt,.pptx,audio/*"
                            />

                            {file ? (
                                <div>
                                    <div style={{ color: 'var(--accent-primary)', marginBottom: '0.5rem' }}>
                                        <FileText size={32} />
                                    </div>
                                    <div style={{ fontWeight: '500' }}>{file.name}</div>
                                    <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                                        {(file.size / 1024 / 1024).toFixed(2)} MB
                                    </div>
                                </div>
                            ) : (
                                <div>
                                    <UploadCloud size={32} style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem' }} />
                                    <div style={{ color: 'var(--text-primary)' }}>Click to select a file</div>
                                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>PDF, PPT, or Audio</div>
                                </div>
                            )}
                        </div>

                        <div className="input-group">
                            <label className="label">Title</label>
                            <input
                                className="input-field"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Lecture 1: Introduction"
                                required
                            />
                        </div>

                        <div className="input-group">
                            <label className="label">Description (Optional)</label>
                            <textarea
                                className="input-field"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Brief overview of the content..."
                                rows={3}
                            />
                        </div>

                        <button className="btn btn-primary" style={{ width: '100%' }} disabled={!file || !title}>
                            Upload Material
                        </button>
                    </form>
                )}
            </motion.div>
        </div>
    );
}
