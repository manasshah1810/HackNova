import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import useTTS from './useTTS';
import { EnrollmentService } from '../services/enrollmentService';

export default function useVoiceDashboard(user, classrooms = [], assignments = [], onLogout, onRefresh) {
    const { speak, isSpeaking, cancel: stopTTS } = useTTS();
    const navigate = useNavigate();

    const [isListening, setIsListening] = useState(false);
    const [mode, setMode] = useState('IDLE'); // IDLE, SELECTING_COURSE, JOINING_CLASS
    const recognitionRef = useRef(null);

    // Refs for accessing latest props in callbacks
    const classroomsRef = useRef(classrooms);
    const assignmentsRef = useRef(assignments);
    const userRef = useRef(user);
    const modeRef = useRef(mode);
    const isSpeakingRef = useRef(isSpeaking);
    const onRefreshRef = useRef(onRefresh);

    useEffect(() => { classroomsRef.current = classrooms; }, [classrooms]);
    useEffect(() => { assignmentsRef.current = assignments; }, [assignments]);
    useEffect(() => { userRef.current = user; }, [user]);
    useEffect(() => { modeRef.current = mode; }, [mode]);
    useEffect(() => { isSpeakingRef.current = isSpeaking; }, [isSpeaking]);
    useEffect(() => { onRefreshRef.current = onRefresh; }, [onRefresh]);

    const handleCommand = async (rawText) => {
        const text = rawText.toLowerCase().trim();
        const currentMode = modeRef.current;
        console.log("Voice Command:", text, "Mode:", currentMode);

        // --- MODE: JOINING CLASS (Expecting Code) ---
        if (currentMode === 'JOINING_CLASS') {
            if (text.includes('cancel') || text.includes('stop')) {
                speak("Join class cancelled.");
                setMode('IDLE');
                return;
            }

            // Heuristic to clean up code (e.g. "a b c 1 2 3" -> "ABC123")
            // Remove common filler words or spaces
            let code = text.replace(/space/g, '').replace(/\s+/g, '').toUpperCase();
            // Optional: Remove trailing punctuation if any
            code = code.replace(/[.,!?;:]$/, '');

            if (code.length < 5) { // Assuming codes are roughly 6 chars
                speak(`I heard ${code.split('').join(' ')}. That seems too short. Please say the code again clearly.`);
                return;
            }

            speak(`Trying to join class with code ${code.split('').join(' ')}...`); // Spell out code
            try {
                const result = await EnrollmentService.joinClassroomByCode(code, userRef.current);
                speak(`Successfully joined ${result.classroomName}!`);
                setMode('IDLE');
                if (onRefreshRef.current) onRefreshRef.current();
            } catch (err) {
                console.error(err);
                if (err.message.includes("already enrolled")) {
                    speak("You are already enrolled in that class.");
                } else if (err.message.includes("Invalid class code")) {
                    speak("Invalid code. Please try again.");
                } else {
                    speak("Failed to join. Please try saying the code again.");
                }
                // Remain in JOINING_CLASS mode to allow retry, unless user cancels
            }
            return;
        }

        // --- MODE: SELECTING COURSE (Expecting Number OR Name) ---
        // Note: We allow selecting by name even in IDLE mode effectively, 
        // but if we are specifically prompting for selection, we stick to this block heavily.
        if (currentMode === 'SELECTING_COURSE' || currentMode === 'IDLE') {

            // 1. Check for cancellation if in specific mode
            if (currentMode === 'SELECTING_COURSE' && (text.includes('cancel') || text.includes('back'))) {
                speak("Cancelled selection.");
                setMode('IDLE');
                return;
            }

            // 2. Direct Number Selection (Priority in SELECTING_COURSE mode)
            const number = parseInt(text);
            if (!isNaN(number) && currentMode === 'SELECTING_COURSE') {
                const index = number - 1;
                const course = classroomsRef.current[index];
                if (course) {
                    speak(`Opening ${course.name}`);
                    navigate(`/classroom/${course.id}`);
                    setMode('IDLE');
                    return;
                } else {
                    speak("Invalid number.");
                }
            }

            // 3. Name Matching (Fuzzy Check)
            // Logic: See if any course name is contained within the spoken text
            const matchedCourse = classroomsRef.current.find(c => text.includes(c.name.toLowerCase()));
            if (matchedCourse) {
                speak(`Opening ${matchedCourse.name}`);
                navigate(`/classroom/${matchedCourse.id}`);
                setMode('IDLE');
                return;
            }
        }

        // --- GLOBAL COMMANDS (Available in IDLE or SELECTING_COURSE) ---

        // LOGOUT
        if (text.includes('logout') || text.includes('log out')) {
            speak("Logging out. Goodbye.");
            if (onLogout) onLogout();
            return;
        }

        // LIST COURSES
        if (text.includes('courses') || text.includes('classes')) {
            stopTTS();
            if (classroomsRef.current.length === 0) {
                speak("You have no active courses.");
                return;
            }

            const list = classroomsRef.current.map((c, i) => `${i + 1}. ${c.name}`).join('. ');
            speak(`You have ${classroomsRef.current.length} courses. ${list}. Say the number or the name to open a course.`);
            setMode('SELECTING_COURSE');
            return;
        }

        // JOIN CLASS
        if (text.includes('join class') || text.includes('join a class')) {
            stopTTS();
            speak("Please say the class code clearly.");
            setMode('JOINING_CLASS');
            return;
        }

        // LIST ASSIGNMENTS
        if (text.includes('pending assignments') || text.includes('assignments')) {
            stopTTS();
            if (assignmentsRef.current.length === 0) {
                speak("None left. Great job!");
                return;
            }

            const list = assignmentsRef.current.map((a, i) => `${i + 1}. ${a.title}`).join('. ');
            speak(`Pending assignments. ${list}`);
            setMode('IDLE');
            return;
        }
    };

    // Initialize Recognition
    useEffect(() => {
        // 1. Check Disability Requirement
        const disability = userRef.current?.disability || '';
        if (disability.toLowerCase() !== 'blind') {
            return;
        }

        if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
            console.warn("Voice recognition not supported.");
            return;
        }

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';

        recognition.onstart = () => setIsListening(true);
        recognition.onend = () => {
            setIsListening(false);
            setTimeout(() => {
                if (!isSpeakingRef.current && recognitionRef.current) {
                    try { recognitionRef.current.start(); } catch (e) { }
                }
            }, 500);
        };

        recognition.onresult = (event) => {
            const last = event.results.length - 1;
            const text = event.results[last][0].transcript;
            handleCommand(text);
        };

        recognitionRef.current = recognition;

        // Initial Start
        try { recognition.start(); } catch (e) { }

        return () => {
            recognitionRef.current = null;
            recognition.abort();
        };
    }, []);

    // TTS / Mic Coordination
    useEffect(() => {
        const disability = userRef.current?.disability || '';
        if (disability.toLowerCase() !== 'blind') return;

        const recognition = recognitionRef.current;
        if (!recognition) return;

        if (isSpeaking) {
            try { recognition.stop(); } catch (e) { }
        } else {
            setTimeout(() => {
                if (!isListening && recognitionRef.current) {
                    try { recognitionRef.current.start(); } catch (e) { }
                }
            }, 500);
        }
    }, [isSpeaking]);

    return { isListening, mode };
}
