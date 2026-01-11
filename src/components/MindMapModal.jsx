import React, { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';
import { X, RefreshCw, Share2 } from 'lucide-react';
import { AIService } from '../services/aiService';
import { motion, AnimatePresence } from 'framer-motion';

// Initialize mermaid with ADHD-Safe Theme
mermaid.initialize({
    startOnLoad: false,
    theme: 'base',
    securityLevel: 'loose',
    fontFamily: '"Inter", sans-serif',
    themeVariables: {
        primaryColor: '#FAFAF7', // Warm Off-White (Nodes)
        primaryTextColor: '#2F2F2F', // Dark Grey (Text)
        primaryBorderColor: '#8FB8A2', // Sage Green (Borders)
        lineColor: '#8FB8A2', // Sage Green (Lines)
        secondaryColor: '#EEEFEA', // Light Grey-White
        tertiaryColor: '#FFFFFF', // Pure White
        fontFamily: '"Inter", sans-serif'
    },
    mindmap: {
        useMaxWidth: false,
        padding: 50
    }
});

export default function MindMapModal({ isOpen, onClose, contextText, title }) {
    const [loading, setLoading] = useState(true);
    const [chartCode, setChartCode] = useState("");
    const [error, setError] = useState(null);
    const chartRef = useRef(null);

    // Theme Constants - Sage Green Focus
    const THEME = {
        bgOverlay: 'rgba(255, 255, 255, 0.95)', // White overlay
        bgModal: '#FAFAF7', // Warm Off-White
        bgHeader: '#FAFAF7',
        bgCanvas: '#FFFFFF', // Pure White for clarity
        text: '#2F2F2F', // Primary Text
        muted: '#7A7A7A', // Muted Text
        border: '#E3E5DF', // Soft Border
        primary: '#8FB8A2', // Sage Green (Primary Accent)
        primaryDark: '#5F8F77', // Darker Sage for text/icons
        primaryLight: '#DCEBE3', // Light Sage for hover
        error: '#E58B7B', // Soft Coral
        buttonText: '#FFFFFF'
    };

    useEffect(() => {
        if (isOpen && contextText) {
            generateMap();
        }
    }, [isOpen, contextText]);

    const generateMap = async () => {
        setLoading(true);
        setError(null);
        setChartCode("");
        if (chartRef.current) chartRef.current.innerHTML = '';

        try {
            // 1. Ask AI for Mermaid Code
            const code = await AIService.generateMindMap(contextText);
            setChartCode(code);
        } catch (err) {
            console.error(err);
            setError("Failed to generate mind map. Please try again.");
            setLoading(false);
        }
    };

    useEffect(() => {
        const renderDiagram = async () => {
            if (!chartCode || !chartRef.current) return;

            try {
                const id = `mermaid-${Date.now()}`;
                // 2. Render Mermaid
                const { svg } = await mermaid.render(id, chartCode);
                if (chartRef.current) {
                    chartRef.current.innerHTML = svg;
                    setLoading(false); // Done
                }
            } catch (err) {
                console.error("Mermaid Render Error:", err);
                setError("Could not render the visual map. The AI output was invalid.");
                setLoading(false);
            }
        };

        if (chartCode) {
            renderDiagram();
        }
    }, [chartCode]);

    if (!isOpen) return null;

    return (
        <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: THEME.bgOverlay, backdropFilter: 'blur(5px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000
        }}>
            <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                style={{
                    background: THEME.bgModal, width: '90vw', height: '90vh',
                    borderRadius: '24px', border: `1px solid ${THEME.border}`,
                    display: 'flex', flexDirection: 'column', overflow: 'hidden',
                    boxShadow: '0 20px 40px rgba(0,0,0,0.08)' // Softer shadow
                }}
            >
                {/* Header */}
                <div style={{
                    padding: '1.5rem', borderBottom: `1px solid ${THEME.border}`,
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    background: THEME.bgHeader
                }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: '700', color: THEME.text, margin: 0, letterSpacing: '-0.02em' }}>Study Mind Map</h2>
                        <span style={{ fontSize: '0.9rem', color: THEME.muted }}>{title}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '1rem' }}>
                        {!loading && !error && (
                            <button
                                onClick={generateMap}
                                style={{
                                    display: 'flex', alignItems: 'center', gap: '8px',
                                    background: '#FFFFFF', border: `1px solid ${THEME.border}`,
                                    padding: '0.6rem 1.2rem', borderRadius: '12px',
                                    fontWeight: '600', color: THEME.primaryDark, cursor: 'pointer',
                                    transition: 'all 0.2s'
                                }}
                                onMouseEnter={(e) => { e.currentTarget.style.borderColor = THEME.primary; e.currentTarget.style.background = THEME.primaryLight; }}
                                onMouseLeave={(e) => { e.currentTarget.style.borderColor = THEME.border; e.currentTarget.style.background = '#FFFFFF'; }}
                                title="Regenerate"
                            >
                                <RefreshCw size={18} /> Regenerate
                            </button>
                        )}
                        <button
                            onClick={onClose}
                            style={{
                                background: 'transparent', border: 'none', cursor: 'pointer', color: THEME.muted,
                                padding: '8px', borderRadius: '50%'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.background = '#EEEFEA'}
                            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                        >
                            <X size={24} />
                        </button>
                    </div>
                </div>

                {/* Canvas */}
                <div style={{
                    flex: 1, overflow: 'auto', position: 'relative',
                    background: THEME.bgCanvas,
                    color: THEME.text
                }}>

                    {loading && (
                        <div style={{
                            position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
                            alignItems: 'center', justifyContent: 'center', gap: '1.5rem',
                            background: 'rgba(255,255,255,0.95)', zIndex: 10
                        }}>
                            <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
                            >
                                <RefreshCw size={48} color={THEME.primary} />
                            </motion.div>
                            <div style={{ textAlign: 'center' }}>
                                <p style={{ fontWeight: '600', fontSize: '1.2rem', color: THEME.text, marginBottom: '0.5rem' }}>Analyzing Document...</p>
                                <p style={{ fontSize: '1rem', color: THEME.muted }}>Generating conceptual map</p>
                            </div>
                        </div>
                    )}

                    {error && (
                        <div style={{
                            padding: '3rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem',
                            marginTop: '5%'
                        }}>
                            <p style={{ color: THEME.error, fontSize: '1.1rem', fontWeight: '500' }}>{error}</p>
                            <button
                                onClick={generateMap}
                                style={{
                                    background: THEME.primary, color: '#FFFFFF',
                                    border: 'none', padding: '0.75rem 1.5rem', borderRadius: '12px',
                                    fontWeight: '600', cursor: 'pointer',
                                    boxShadow: '0 4px 6px rgba(143, 184, 162, 0.2)'
                                }}
                            >
                                Try Again
                            </button>
                            {chartCode && (
                                <details style={{ width: '100%', maxWidth: '600px', background: THEME.bgModal, padding: '1.5rem', borderRadius: '12px', border: `1px solid ${THEME.border}` }}>
                                    <summary style={{ cursor: 'pointer', color: THEME.muted, fontWeight: '500' }}>View Raw Mermaid Code</summary>
                                    <pre style={{ fontSize: '0.85rem', marginTop: '1rem', whiteSpace: 'pre-wrap', color: THEME.text }}>{chartCode}</pre>
                                </details>
                            )}
                        </div>
                    )}

                    {/* Diagram Container */}
                    <div
                        ref={chartRef}
                        className="mermaid-container"
                        style={{
                            padding: '4rem', minHeight: '100%', display: 'flex',
                            justifyContent: 'center', alignItems: 'flex-start'
                        }}
                    />
                </div>
            </motion.div>
        </div>
    );
}
