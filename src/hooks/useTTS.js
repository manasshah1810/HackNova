import { useState, useEffect, useRef, useCallback } from 'react';

export default function useTTS() {
    const [isSpeaking, setIsSpeaking] = useState(false);
    const synth = window.speechSynthesis;
    const currentUtterance = useRef(null);

    // Cancel speech on unmount
    useEffect(() => {
        return () => {
            if (synth) synth.cancel();
        };
    }, [synth]);

    const speak = useCallback((text, onEndCallback = null) => {
        if (!synth) return;

        // Cancel existing
        synth.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        currentUtterance.current = utterance;

        // Configuration (Could be parameterized)
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        utterance.volume = 1.0;

        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => {
            setIsSpeaking(false);
            if (onEndCallback) onEndCallback();
        };
        utterance.onerror = (e) => {
            if (e.error === 'interrupted' || e.error === 'canceled') {
                // Expected when switching texts quickly
                setIsSpeaking(false);
                return;
            }
            console.error("TTS Error:", e);
            setIsSpeaking(false);
        };

        synth.speak(utterance);
    }, [synth]);

    const cancel = useCallback(() => {
        if (synth) {
            synth.cancel();
            setIsSpeaking(false);
        }
    }, [synth]);

    const speakSequence = useCallback(async (texts) => {
        if (!synth) return;
        synth.cancel();

        // Recursively speak array
        const speakNext = (index) => {
            if (index >= texts.length) {
                setIsSpeaking(false);
                return;
            }

            const text = texts[index];
            if (!text) {
                speakNext(index + 1);
                return;
            }

            const utterance = new SpeechSynthesisUtterance(text);
            utterance.rate = 0.9; // Slightly slower for comprehension

            utterance.onstart = () => setIsSpeaking(true);
            utterance.onend = () => {
                // Check if we should continue (user might have stopped)
                // We'll rely on global cancel to break this chain if needed, 
                // but SpeechSynthesis queue usually handles sequence if we just 'speak' them all.
                // However, queuing all at once doesn't allow dynamic 'pause' between them easily if we want purely JS control.
                // Actually, native queue is best for "read this THEN this".
                // But native queue doesn't accept "pauses" easily without empty utterances or special chars.
                // We'll trust the callback chain for controlled pauses.
                setTimeout(() => speakNext(index + 1), 500); // 500ms pause between sections
            };

            synth.speak(utterance);
        };

        speakNext(0);

    }, [synth]);

    return { speak, speakSequence, cancel, isSpeaking };
}
