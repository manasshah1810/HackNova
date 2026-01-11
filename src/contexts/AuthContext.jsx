
import React, { createContext, useContext, useEffect, useState } from "react";
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from "firebase/auth";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebase";

const AuthContext = createContext();

export function useAuth() {
    return useContext(AuthContext);
}

export function AuthProvider({ children }) {
    const [currentUser, setCurrentUser] = useState(null);
    const [loading, setLoading] = useState(true);

    async function signup(email, password, role, name, disability) {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // Store user data in Firestore
        await setDoc(doc(db, "users", user.uid), {
            uid: user.uid,
            email: user.email,
            role: role,
            name: name,
            disability: disability || "None", // Store disability
            createdAt: new Date().toISOString()
        });

        // Update local state immediately with role (optional, as onAuthStateChanged handles it, but this is faster for redirect)
        setCurrentUser({ ...user, role, name, disability: disability || "None" });
    }

    function login(email, password) {
        return signInWithEmailAndPassword(auth, email, password);
    }

    function logout() {
        return signOut(auth);
    }

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                // Fetch user role from Firestore
                const docRef = doc(db, "users", user.uid);
                const docSnap = await getDoc(docRef);

                if (docSnap.exists()) {
                    const userData = { ...user, ...docSnap.data() };
                    setCurrentUser(userData);

                    // Activate any pending invites for this user (async, don't block UI)
                    if (userData.role === 'STUDENT') {
                        // Dynamic import or ensure service is imported.
                        // Since this is a Context, better to rely on imports.
                        // We will add the import at the top of the file in step 1 if not present.
                        import("../services/enrollmentService").then(({ EnrollmentService }) => {
                            EnrollmentService.activatePendingInvites(userData);
                        }).catch(console.error);
                    }
                } else {
                    // Fallback
                    setCurrentUser(user);
                }
            } else {
                setCurrentUser(null);
            }
            setLoading(false);
        });

        return unsubscribe;
    }, []);

    const value = {
        currentUser,
        signup,
        login,
        logout
    };

    return (
        <AuthContext.Provider value={value}>
            {!loading && children}
        </AuthContext.Provider>
    );
}
