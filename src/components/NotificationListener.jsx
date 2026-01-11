
import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { NotificationService } from '../services/notificationService';
import { onSnapshot, updateDoc, doc } from 'firebase/firestore';
import { db } from '../firebase';
import { Bell, Volume2, VolumeX, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function NotificationListener() {
    const { currentUser } = useAuth();
    const [notifications, setNotifications] = useState([]);
    const [muted, setMuted] = useState(false);
    const [isOpen, setIsOpen] = useState(false); // Dropdown logic
    const processedIds = useRef(new Set()); // To avoid re-announcing on re-renders

    useEffect(() => {
        if (!currentUser) return;

        const q = NotificationService.getUserNotificationQuery(currentUser.uid);

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const notifs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));

            // Sort by Date Desc
            notifs.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
            setNotifications(notifs);

            // Check for new ones to announce
            notifs.forEach(n => {
                if (!n.read && !processedIds.current.has(n.id)) {
                    processedIds.current.add(n.id);
                    announce(n.message);
                }
            });
        }, (error) => {
            console.error("Notification listener error:", error);
        });

        return () => unsubscribe();
    }, [currentUser, muted]);

    const announce = (text) => {
        if (muted) return;

        // Browser TTS
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel(); // Stop current
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.rate = 1.0;
            window.speechSynthesis.speak(utterance);
        }
    };

    const handleMarkAsRead = async (id) => {
        try {
            await NotificationService.markAsRead(id);
            // Local state will update via snapshot
        } catch (e) {
            console.error("Failed to mark read", e);
        }
    };

    if (!currentUser) return null;

    const unreadCount = notifications.filter(n => !n.read).length;

    return (
        <div style={{ position: 'relative' }}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                style={{
                    position: 'relative',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                    padding: '8px'
                }}
            >
                <Bell size={24} />
                {unreadCount > 0 && (
                    <span style={{
                        position: 'absolute', top: 0, right: 0,
                        background: 'var(--error)', color: 'white',
                        fontSize: '0.7rem', fontWeight: 'bold',
                        width: '18px', height: '18px', borderRadius: '50%',
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                        {unreadCount}
                    </span>
                )}
            </button>

            {/* Dropdown */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        style={{
                            position: 'absolute', bottom: '100%', left: '0',
                            marginBottom: '12px',
                            width: '320px', maxHeight: '400px',
                            background: 'var(--bg-secondary)',
                            border: '1px solid var(--border-color)',
                            borderRadius: '1rem',
                            boxShadow: '0 10px 40px rgba(0,0,0,0.5)',
                            zIndex: 1000,
                            overflow: 'hidden',
                            display: 'flex', flexDirection: 'column'
                        }}
                    >
                        <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <h3 style={{ fontSize: '0.9rem', fontWeight: 'bold' }}>Notifications</h3>
                            <button
                                onClick={() => setMuted(!muted)}
                                style={{ background: 'transparent', border: 'none', color: muted ? 'var(--error)' : 'var(--text-secondary)', cursor: 'pointer' }}
                                title={muted ? "Unmute Alerts" : "Mute Alerts"}
                            >
                                {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                            </button>
                        </div>

                        <div style={{ overflowY: 'auto', flex: 1 }}>
                            {notifications.length === 0 ? (
                                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                                    No notifications
                                </div>
                            ) : (
                                notifications.map(notif => (
                                    <div
                                        key={notif.id}
                                        onClick={() => handleMarkAsRead(notif.id)}
                                        style={{
                                            padding: '1rem',
                                            borderBottom: '1px solid var(--border-color)',
                                            background: notif.read ? 'transparent' : 'rgba(99, 102, 241, 0.1)',
                                            cursor: 'pointer',
                                            transition: 'background 0.2s',
                                            position: 'relative'
                                        }}
                                        className="notification-item"
                                    >
                                        <p style={{ fontSize: '0.9rem', marginBottom: '0.25rem', paddingRight: '10px' }}>{notif.message}</p>
                                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                            {notif.createdAt?.seconds ? new Date(notif.createdAt.seconds * 1000).toLocaleTimeString() : 'Just now'}
                                        </span>
                                        {!notif.read && (
                                            <div style={{ position: 'absolute', top: '50%', right: '10px', transform: 'translateY(-50%)', width: '8px', height: '8px', background: 'var(--accent-primary)', borderRadius: '50%' }} />
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
