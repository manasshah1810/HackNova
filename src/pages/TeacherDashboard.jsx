
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './TeacherDashboard.css';
import {
    Home, BookOpen, Users, Calendar as CalendarIcon,
    FileText, Book, Wallet, MessageSquare,
    Search, Bell, MoreHorizontal, ChevronDown, CheckCircle,
    Link2, Pencil, Plus, Clipboard
} from 'lucide-react';

const actionCardsDataPlaceholder = [
    { label: 'Total students', value: 0, icon: <Users size={40} color="#8FB8A2" />, bgColor: '#FFFFFF' },
    { label: 'Active Classes', value: 0, icon: <BookOpen size={40} color="#E58B7B" />, bgColor: '#FFFFFF' },
    { label: 'Notifications', value: '0', icon: <Bell size={40} color="#F2C572" fill="#F2C572" />, bgColor: '#FFFFFF' }
];


const Sidebar = ({ students, onLogout }) => (
    <aside className="sidebar">
        <div className="logo-container" onClick={onLogout} title="Log Out">
            <div className="logo-icon">
                <div className="bar bar-red"></div>
                <div className="bar bar-blue"></div>
                <div className="bar bar-yellow"></div>
            </div>
            <span className="logo-text">ClassMate+</span>
        </div>

        <div className="sidebar-section">
            <h3 className="sidebar-title">All Students</h3>
            <div className="student-list" style={{ maxHeight: 'calc(100vh - 150px)', overflowY: 'auto' }}>
                {students && students.length > 0 ? students.map((stu, idx) => (
                    <div key={stu.id || idx} className="student-sidebar-item" title={stu.studentEmail}>
                        <div className="student-number" style={{
                            fontSize: '10px',
                            backgroundColor: ['#F2C572', '#E58B7B', '#9BBBD4', '#8FB8A2'][idx % 4]
                        }}>
                            {(stu.studentName || 'U').substring(0, 2).toUpperCase()}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                            <span className="student-sidebar-name">{stu.studentName || 'Student'}</span>
                            <span style={{ fontSize: '11px', color: '#7A7A7A' }}>{stu.classroomName}</span>
                        </div>
                    </div>
                )) : (
                    <div style={{ padding: '10px', color: '#888', fontSize: '13px' }}>No students enrolled.</div>
                )}
            </div>
        </div>
    </aside>
);

const Banner = () => (
    <div className="banner-card">
        <div className="banner-text">
            <h2>Every class you teach makes a difference—<br />thank you for your impact.</h2>
        </div>
        <div className="banner-illustration">
            {/* Abstract pencil/book illustration using SVG */}
            <svg width="300" height="200" viewBox="0 0 300 200" fill="none">
                <path d="M220 180 L280 40 L240 20 L180 160 Z" fill="#F2C572" opacity="0.9" /> {/* Pencil */}
                <path d="M200 180 L260 40 L220 20 L160 160 Z" fill="#2D3748" opacity="0.8" />
                <circle cx="250" cy="150" r="40" fill="#9BBBD4" opacity="0.6" />
                <path d="M100 150 C150 150 180 120 200 100" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
            </svg>
        </div>
    </div>
);

const SimpleCalendar = () => {
    const [currentDate, setCurrentDate] = useState(new Date(2026, 0, 1)); // Start at Jan 2026
    const [selectedDate, setSelectedDate] = useState(new Date(2026, 0, 5)); // Initial active date

    const days = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    const getDaysInMonth = (date) => {
        return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    };

    const getFirstDayOfMonth = (date) => {
        return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
    };

    const prevMonth = () => {
        setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
    };

    const nextMonth = () => {
        setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
    };

    const renderCalendarGrid = () => {
        const totalDays = getDaysInMonth(currentDate);
        const startDay = getFirstDayOfMonth(currentDate);
        const grid = [];

        // Empty cells for days before start of month
        for (let i = 0; i < startDay; i++) {
            grid.push(<div key={`empty-${i}`} className="calendar-day empty"></div>);
        }

        // Days of the month
        for (let d = 1; d <= totalDays; d++) {
            const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), d);
            const isSelected = selectedDate.toDateString() === date.toDateString();

            grid.push(
                <div
                    key={d}
                    onClick={() => setSelectedDate(date)}
                    style={{
                        padding: '8px',
                        borderRadius: '8px',
                        // CHANGED: Use Soft Ivory instead of Blue
                        backgroundColor: isSelected ? '#F5F6F2' : 'transparent',
                        color: isSelected ? '#2D3748' : '#2D3748',
                        fontWeight: isSelected ? 'bold' : 'normal',
                        cursor: 'pointer',
                        transition: 'background-color 0.2s',
                        userSelect: 'none'
                    }}
                >
                    {d}
                </div>
            );
        }
        return grid;
    };

    return (
        <div className="calendar-card">
            <h3 className="card-title" style={{ fontSize: '18px', marginBottom: '24px' }}>Upcoming live sessions</h3>
            <div className="calendar-header" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', alignItems: 'center' }}>
                <div onClick={prevMonth} style={{ cursor: 'pointer', padding: '5px' }}>
                    <ChevronDown size={16} style={{ transform: 'rotate(90deg)', color: '#A0AEC0' }} />
                </div>
                <div style={{ fontWeight: 700, fontSize: '14px', minWidth: '80px', textAlign: 'center', color: '#000000' }}>
                    {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
                </div>
                <div onClick={nextMonth} style={{ cursor: 'pointer', padding: '5px' }}>
                    <ChevronDown size={16} style={{ transform: 'rotate(-90deg)', color: '#A0AEC0' }} />
                </div>
            </div>
            <div className="calendar-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '10px', textAlign: 'center', fontSize: '13px' }}>
                {days.map(d => <div key={d} style={{ color: '#A0AEC0', fontWeight: 600, paddingBottom: '5px' }}>{d}</div>)}
                {renderCalendarGrid()}
            </div>
        </div>
    );
};

const TeacherDashboard = ({ user, classrooms, assignments, totalStudents, students, onCreateClass, onCreateAssignment, onLogout }) => {
    const navigate = useNavigate();

    // Helper for random colors
    const getColor = (idx) => {
        const colors = ['#9BBBD4', '#F2C572', '#E58B7B', '#8FB8A2'];
        return colors[idx % colors.length];
    };

    const stats = [
        { label: 'Total students', value: totalStudents || 0, icon: <Users size={40} color="#8FB8A2" />, bgColor: '#FFFFFF' },
        { label: 'Active Classes', value: classrooms.length, icon: <BookOpen size={40} color="#E58B7B" />, bgColor: '#FFFFFF' },
        { label: 'Notifications', value: '0', icon: <Bell size={40} color="#F2C572" fill="#F2C572" />, bgColor: '#FFFFFF' }
    ];

    return (
        <div className="dashboard-container">
            {/* PASS STUDENTS PROP */}
            <Sidebar students={students} onLogout={onLogout} />

            <main className="main-wrapper">
                <header className="top-bar">
                    {/* Elements removed as per request */}
                </header>

                <div className="dashboard-content">
                    {/* 1. Full Width Banner */}
                    <div className="section-banner">
                        <Banner />
                    </div>

                    {/* 2. Main Content Grid Below Banner */}
                    <div className="dashboard-main-content">
                        {/* Left Column: Stats + Charts */}
                        <div className="left-column">
                            <div className="stats-container">
                                {stats.map((card, idx) => (
                                    <div key={idx} className="action-card">
                                        <div className="action-icon">{card.icon}</div>
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                            <div className="action-value" style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{card.value}</div>
                                            <div className="action-label">{card.label}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="charts-container">
                                {/* Manage Assignments Section */}
                                <div className="assignments-card">
                                    <div className="card-header">
                                        <h3 className="card-title">Recent Assignments</h3>
                                    </div>
                                    <div className="assignments-table-header">
                                        <div className="table-col-header">
                                            <ChevronDown size={14} style={{ marginRight: 4 }} />
                                            Assignments
                                        </div>
                                        <div className="table-col-header">Deadline</div>
                                    </div>
                                    <div className="assignments-list" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                        {assignments.length > 0 ? assignments.map((item, idx) => (
                                            <div key={item.id || idx} className="assignment-row">
                                                <div className="assignment-title-cell">
                                                    <Link2 size={16} className="link-icon" />
                                                    <span>{item.title}</span>
                                                </div>
                                                <div className="assignment-deadline-cell">
                                                    {item.dueDate ? new Date(item.dueDate.seconds ? item.dueDate.seconds * 1000 : item.dueDate).toLocaleDateString() : 'No Deadline'}
                                                </div>
                                            </div>
                                        )) : (
                                            <div style={{ padding: '1rem', color: '#888', textAlign: 'center' }}>No assignments created yet.</div>
                                        )}
                                    </div>
                                </div>

                                {/* Courses Section */}
                                <div className="courses-card">
                                    <div className="card-header">
                                        <h3 className="card-title">My Classes</h3>
                                    </div>
                                    <div className="courses-list" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                        {classrooms.length > 0 ? classrooms.map((course, idx) => (
                                            <div
                                                key={course.id || idx}
                                                className="course-item"
                                                style={{
                                                    borderLeft: `4px solid ${getColor(idx)}`,
                                                    cursor: 'pointer',
                                                    transition: 'background-color 0.2s',
                                                }}
                                                onClick={() => navigate(`/classroom/${course.id}`)}
                                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#FAFAFA'}
                                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                            >
                                                <div className="course-info">
                                                    <div className="course-subject">{course.name}</div>
                                                    <div className="course-topic">{course.subject}</div>
                                                    <div className="course-time" style={{ fontSize: '11px', color: '#777' }}>Code: {course.joinCode}</div>
                                                </div>
                                                <div className="course-actions">
                                                    <Pencil size={18} className="edit-icon" style={{ cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); /* Add edit logic here */ }} />
                                                    <div className="avatar-group">
                                                        <div className="avatar" style={{ background: '#ddd' }}></div>
                                                        <div className="avatar" style={{ background: '#ccc' }}></div>
                                                    </div>
                                                </div>
                                            </div>
                                        )) : (
                                            <div style={{ padding: '1rem', color: '#888', textAlign: 'center' }}>No active classes.</div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Right Column: Calendar + Lectures */}
                        <div className="right-column">
                            <div className="calendar-container">
                                <SimpleCalendar />
                            </div>
                            <div className="quick-actions-container">
                                <button className="quick-action-btn btn-create-class" onClick={onCreateClass}>
                                    <div className="action-btn-icon"><Plus size={24} /></div>
                                    <span className="action-btn-text">Create a class</span>
                                </button>
                                <button className="quick-action-btn btn-create-assignment" onClick={onCreateAssignment} style={{ opacity: classrooms.length === 0 ? 0.5 : 1, cursor: classrooms.length === 0 ? 'not-allowed' : 'pointer' }}>
                                    <div className="action-btn-icon"><Clipboard size={24} /></div>
                                    <span className="action-btn-text">Create assignment</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default TeacherDashboard;
