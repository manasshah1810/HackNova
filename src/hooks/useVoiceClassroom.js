
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import useTTS from './useTTS';

export default function useVoiceClassroom(user, materials = [], assignments = [], classroomId, onOpenReader) {
    const { speak, isSpeaking, cancel: stopTTS } = useTTS();
    const navigate = useNavigate();

    const [isListening, setIsListening] = useState(false);
    const recognitionRef = useRef(null);

    // Refs for latest data
    const materialsRef = useRef(materials);
    const assignmentsRef = useRef(assignments);
    const userRef = useRef(user);
    const isSpeakingRef = useRef(isSpeaking);
    const onOpenReaderRef = useRef(onOpenReader);

    useEffect(() => { materialsRef.current = materials; }, [materials]);
    useEffect(() => { assignmentsRef.current = assignments; }, [assignments]);
    useEffect(() => { userRef.current = user; }, [user]);
    useEffect(() => { isSpeakingRef.current = isSpeaking; }, [isSpeaking]);
    useEffect(() => { onOpenReaderRef.current = onOpenReader; }, [onOpenReader]);

    const handleCommand = (rawText) => {
        const text = rawText.toLowerCase().trim();
        console.log("Classroom Voice Command:", text);

        if (text.includes('stop') || text.includes('quiet') || text.includes('cancel')) {
            stopTTS();
            return;
        }

        // 1. "Name/List all study materials"
        if (text.includes('list all study materials') || text.includes('name all study materials') || text.includes('list study materials')) {
            stopTTS();
            const mats = materialsRef.current;
            if (mats.length === 0) {
                speak("There are no study materials in this classroom.");
                return;
            }
            const names = mats.map((m, i) => `${i + 1}. ${m.title}`).join('. ');
            speak(`Here are the study materials: ${names}. Say a name to open it.`);
            return;
        }

        // 2. "Name/List all assignments"
        if (text.includes('list of all assignments') || text.includes('name all assignments') || text.includes('list assignments')) {
            stopTTS();
            const assigns = assignmentsRef.current;
            if (assigns.length === 0) {
                speak("There are no assignments.");
                return;
            }
            const names = assigns.map((a, i) => `${i + 1}. ${a.title}`).join('. ');
            speak(`Here are the assignments: ${names}. Say 'Assignment' followed by the name to open one.`);
            return;
        }

        // 3. Open Specific Assignment: "Assignment [Name]"
        if (text.startsWith('assignment')) {
            stopTTS();
            const queryName = text.replace('assignment', '').trim();
            if (!queryName) return;

            const target = assignmentsRef.current.find(a => a.title.toLowerCase().includes(queryName));
            if (target) {
                if (target.status !== 'PUBLISHED') {
                    speak(`Assignment ${target.title} is not available.`);
                    return;
                }
                speak(`Opening assignment: ${target.title}`);
                navigate(`/classroom/${classroomId}/assignment/${target.id}`);
            } else {
                speak(`I couldn't find an assignment named ${queryName}.`);
            }
            return;
        }

        // 4. "Ask AI" for a material: "[Material Name] ask ai"
        if (text.includes('ask ai')) {
            stopTTS();
            // Remove 'ask ai' from text to find the name
            // e.g. "Physics Chapter 1 ask ai" -> "Physics Chapter 1"
            const queryName = text.replace('ask ai', '').trim();
            const target = materialsRef.current.find(m => m.title.toLowerCase().includes(queryName));

            if (target) {
                if (!target.processingStatus?.textExtracted) {
                    speak(`Sorry, ${target.title} is not yet processed for AI features.`);
                    return;
                }
                speak(`Opening AI chat for ${target.title}`);
                navigate(`/material/view/${target.id}`);
            } else {
                // Heuristic: Check if they just said "Ask AI" without a name, maybe assume last selected? 
                // For now, prompt them.
                speak("Which material would you like to ask AI about?");
            }
            return;
        }

        // 5. Read Study Material (Basic Name match)
        const matchedMaterial = materialsRef.current.find(m => text.includes(m.title.toLowerCase()));
        if (matchedMaterial) {
            stopTTS();

            if (onOpenReaderRef.current) {
                // Delegate to parent to handle UI and Reading
                onOpenReaderRef.current(matchedMaterial);
            } else {
                speak(`I found ${matchedMaterial.title}, but I cannot read it right now.`);
            }
            return;
        }
    };

    // Initialization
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
        try { recognition.start(); } catch (e) { }

        return () => {
            recognitionRef.current = null;
            recognition.abort();
        };
    }, []);

    // TTS Coordination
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

    return { isListening };
}
