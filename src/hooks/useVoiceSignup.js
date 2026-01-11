
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import useTTS from './useTTS';

export default function useVoiceSignup(signupFunction) {
    const { speak, isSpeaking } = useTTS();
    const navigate = useNavigate();

    const [step, setStep] = useState('IDLE');
    const stepRef = useRef('IDLE');

    const [voiceData, setVoiceData] = useState({
        name: '', email: '', password: '', role: 'STUDENT', disability: 'None'
    });
    const voiceDataRef = useRef({ name: '', email: '', password: '', role: 'STUDENT', disability: 'None' });

    const [isMicActive, setIsMicActive] = useState(false);
    const [error, setError] = useState(null);
    const recognitionRef = useRef(null);

    // Track TTS state in ref for event handlers
    const isSpeakingRef = useRef(isSpeaking);
    useEffect(() => { isSpeakingRef.current = isSpeaking; }, [isSpeaking]);

    // Keep refs active
    useEffect(() => { stepRef.current = step; }, [step]);
    useEffect(() => { voiceDataRef.current = voiceData; }, [voiceData]);

    const attemptSignup = async () => {
        try {
            const d = voiceDataRef.current;
            await signupFunction(d.email, d.password, d.role, d.name, d.disability);
            speak("Account created successfully. Welcome!");
        } catch (err) {
            speak(`Signup failed. ${err.message}. Please say your name to start over.`);
            setStep('LISTENING_NAME');
        }
    };

    const parsePassword = (text) => {
        let t = text.toLowerCase();
        t = t.replace(/capital\s+([a-z])/g, (_, c) => c.toUpperCase());
        t = t.replace(/underscore/g, '_');
        t = t.replace(/dash/g, '-');
        t = t.replace(/at the rate/g, '@');
        t = t.replace(/hash/g, '#');
        t = t.replace(/\s+/g, '');
        return t;
    };

    const handleInput = (rawText) => {
        const text = rawText.trim();
        const lowerText = text.toLowerCase();
        const currentStep = stepRef.current;

        console.log("Processing:", text, "Step:", currentStep);

        // Global Navigation
        if (lowerText.includes("sign up") || lowerText.includes("create account")) {
            // Already on signup, maybe do nothing?
        }
        if (lowerText.includes("login") || lowerText.includes("log in")) {
            speak("Navigating to login page.");
            navigate('/login');
            return;
        }

        const isAffirmative = ['yes', 'confirm', 'confirmed', 'okay', 'done', 'correct', 'right', 'yeah', 'sure'].some(w => lowerText.includes(w));

        // State Machine
        if (currentStep === 'ASK_BLIND_CHECK') {
            const isLogicActive = isAffirmative || lowerText.includes("visual") || lowerText.includes("visually") || lowerText.includes("impaired");

            if (isLogicActive) {
                speak("Voice mode enabled. Please say your full name.");
                setStep('LISTENING_NAME');
            } else {
                speak("Voice mode disabled.");
                setStep('IDLE');
            }
        }
        else if (currentStep === 'LISTENING_NAME') {
            setVoiceData(prev => ({ ...prev, name: text }));
            speak(`You said ${text}. Confirm?`);
            setStep('CONFIRMING_NAME');
        }
        else if (currentStep === 'CONFIRMING_NAME') {
            if (isAffirmative) {
                speak("Great. Say your email address.");
                setStep('LISTENING_EMAIL');
            } else {
                speak("Say your name again.");
                setStep('LISTENING_NAME');
            }
        }
        else if (currentStep === 'LISTENING_EMAIL') {
            let processedEmail = lowerText
                .replace(/at\s+the\s+rate/g, '@')
                .replace(/\s+at\s+/g, '@')
                .replace(/\s+dot\s+/g, '.')
                .replace(/\s+/g, '');
            setVoiceData(prev => ({ ...prev, email: processedEmail }));
            speak(`You said ${processedEmail}. Confirm?`);
            setStep('CONFIRMING_EMAIL');
        }
        else if (currentStep === 'CONFIRMING_EMAIL') {
            if (isAffirmative) {
                speak("Great. Say your password. You can use Capital or Underscore.");
                setStep('LISTENING_PASSWORD');
            } else {
                speak("Say email again.");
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
                speak("Okay. Now for Role. Say 1 for Student, or 2 for Teacher.");
                setStep('LISTENING_ROLE');
            } else {
                speak("Say password again.");
                setStep('LISTENING_PASSWORD');
            }
        }
        else if (currentStep === 'LISTENING_ROLE') {
            let selected = null;
            if (lowerText.includes('1') || lowerText.includes('one') || lowerText.includes('student')) selected = 'STUDENT';
            else if (lowerText.includes('2') || lowerText.includes('two') || lowerText.includes('teacher')) selected = 'TEACHER';

            if (selected) {
                setVoiceData(prev => ({ ...prev, role: selected }));
                speak(`You chose ${selected}. Confirm?`);
                setStep('CONFIRMING_ROLE');
            } else {
                speak("Please say 1 for Student or 2 for Teacher.");
            }
        }
        else if (currentStep === 'CONFIRMING_ROLE') {
            if (isAffirmative) {
                speak("Lastly, Accessibility Needs. Say 1 for None, 2 for ADHD, 3 for Deaf, 4 for Blind, or 5 for Mute.");
                setStep('LISTENING_NEEDS');
            } else {
                speak("Say 1 for Student or 2 for Teacher.");
                setStep('LISTENING_ROLE');
            }
        }
        else if (currentStep === 'LISTENING_NEEDS') {
            // Options: 1. None, 2. ADHD, 3. Deaf, 4. Blind, 5. Mute
            const map = [
                { keys: ['1', 'one', 'none'], val: 'None' },
                { keys: ['2', 'two', 'adhd'], val: 'ADHD' },
                { keys: ['3', 'three', 'deaf'], val: 'Deaf' },
                { keys: ['4', 'four', 'blind'], val: 'Blind' },
                { keys: ['5', 'five', 'mute'], val: 'Mute' }
            ];

            let selected = null;
            for (const item of map) {
                if (item.keys.some(k => lowerText.includes(k))) {
                    selected = item.val;
                    break;
                }
            }

            if (selected) {
                setVoiceData(prev => ({ ...prev, disability: selected }));
                speak(`You chose ${selected}. Confirm?`);
                setStep('CONFIRMING_NEEDS');
            } else {
                speak("Please choose a number from 1 to 5.");
            }
        }
        else if (currentStep === 'CONFIRMING_NEEDS') {
            if (isAffirmative) {
                speak("Creating your account. Please wait.");
                setStep('ATTEMPTING_SIGNUP');
                attemptSignup();
            } else {
                speak("Say your accessibility need again.");
                setStep('LISTENING_NEEDS');
            }
        }
    };

    // Initialize Recognition (Matched to Login)
    useEffect(() => {
        if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
            setError("Voice recognition not supported.");
            return;
        }

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';

        recognition.onstart = () => setIsMicActive(true);
        recognition.onend = () => {
            setIsMicActive(false);
            // Auto-restart logic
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
            recognition.onend = null;
            recognition.onerror = null;
            recognitionRef.current = null;
            recognition.abort();
        };
    }, []);

    // Control matching TTS (Matched to Login)
    useEffect(() => {
        const recognition = recognitionRef.current;
        if (!recognition) return;

        if (isSpeaking) {
            try { recognition.stop(); } catch (e) { }
        } else {
            if (step !== 'IDLE') {
                setTimeout(() => {
                    try { recognition.start(); } catch (e) { }
                }, 200);
            }
        }
    }, [isSpeaking, step]);

    // Watchdog
    useEffect(() => {
        const interval = setInterval(() => {
            if (stepRef.current !== 'IDLE' && !isSpeakingRef.current && !isMicActive && recognitionRef.current) {
                console.log("Watchdog: Restarting stalled microphone in Signup...");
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
