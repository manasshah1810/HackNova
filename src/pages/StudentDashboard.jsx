import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './StudentDashboard.css';
import {
    ChevronDown, Link2, ArrowRight,
    FileText, Plus, ChevronLeft
} from 'lucide-react';
import heroKids from '../assets/banner_kids.png'; // Generated Image

// --- Components ---

const SimpleCalendar = () => {
    const [currentDate, setCurrentDate] = useState(new Date(2026, 0, 1));
    const [selectedDate, setSelectedDate] = useState(new Date(2026, 0, 5));

    const weeks = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    const getDaysInMonth = (date) => new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    const getFirstDayOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1).getDay();

    const prevMonth = () => setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
    const nextMonth = () => setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));

    const renderCalendarGrid = () => {
        const totalDays = getDaysInMonth(currentDate);
        const startDay = getFirstDayOfMonth(currentDate);
        const grid = [];

        for (let i = 0; i < startDay; i++) {
            grid.push(<div key={`empty-${i}`} className="calendar-day empty"></div>);
        }

        for (let d = 1; d <= totalDays; d++) {
            const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), d);
            const isSelected = selectedDate.toDateString() === date.toDateString();

            grid.push(
                <div
                    key={d}
                    onClick={() => setSelectedDate(date)}
                    className={`calendar-day ${isSelected ? 'selected' : ''}`}
                    style={{
                        height: '32px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '14px',
                        backgroundColor: isSelected ? '#F5F6F2' : 'transparent', // Soft Ivory
                        color: isSelected ? '#2D3748' : '#2D3748', // Dark text for contrast on ivory
                        fontWeight: isSelected ? '700' : '500'
                    }}
                >
                    {d}
                </div>
            );
        }
        return grid;
    };

    return (
        <div className="card calendar-card" style={{ padding: '20px' }}>
            <h3 className="card-title" style={{ fontSize: '18px', marginBottom: '16px' }}>Upcoming live sessions</h3>
            <div className="calendar-header" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', alignItems: 'center' }}>
                <ChevronLeft size={18} onClick={prevMonth} style={{ cursor: 'pointer', color: '#CBD5E0' }} />
                <div style={{ fontWeight: 700, fontSize: '14px' }}>
                    {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
                </div>
                <ArrowRight size={18} onClick={nextMonth} style={{ cursor: 'pointer', color: '#CBD5E0' }} />
            </div>
            <div className="calendar-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '8px', textAlign: 'center' }}>
                {weeks.map(w => <div key={w} style={{ fontSize: '12px', color: '#A0AEC0', fontWeight: 600 }}>{w}</div>)}
                {renderCalendarGrid()}
            </div>
        </div>
    );
};

import useVoiceDashboard from '../hooks/useVoiceDashboard';

const StudentDashboard = ({ user, assignments, classrooms, onJoinClass, onLogout, onRefresh }) => {
    const navigate = useNavigate();

    // Voice Assistive (Blind Users Only)
    useVoiceDashboard(user, classrooms, assignments, onLogout, onRefresh);

    // Helper to assign consistent colors to courses based on index
    const getCourseColor = (index) => {
        const colors = ['#E58B7B', '#9BBBD4', '#8FB8A2', '#F2C572', '#B5A0E8', '#E8A0B5'];
        return colors[index % colors.length];
    };

    return (
        <div className="student-dashboard">
            {/* Header */}
            <header className="student-header">
                <div className="menu-icon" title="Log Out" onClick={onLogout} style={{ cursor: 'pointer' }}>
                    {/* Using existing icon structure as a logout trigger for now */}
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                        <polyline points="16 17 21 12 16 7"></polyline>
                        <line x1="21" y1="12" x2="9" y2="12"></line>
                    </svg>
                </div>
                <span className="logo-text">ClassMate+</span>
            </header>

            <div className="dashboard-grid">
                {/* Main Content Area */}
                <div className="main-content-area">
                    {/* Banner */}
                    <div className="student-banner">
                        <div className="banner-content">
                            <h1>Hello, {user.name || user.email.split('@')[0]}</h1>
                        </div>
                        <img src={heroKids} alt="Students studying" className="banner-image" />
                    </div>

                    {/* Middle Row */}
                    <div className="middle-row">
                        {/* Pending Assignments */}
                        <div className="card assignments-card" style={{ padding: '0' }}>
                            <div style={{ padding: '20px 24px', borderBottom: '1px solid #E3E5DF' }}>
                                <h3 className="card-title" style={{ margin: 0, fontSize: '1.25rem' }}>Pending assignments</h3>
                            </div>

                            <div className="assignments-table-container" style={{ maxHeight: '350px', overflowY: 'auto' }}>
                                <table className="assignments-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                                    <thead style={{ position: 'sticky', top: 0, background: '#FFFFFF', zIndex: 1 }}>
                                        <tr>
                                            <th style={{
                                                textAlign: 'left', padding: '16px 24px', borderBottom: '1px solid #E3E5DF',
                                                color: '#718096', fontSize: '0.85rem', fontWeight: '600', width: '65%'
                                            }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <ChevronDown size={14} /> ASSIGNMENT
                                                </div>
                                            </th>
                                            <th style={{
                                                textAlign: 'right', padding: '16px 24px', borderBottom: '1px solid #E3E5DF',
                                                color: '#718096', fontSize: '0.85rem', fontWeight: '600'
                                            }}>
                                                DEADLINE
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {assignments.length > 0 ? assignments.map((item, idx) => (
                                            <tr key={item.id || idx} style={{ transition: 'background 0.2s' }}>
                                                <td style={{ padding: '16px 24px', borderBottom: '1px solid #F5F6F2' }}>
                                                    <div className="assignment-item" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                        <div style={{
                                                            padding: '8px', borderRadius: '8px', background: '#F5F6F2',
                                                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                                                        }}>
                                                            <Link2 size={16} style={{ color: '#A0AEC0' }} />
                                                        </div>
                                                        <span title={item.title} style={{ fontWeight: '500', color: '#2D3748' }}>{item.title}</span>
                                                    </div>
                                                </td>
                                                <td className="deadline-cell" style={{
                                                    textAlign: 'right', padding: '16px 24px', borderBottom: '1px solid #F5F6F2',
                                                    color: '#718096', fontSize: '0.9rem', fontWeight: '500'
                                                }}>
                                                    {item.dueDate
                                                        ? new Date(item.dueDate.seconds ? item.dueDate.seconds * 1000 : item.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
                                                        : 'No Due Date'}
                                                </td>
                                            </tr>
                                        )) : (
                                            <tr>
                                                <td colSpan="2" style={{ textAlign: 'center', color: '#A0AEC0', padding: '3rem 1rem' }}>
                                                    No pending focus tasks!
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* My Courses */}
                        <div className="card courses-card">
                            <h3 className="card-title">My Courses (Classrooms)</h3>
                            <div className="courses-list" style={{ maxHeight: '300px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {classrooms.length > 0 ? classrooms.map((course, idx) => {
                                    const color = getCourseColor(idx);
                                    return (
                                        <div key={course.id || idx} style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            padding: '16px',
                                            backgroundColor: '#FFFFFF', // Clean white
                                            border: '1px solid #E3E5DF', // Soft border
                                            borderRadius: '16px',
                                            transition: 'transform 0.2s, box-shadow 0.2s',
                                            cursor: 'pointer'
                                        }}
                                            onClick={() => navigate(`/classroom/${course.id}`)}
                                            onMouseEnter={(e) => {
                                                e.currentTarget.style.transform = 'translateY(-2px)';
                                                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.05)';
                                            }}
                                            onMouseLeave={(e) => {
                                                e.currentTarget.style.transform = 'translateY(0)';
                                                e.currentTarget.style.boxShadow = 'none';
                                            }}
                                        >
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                {/* Left Accent Pill */}
                                                <div style={{
                                                    width: '4px',
                                                    height: '24px',
                                                    borderRadius: '4px',
                                                    backgroundColor: color
                                                }}></div>

                                                {/* Course Name */}
                                                <span style={{
                                                    fontWeight: '700',
                                                    fontSize: '1rem',
                                                    color: '#2D3748'
                                                }}>
                                                    {course.name}
                                                </span>
                                            </div>

                                            {/* Right Arrow Circle */}
                                            <div style={{
                                                width: '32px',
                                                height: '32px',
                                                borderRadius: '50%',
                                                backgroundColor: `${color}40`, // 25% opacity for lighter circle
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center'
                                            }}>
                                                <ArrowRight size={16} color={color} strokeWidth={2.5} /> {/* Icon matches accent color */}
                                            </div>
                                        </div>
                                    );
                                }) : (
                                    <div style={{ textAlign: 'center', color: '#A0AEC0', padding: '1rem' }}>Not enrolled in any courses</div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Create Mindmap Card - Static for now */}

                </div>

                {/* Side Content Area */}
                <div className="side-content-area">
                    <SimpleCalendar />

                    <div className="side-buttons">
                        <button className="btn-large btn-summarize" onClick={onJoinClass}>
                            <Plus size={24} />
                            Join Class
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StudentDashboard;

