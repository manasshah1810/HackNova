import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function PrivateRoute({ children, allowedRoles }) {
    // If your AuthProvider doesn't expose 'loading' directly, you might need to adjust this.
    // But usually it's good practice to expose the auth loading state.
    // Based on your AuthContext.jsx specific implementation (checking previous step 33), 
    // 'loading' state is internal to AuthProvider and blocks rendering {children} until done.
    // So currentUser will be effectively null or set when reaching here? 
    // Wait, AuthProvider renders `{!loading && children}`. 
    // So by the time PrivateRoute mounts, loading is false. Perfect.

    const { currentUser } = useAuth();

    if (!currentUser) {
        return <Navigate to="/login" />;
    }

    if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
        // If user has a role but not the allowed one, redirect them to their appropriate dashboard
        // No need for a loop.
        return <Navigate to="/" replace />;
    }

    return children;
}
