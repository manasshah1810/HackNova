import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import Signup from './pages/Signup';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import JoinClassroomPage from './pages/JoinClassroomPage';
import ClassroomPage from './pages/ClassroomPage';
import TakeAssignmentPage from './pages/TakeAssignmentPage';
import TeacherAssignmentView from './pages/TeacherAssignmentView';
import PrivateRoute from './components/PrivateRoute';
import NotificationListener from './components/NotificationListener';
import StudyMaterialViewer from './pages/StudyMaterialViewer';

function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="app" style={{ position: 'relative' }}>
          {/* Global Notification Center */}
          <div style={{ position: 'fixed', bottom: '2rem', left: '2rem', zIndex: 9999 }}>
            <NotificationListener />
          </div>

          <Routes>
            {/* Public/Auth Routes */}
            <Route
              path="/classroom/:classroomId/assignment/:assignmentId/review"
              element={
                <PrivateRoute>
                  <TeacherAssignmentView />
                </PrivateRoute>
              }
            />
            <Route path="/signup" element={<Signup />} />
            <Route path="/login" element={<Login />} />

            {/* Invite Link Handling - Publicly accessible but internals handle auth */}
            <Route path="/join/:classroomId" element={<JoinClassroomPage />} />

            <Route
              path="/"
              element={
                <PrivateRoute>
                  <Dashboard />
                </PrivateRoute>
              }
            />
            <Route
              path="/classroom/:id"
              element={
                <PrivateRoute>
                  <ClassroomPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/classroom/:classroomId/assignment/:id"
              element={
                <PrivateRoute>
                  <TakeAssignmentPage />
                </PrivateRoute>
              }
            />

            {/* AI Study Material Viewer (Teacher Only) */}
            <Route
              path="/material/view/:materialId"
              element={
                <PrivateRoute>
                  <StudyMaterialViewer />
                </PrivateRoute>
              }
            />
            {/* Catch all redirect to dashboard (which will redirect to login if not auth) */}
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </div>
      </AuthProvider>
    </Router>
  );
}

export default App;
