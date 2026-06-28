import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './firebase';

interface AuthContextType {
  user: User | null;
  profile: any | null;
  loading: boolean;
  isAuthReady: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  isAuthReady: false,
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    let profileUnsubscribe: (() => void) | undefined;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      
      if (firebaseUser) {
        profileUnsubscribe = onSnapshot(doc(db, 'users', firebaseUser.uid), async (userDoc) => {
          if (userDoc.exists()) {
            const data = userDoc.data();
            // Force admin role for the specific email if it somehow lost it
            if (firebaseUser.email?.endsWith('@hcdc.edu.ph') && data.role !== 'admin') {
               await setDoc(doc(db, 'users', firebaseUser.uid), { ...data, role: 'admin' }, { merge: true });
               return; // The next snapshot will have the right data
            }
            setProfile(data);
          } else {
            const intendedRole = firebaseUser.email?.endsWith('@hcdc.edu.ph') ? 'admin' : (localStorage.getItem('intended_role') || 'student');
            // Default profile for new users
            const newProfile = {
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              displayName: firebaseUser.displayName,
              role: intendedRole,
              createdAt: serverTimestamp(),
            };
            localStorage.removeItem('intended_role');
            await setDoc(doc(db, 'users', firebaseUser.uid), newProfile);
          }
        });
      } else {
        if (profileUnsubscribe) profileUnsubscribe();
        setProfile(null);
      }
      
      setLoading(false);
      setIsAuthReady(true);
    });

    return () => {
      unsubscribe();
      if (profileUnsubscribe) profileUnsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAuthReady }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
