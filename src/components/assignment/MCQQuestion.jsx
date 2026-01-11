import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Volume2, StopCircle } from 'lucide-react';
import useTTS from '../../hooks/useTTS';

/**
 * MCQQuestion Component
 * Renders a single Multiple Choice Question with numeric options.
 * Accessible for Blind (Screen Readers) and Motor Impaired (Keyboard).
 * Now supports TTS.
 */
export default function MCQQuestion({ question, selectedParam, onSelect, questionIndex, isActive, theme, disableAutoRead }) {
    const { speakSequence, cancel, isSpeaking } = useTTS();
    const [hasReadInitially, setHasReadInitially] = useState(false);

    // Fallback theme if not provided
    const safeTheme = theme || {
        bgSection: '#FAFAF7',
        border: '#E3E5DF',
        primary: '#8FB8A2',
        primaryLight: '#DCEBE3',
        text: '#2F2F2F',
        textSecondary: '#4A4A4A',
        bgMain: '#FFFFFF'
    };

    // Construct the text sequence for reading
    const readQuestion = () => {
        const sequence = [
            `Question ${questionIndex + 1}.`,
            question.text,
            ...question.options.map(opt => `Option ${opt.index}: ${opt.text}`),
            "Press 1, 2, 3, or 4 to select your answer."
        ];
        speakSequence(sequence);
    };

    // Handle Active State (Auto-read if desired, or just setup cues)
    useEffect(() => {
        if (disableAutoRead) return; // Hook handles reading

        if (isActive && !hasReadInitially) {
            readQuestion();
            setHasReadInitially(true); // Don't loop read
        } else if (!isActive) {
            cancel();
            setHasReadInitially(false); // Reset for next time we come back?
        }
    }, [isActive, disableAutoRead]);

    return (
        <div
            id={`question-${question.id}`}
            className="card"
            style={{
                padding: '1.5rem',
                marginBottom: '1.5rem',
                border: `1px solid ${isActive ? safeTheme.primary : safeTheme.border}`,
                borderRadius: '24px',
                scrollMarginTop: '120px',
                background: isActive ? '#FFFFFF' : safeTheme.bgSection,
                boxShadow: isActive ? `0 8px 30px -10px rgba(143, 184, 162, 0.4)` : 'none',
                transition: 'all 0.3s ease',
                position: 'relative'
            }}
            role="group"
            aria-labelledby={`q-text-${question.id}`}
        >
            {isActive && <div style={{
                position: 'absolute', top: 0, left: 0, bottom: 0, width: '6px',
                background: safeTheme.primary, borderTopLeftRadius: '24px', borderBottomLeftRadius: '24px'
            }} />}

            {/* Header: Question Number & Marks */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', color: safeTheme.textSecondary, fontSize: '0.9rem', fontWeight: '500' }}>
                <span style={{ color: isActive ? safeTheme.primary : safeTheme.textSecondary, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    Question {questionIndex + 1}
                    {isActive && <span style={{ fontSize: '0.75rem', background: safeTheme.primaryLight, color: safeTheme.primaryDark, padding: '2px 8px', borderRadius: '10px' }}>Current</span>}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <button
                        onClick={(e) => { e.stopPropagation(); isSpeaking ? cancel() : readQuestion(); }}
                        className="btn-icon"
                        style={{
                            background: 'transparent',
                            border: `1px solid ${safeTheme.border}`,
                            borderRadius: '50%',
                            width: '32px', height: '32px',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            cursor: 'pointer',
                            color: isSpeaking ? safeTheme.primary : safeTheme.muted,
                            transition: 'all 0.2s'
                        }}
                        title={isSpeaking ? "Stop Reading" : "Read Question"}
                    >
                        {isSpeaking ? <StopCircle size={16} /> : <Volume2 size={16} />}
                    </button>
                    <span>{question.marks} Marks</span>
                </div>
            </div>

            {/* Question Text */}
            <h3
                id={`q-text-${question.id}`}
                style={{ fontSize: '1.25rem', marginBottom: '1.5rem', lineHeight: '1.5', color: safeTheme.text, fontWeight: '600' }}
            >
                {question.text}
            </h3>

            {/* Options Grid */}
            <div role="radiogroup" style={{ display: 'grid', gap: '1rem' }}>
                {question.options.map((option) => {
                    const isSelected = selectedParam === option.index;
                    return (
                        <div
                            key={option.index}
                            onClick={() => onSelect(option.index)}
                            role="radio"
                            aria-checked={isSelected}
                            tabIndex={isActive ? 0 : -1}
                            className={`option-card ${isSelected ? 'selected' : ''}`}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                padding: '1rem',
                                borderRadius: '16px',
                                background: isSelected ? safeTheme.primaryLight : '#FFFFFF',
                                border: `2px solid ${isSelected ? safeTheme.primary : safeTheme.border}`,
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                                boxShadow: isSelected ? 'none' : '0 2px 4px rgba(0,0,0,0.02)'
                            }}
                        >
                            {/* Numeric Badge */}
                            <div style={{
                                width: '32px', height: '32px',
                                borderRadius: '10px',
                                background: isSelected ? safeTheme.primary : '#F5F5F5',
                                color: isSelected ? '#FFFFFF' : safeTheme.textSecondary,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontWeight: '700',
                                fontSize: '1rem',
                                marginRight: '1rem',
                                flexShrink: 0,
                                transition: 'background 0.2s'
                            }}>
                                {option.index}
                            </div>

                            <span style={{ flex: 1, fontSize: '1rem', color: isSelected ? safeTheme.text : safeTheme.textSecondary, fontWeight: isSelected ? '600' : '400' }}>
                                {option.text}
                            </span>

                            {isSelected && (
                                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
                                    <Check size={20} color={safeTheme.primaryDark} strokeWidth={3} />
                                </motion.div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
