
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import useTTS from './useTTS';

export default function useVoiceLogin(loginFunction) {
    const { speak, isSpeaking } = useTTS();
    const navigate = useNavigate();

    const [step, setStep] = useState('IDLE');
    const stepRef = useRef('IDLE');
    const [voiceData, setVoiceData] = useState({ email: '', password: '' });
    const voiceDataRef = useRef({ email: '', password: '' });

    const [isMicActive, setIsMicActive] = useState(false);
    const [error, setError] = useState(null);
    const recognitionRef = useRef(null);

    // Track TTS state in ref for event handlers
    const isSpeakingRef = useRef(isSpeaking);
    useEffect(() => { isSpeakingRef.current = isSpeaking; }, [isSpeaking]);

    // Keep refs active
    useEffect(() => { stepRef.current = step; }, [step]);
    useEffect(() => { voiceDataRef.current = voiceData; }, [voiceData]);

    const attemptLogin = async () => {
        try {
            await loginFunction(voiceDataRef.current.email, voiceDataRef.current.password);
            speak("Login successful.");
        } catch (err) {
            speak(`Login failed. ${err.message}. Please say your email to try again.`);
            setStep('LISTENING_EMAIL');
        }
    };

    const parsePassword = (text) => {
        let t = text.toLowerCase();
        t = t.replace(/capital\s+([a-z])/g, (_, c) => c.toUpperCase()); // "capital m" -> "M"
        t = t.replace(/underscore/g, '_');
        t = t.replace(/dash/g, '-');
        t = t.replace(/at the rate/g, '@');
        t = t.replace(/hash/g, '#');
        t = t.replace(/\s+/g, ''); // Remove spaces
        return t;
    };

    const handleInput = (rawText) => {
        const text = rawText.trim();
        const lowerText = text.toLowerCase();
        const currentStep = stepRef.current;

        console.log("Processing:", text, "Step:", currentStep);

        // Global Navigation
        if (lowerText.includes("sign up") || lowerText.includes("create account")) {
            speak("Navigating to sign up page.");
            navigate('/signup');
            return;
        }

        const isAffirmative = ['yes', 'confirm', 'confirmed', 'okay', 'done', 'correct', 'right', 'yeah'].some(w => lowerText.includes(w));

        if (currentStep === 'ASK_BLIND_CHECK') {
            const isLogicActive = isAffirmative || lowerText.includes("visually impaired");

            if (isLogicActive) {
                speak("Voice mode enabled. Please say your email address.");
                setStep('LISTENING_EMAIL');
            } else {
                speak("Voice mode disabled.");
                setStep('IDLE');
            }
        }
        else if (currentStep === 'LISTENING_EMAIL') {
            // Email formatting: Handle "at the rate" first, then "at"
            let processedEmail = lowerText
                .replace(/at\s+the\s+rate/g, '@')
                .replace(/\s+at\s+/g, '@')
                .replace(/\s+dot\s+/g, '.')
                .replace(/\s+/g, ''); // Remove remaining spaces

            setVoiceData(prev => ({ ...prev, email: processedEmail }));
            speak(`You said ${processedEmail}. Is this correct?`);
            setStep('CONFIRMING_EMAIL');
        }
        else if (currentStep === 'CONFIRMING_EMAIL') {
            if (isAffirmative) {
                speak("Great. Say your password. You can say 'Capital' for uppercase or 'Underscore' for symbols.");
                setStep('LISTENING_PASSWORD');
            } else {
                speak("Okay, say email again.");
                setStep('LISTENING_EMAIL');
            }
        }
        else if (currentStep === 'LISTENING_PASSWORD') {
            const parsedPass = parsePassword(text);
            setVoiceData(prev => ({ ...prev, password: parsedPass }));
            speak(`Password received. Confirm?`);
            setStep('CONFIRMING_PASSWORD');
        }
        else if (currentStep === 'CONFIRMING_PASSWORD') {
            if (isAffirmative) {
                speak("Logging in.");
                setStep('ATTEMPTING_LOGIN');
                attemptLogin();
            } else {
                speak("Say password again.");
                setStep('LISTENING_PASSWORD');
            }
        }
    };

    // Initialize Recognition
    useEffect(() => {
        if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
            setError("Voice recognition not supported.");
            return;
        }

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        recognition.continuous = false; // Turn-based input
        recognition.interimResults = false;
        recognition.lang = 'en-US';

        recognition.onstart = () => setIsMicActive(true);
        recognition.onend = () => {
            setIsMicActive(false);
            // Auto-restart if in flow and TTS is quiet
            setTimeout(() => {
                if (stepRef.current !== 'IDLE' && !isSpeakingRef.current && recognitionRef.current) {
                    try { recognitionRef.current.start(); } catch (e) { }
                }
            }, 100);
        };

        recognition.onresult = (event) => {
            const last = event.results.length - 1;
            const text = event.results[last][0].transcript;
            handleInput(text);
        };

        recognition.onerror = (e) => {
            console.error("Mic Error:", e.error);
            if (e.error === 'not-allowed') setError("Microphone access denied.");
        };

        recognitionRef.current = recognition;

        return () => {
            recognition.onend = null; // Prevent restart loop
            recognition.onerror = null;
            recognitionRef.current = null;
            recognition.abort();
        };
    }, []);

    // Control matching TTS
    useEffect(() => {
        const recognition = recognitionRef.current;
        if (!recognition) return;

        if (isSpeaking) {
            try { recognition.stop(); } catch (e) { }
        } else {
            if (step !== 'IDLE') {
                // Delay start to avoid picking up tail of TTS
                setTimeout(() => {
                    try { recognition.start(); } catch (e) { }
                }, 200);
            }
        }
    }, [isSpeaking, step]);

    // Watchdog to ensure Mic stays active when needed
    useEffect(() => {
        const interval = setInterval(() => {
            if (stepRef.current !== 'IDLE' && !isSpeakingRef.current && !isMicActive && recognitionRef.current) {
                console.log("Watchdog: Restarting stalled microphone in Login...");
                try { recognitionRef.current.start(); } catch (e) { }
            }
        }, 2000);
        return () => clearInterval(interval);
    }, [isMicActive]);

    const startVoiceFlow = () => {
        speak("Are you visually impaired? Say yes to enable voice assistance.");
        setStep('ASK_BLIND_CHECK');
    };

    return { startVoiceFlow, voiceData, step, error, isMicActive };
}
