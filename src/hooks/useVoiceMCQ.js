
import { useState, useEffect, useRef } from 'react';
import useTTS from './useTTS';

export default function useVoiceMCQ(user, questions, activeIndex, setActiveIndex, answers, setAnswers, onSubmit) {
    const { speak, isSpeaking, cancel: stopTTS, speakSequence } = useTTS();
    const [isListening, setIsListening] = useState(false);

    // State to track flow
    // 'READING' -> 'IDLE' (Listening) -> 'CONFIRM_SUBMIT'
    const [flowState, setFlowState] = useState('IDLE');

    const recognitionRef = useRef(null);
    const questionsRef = useRef(questions);
    const activeIndexRef = useRef(activeIndex);
    const answersRef = useRef(answers);
    const flowStateRef = useRef(flowState);
    const userRef = useRef(user);

    // Keep refs active
    useEffect(() => { questionsRef.current = questions; }, [questions]);
    useEffect(() => { activeIndexRef.current = activeIndex; }, [activeIndex]);
    useEffect(() => { answersRef.current = answers; }, [answers]);
    useEffect(() => { flowStateRef.current = flowState; }, [flowState]);
    useEffect(() => { userRef.current = user; }, [user]);


    // --- Core Logic ---

    const readCurrentQuestion = () => {
        const q = questionsRef.current[activeIndexRef.current];
        if (!q) return;

        setFlowState('READING');
        const sequence = [
            `Question ${activeIndexRef.current + 1}.`,
            q.text,
            "Options are:",
            ...q.options.map(opt => `Option ${opt.index}. ${opt.text}`),
            "Say the option number or the answer to select."
        ];
        speakSequence(sequence);
        // After sequence finishes (useTTS handling is async but doesn't callback easy)
        // We rely on the Mic Loop to re-engage when speaking stops.
    };

    const handleCommand = (rawText) => {
        const text = rawText.toLowerCase().trim();
        console.log("MCQ Voice Command:", text);
        const currentIndex = activeIndexRef.current;
        const currentQ = questionsRef.current[currentIndex];

        // 1. REPEAT
        if (text.includes('repeat')) {
            stopTTS();
            readCurrentQuestion();
            return;
        }

        // 2. CONFIRM SUBMISSION FLOW
        if (flowStateRef.current === 'CONFIRM_SUBMIT') {
            if (['yes', 'submit', 'confirm', 'sure'].some(w => text.includes(w))) {
                speak("Submitting test now.");
                onSubmit();
                setFlowState('SUBMITTED');
            } else {
                speak("Submission cancelled. back to test.");
                setFlowState('IDLE');
            }
            return;
        }

        // 3. SUBMIT INITIATION
        if (text.includes('submit')) {
            // Check if all answered
            const total = questionsRef.current.length;
            const answered = Object.keys(answersRef.current).length;
            if (answered < total) {
                speak(`You have answered ${answered} out of ${total} questions. Are you sure you want to submit?`);
                setFlowState('CONFIRM_SUBMIT');
            } else {
                speak("All questions answered. Are you sure you want to submit?");
                setFlowState('CONFIRM_SUBMIT');
            }
            return;
        }

        // 4. NEXT / PREVIOUS (Explicit Navigation)
        if (text.includes('next') || text.includes('skip')) {
            if (currentIndex < questionsRef.current.length - 1) {
                setActiveIndex(currentIndex + 1);
            } else {
                speak("This is the last question. Say submit to finish.");
            }
            return;
        }
        if (text.includes('previous') || text.includes('back')) {
            if (currentIndex > 0) {
                setActiveIndex(currentIndex - 1);
            } else {
                speak("This is the first question.");
            }
            return;
        }

        // 5. SELECTION LOGIC
        if (currentQ) {
            let selectedIndex = null;

            // A. Check for "Option X" or just "X"
            // "Option 1", "Number 1", "One", "1"
            const numberMatch = text.match(/(?:option|number|answer)?\s*(\d+)/);
            if (numberMatch) {
                const num = parseInt(numberMatch[1]);
                if (currentQ.options.find(o => o.index === num)) {
                    selectedIndex = num;
                }
            }

            // B. Fuzzy Text Match
            // Sort options by length desc to avoid partial matches on "True" vs "True matches"
            if (selectedIndex === null) {
                const sortedOptions = [...currentQ.options].sort((a, b) => b.text.length - a.text.length);
                const match = sortedOptions.find(o => text.includes(o.text.toLowerCase()));
                if (match) selectedIndex = match.index;
            }

            // Perform Selection
            if (selectedIndex !== null) {
                setAnswers(prev => ({ ...prev, [currentQ.id]: selectedIndex }));
                speak(`Selected Option ${selectedIndex}.`);

                // Auto Advance Logic
                // "Should be confirmed and moved onto the next questions"
                setTimeout(() => {
                    if (currentIndex < questionsRef.current.length - 1) {
                        speak("Next question.");
                        setActiveIndex(currentIndex + 1);
                    } else {
                        speak("All questions answered. Say Submit to finish.");
                    }
                }, 1500); // Small delay to hear confirmation
                return;
            }
        }
    };


    // --- Effect Hooks ---

    // 1. Auto-Read on Question Change
    useEffect(() => {
        const disability = userRef.current?.disability || '';
        if (disability.toLowerCase() === 'blind' && questions.length > 0) {
            // Slight delay to ensure render
            const timer = setTimeout(() => {
                readCurrentQuestion();
            }, 500);
            return () => clearTimeout(timer);
        }
    }, [activeIndex, questions]); // Triggers when index changes


    // 2. Mic Loop
    useEffect(() => {
        const disability = userRef.current?.disability || '';
        if (disability.toLowerCase() !== 'blind') return;

        if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) return;
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';

        recognition.onstart = () => setIsListening(true);
        recognition.onend = () => {
            setIsListening(false);
            // Restart loops
            setTimeout(() => {
                if (!isSpeaking && recognitionRef.current) {
                    try { recognitionRef.current.start(); } catch (e) { }
                }
            }, 500);
        };
        recognition.onresult = (e) => {
            const last = e.results.length - 1;
            handleCommand(e.results[last][0].transcript);
        };

        recognitionRef.current = recognition;
        try { recognition.start(); } catch (e) { }

        return () => {
            recognitionRef.current = null;
            recognition.abort();
        };
    }, []);

    // 3. TTS Coordination (Pause mic while speaking)
    useEffect(() => {
        const disability = userRef.current?.disability || '';
        if (disability.toLowerCase() !== 'blind') return;

        const recognition = recognitionRef.current;
        if (!recognition) return;

        if (isSpeaking) {
            try { recognition.stop(); } catch (e) { }
        } else {
            // Restart mic when speech stops
            setTimeout(() => {
                if (!isListening && recognitionRef.current) {
                    try { recognitionRef.current.start(); } catch (e) { }
                }
            }, 500);
        }
    }, [isSpeaking]);

    return { isListening };
}
