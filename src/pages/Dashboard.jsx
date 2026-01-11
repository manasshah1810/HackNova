
import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import CreateClassroomModal from '../components/CreateClassroomModal';
import JoinClassroomModal from '../components/JoinClassroomModal';
import InviteStudentModal from '../components/InviteStudentModal';
import ClassroomStudentsModal from '../components/ClassroomStudentsModal';
import { ClassroomService } from '../services/classroomService';
import { EnrollmentService } from '../services/enrollmentService';
import { AssignmentService } from '../services/assignmentService';
import { SubmissionService } from '../services/submissionService';

// Import New Dashboards
import StudentDashboard from './StudentDashboard';
import TeacherDashboard from './TeacherDashboard';

export default function Dashboard() {
    const { currentUser, logout } = useAuth();
    const navigate = useNavigate();

    // Modals State
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);

    // Specific Classroom Modal Triggers
    const [inviteClassroomId, setInviteClassroomId] = useState(null);
    const [viewStudentsClassroomId, setViewStudentsClassroomId] = useState(null);

    const [classrooms, setClassrooms] = useState([]);
    const [studentAssignments, setStudentAssignments] = useState([]);
    const [teacherData, setTeacherData] = useState({ assignments: [], totalStudents: 0 });
    const [loadingClasses, setLoadingClasses] = useState(true);

    async function fetchClassrooms() {
        setLoadingClasses(true);
        try {
            if (currentUser.role === 'TEACHER') {
                const data = await ClassroomService.getTeacherClassrooms(currentUser.uid);
                setClassrooms(data);

                // Fetch extra data for Teacher Dashboard UI
                try {
                    // 1. Fetch assignments for all these classrooms
                    const assignPromises = data.map(classDoc => AssignmentService.getClassroomAssignments(classDoc.id));
                    const allAssigns = (await Promise.all(assignPromises)).flat();

                    // Sort by newest created
                    allAssigns.sort((a, b) => {
                        const dateA = a.createdAt ? (a.createdAt.seconds || 0) : 0;
                        const dateB = b.createdAt ? (b.createdAt.seconds || 0) : 0;
                        return dateB - dateA;
                    });

                    // 2. data usually contains student count property if defined in service, 
                    // otherwise default to 0. (Assuming 'students' array or 'studentCount' field)
                    // We'll try to sum 'students' array length if it exists.
                    // 3. Fetch Enrolled Students for all classrooms
                    const enrollmentPromises = data.map(classDoc => EnrollmentService.getClassroomStudents(classDoc.id));
                    const allEnrollments = (await Promise.all(enrollmentPromises)).flat();

                    // Sorting
                    allEnrollments.sort((a, b) => (a.studentName || '').localeCompare(b.studentName || ''));

                    const totalStudents = allEnrollments.length;

                    setTeacherData({
                        assignments: allAssigns,
                        totalStudents: totalStudents,
                        students: allEnrollments
                    });

                } catch (innerErr) {
                    console.error("Error fetching teacher details", innerErr);
                }

            } else if (currentUser.role === 'STUDENT') {
                const data = await EnrollmentService.getStudentEnrollments(currentUser.uid);

                // Fetch full classroom details
                const fullClassrooms = await Promise.all(data.map(async (enrollment) => {
                    try {
                        const classDoc = await ClassroomService.getClassroomById(enrollment.classroomId);
                        if (!classDoc) return null;
                        return {
                            ...classDoc,
                            enrolledAt: enrollment.joinedAt
                        };
                    } catch (e) {
                        return null;
                    }
                }));
                const validClassrooms = fullClassrooms.filter(c => c !== null);
                setClassrooms(validClassrooms);

                // Fetch Assignments for ALL classrooms
                const assignmentPromises = validClassrooms.map(async (c) => {
                    const [asses, subs] = await Promise.all([
                        AssignmentService.getStudentAssignments(c.id),
                        SubmissionService.getUserClassroomSubmissions(c.id, currentUser.uid)
                    ]);
                    const submittedIds = new Set(subs.map(s => s.assignmentId));
                    return asses
                        .filter(a => !submittedIds.has(a.id))
                        .map(a => ({ ...a, classroomName: c.name, classroomId: c.id }));
                });

                const allAsses = (await Promise.all(assignmentPromises)).flat();

                // Sort by Due Date (Nearest first)
                allAsses.sort((a, b) => {
                    const dateA = a.dueDate ? new Date(a.dueDate.seconds ? a.dueDate.seconds * 1000 : a.dueDate) : new Date(8640000000000000);
                    const dateB = b.dueDate ? new Date(b.dueDate.seconds ? b.dueDate.seconds * 1000 : b.dueDate) : new Date(8640000000000000);
                    return dateA - dateB;
                });

                setStudentAssignments(allAsses);
            }
        } catch (error) {
            console.error("Failed to fetch classrooms", error);
        } finally {
            setLoadingClasses(false);
        }
    }

    useEffect(() => {
        fetchClassrooms();
    }, [currentUser]);

    async function handleLogout() {
        try {
            await logout();
            navigate("/login");
        } catch (e) {
            console.error("Failed to log out", e);
        }
    }

    if (loadingClasses) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#FAFAF7', color: '#888' }}>
                Loading Dashboard...
            </div>
        );
    }

    return (
        <>
            {currentUser.role === 'STUDENT' ? (
                <StudentDashboard
                    user={currentUser}
                    assignments={studentAssignments}
                    classrooms={classrooms}
                    onJoinClass={() => setIsJoinModalOpen(true)}
                    onLogout={handleLogout}
                    onRefresh={fetchClassrooms}
                />
            ) : (
                <TeacherDashboard
                    user={currentUser}
                    classrooms={classrooms}
                    assignments={teacherData.assignments}
                    totalStudents={teacherData.totalStudents}
                    students={teacherData.students || []}
                    onCreateClass={() => setIsCreateModalOpen(true)}
                    onCreateAssignment={() => {
                        // Quick action for assignment
                        if (classrooms.length > 0) navigate(`/classroom/${classrooms[0].id}`);
                        else alert("Please create a classroom first.");
                    }}
                    onLogout={handleLogout}
                />
            )}

            {/* Modals are kept at the Controller level to manage state */}
            {currentUser.role === 'TEACHER' && (
                <>
                    <CreateClassroomModal
                        isOpen={isCreateModalOpen}
                        onClose={() => setIsCreateModalOpen(false)}
                        onClassCreated={() => {
                            fetchClassrooms();
                        }}
                    />
                    <InviteStudentModal
                        isOpen={!!inviteClassroomId}
                        onClose={() => setInviteClassroomId(null)}
                        classroomId={inviteClassroomId}
                    />
                    <ClassroomStudentsModal
                        isOpen={!!viewStudentsClassroomId}
                        onClose={() => setViewStudentsClassroomId(null)}
                        classroomId={viewStudentsClassroomId}
                    />
                </>
            )}

            {currentUser.role === 'STUDENT' && (
                <JoinClassroomModal
                    isOpen={isJoinModalOpen}
                    onClose={() => setIsJoinModalOpen(false)}
                    onClassJoined={() => {
                        fetchClassrooms();
                    }}
                />
            )}
        </>
    );
}
