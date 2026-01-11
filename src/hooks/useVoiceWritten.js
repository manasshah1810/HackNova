
import { useState, useEffect, useRef } from 'react';
import useTTS from './useTTS';

export default function useVoiceWritten(user, assignment, onTranscript, onAudioComplete) {
    const { speak, isSpeaking, cancel: stopTTS } = useTTS();

    // States: IDLE, READING, COUNTDOWN, RECORDING, PROCESSING, FINISHED
    const [status, setStatus] = useState('IDLE');
    const [timeLeft, setTimeLeft] = useState(5);

    const recognitionRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const chunksRef = useRef([]);
    const streamRef = useRef(null);

    // Refs for closure access
    const userRef = useRef(user);
    const assignRef = useRef(assignment);
    const onTranscriptRef = useRef(onTranscript);
    const onAudioCompleteRef = useRef(onAudioComplete);
    const statusRef = useRef(status);

    useEffect(() => { userRef.current = user; }, [user]);
    useEffect(() => { assignRef.current = assignment; }, [assignment]);
    useEffect(() => { onTranscriptRef.current = onTranscript; }, [onTranscript]);
    useEffect(() => { onAudioCompleteRef.current = onAudioComplete; }, [onAudioComplete]);
    useEffect(() => { statusRef.current = status; }, [status]);

    // 1. Initial Flow
    useEffect(() => {
        const disability = userRef.current?.disability || '';
        if (disability.toLowerCase() !== 'blind' || !assignment) return;

        // Auto Start Flow
        // Small delay to let page stabilize
        const timer = setTimeout(() => {
            startFlow();
        }, 1000);

        return () => clearTimeout(timer);
    }, [assignment]);

    const startFlow = () => {
        if (statusRef.current !== 'IDLE') return;

        setStatus('READING');
        const text = `Writing Assignment: ${assignRef.current.title}. ${assignRef.current.description}. prepare to record your answer in 5 seconds.`;
        speak(text);
    };

    // 2. State Machine Transition: READING -> COUNTDOWN
    useEffect(() => {
        if (status === 'READING' && !isSpeaking) {
            // Speech finished, start countdown
            setStatus('COUNTDOWN');
            setTimeLeft(5);
        }
    }, [status, isSpeaking]);

    // 3. Countdown Timer: COUNTDOWN -> RECORDING
    useEffect(() => {
        if (status === 'COUNTDOWN') {
            if (timeLeft > 0) {
                const timer = setTimeout(() => setTimeLeft(prev => prev - 1), 1000);
                return () => clearTimeout(timer);
            } else {
                startRecording();
            }
        }
    }, [status, timeLeft]);

    // 4. Recording Logic
    const startRecording = async () => {
        // Double check permissions
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;

            setStatus('RECORDING');
            speak("Recording started. Speak your answer. Say Stop Recording when done.");

            // A. Media Recorder for Audio Blob
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            chunksRef.current = [];

            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) chunksRef.current.push(e.data);
            };

            mediaRecorder.onstop = () => {
                const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
                if (onAudioCompleteRef.current) onAudioCompleteRef.current(blob);
            };

            mediaRecorder.start();

            // B. Speech Recognition for Text
            if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
                const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
                const recognition = new SpeechRecognition();
                recognition.continuous = true;
                recognition.interimResults = true;
                recognition.lang = 'en-US';

                recognition.onresult = (event) => {
                    let finalTrans = '';
                    for (let i = event.resultIndex; i < event.results.length; ++i) {
                        if (event.results[i].isFinal) {
                            finalTrans += event.results[i][0].transcript + ' ';
                        }
                    }
                    if (finalTrans && onTranscriptRef.current) {
                        onTranscriptRef.current(prev => prev + finalTrans);
                    }

                    // Check for Stop Command *in the live stream*?
                    // Complex with continuous. We might rely on a separate specific command listener or just button? 
                    // "Record your answer... Say 'Stop Recording' to finish." logic requires analysis.
                    const lastResult = event.results[event.results.length - 1];
                    const text = lastResult[0].transcript.toLowerCase();
                    if (text.includes('stop recording') || text.includes('finish recording')) {
                        stopRecording();
                    }
                };

                recognitionRef.current = recognition;
                recognition.start();
            }

        } catch (err) {
            console.error("Mic Error:", err);
            speak("Microphone access denied or error occurred.");
            setStatus('IDLE');
        }
    };

    const stopRecording = () => {
        if (statusRef.current !== 'RECORDING') return;

        setStatus('PROCESSING');
        speak("Recording stopped. Processing answer.");

        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            mediaRecorderRef.current.stop();
        }
        if (recognitionRef.current) {
            recognitionRef.current.stop();
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
        }

        // Finalize
        setStatus('FINISHED');
        speak("Answer recorded. You can submit now.");
    };

    return { status, timeLeft, stopRecording };
}
