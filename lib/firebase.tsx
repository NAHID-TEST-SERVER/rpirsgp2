'use client';
import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { createContext, useContext, useEffect, useState } from "react";

const firebaseConfig = {
  apiKey: "AIzaSyDnh11NBgzYma17pad-tFAWOZlR8censGw",
  authDomain: "rpirsg-5617e.firebaseapp.com",
  databaseURL: "https://rpirsg-5617e-default-rtdb.firebaseio.com",
  projectId: "rpirsg-5617e",
  storageBucket: "rpirsg-5617e.firebasestorage.app",
  messagingSenderId: "115148484375",
  appId: "1:115148484375:web:cf6b46988953014ac11152",
  measurementId: "G-FRXF77QF8L"
};

const app = initializeApp(firebaseConfig);

export let analytics: any = null;
if (typeof window !== "undefined") {
  isSupported().then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  });
}

export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

const AuthContext = createContext<any>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any>(undefined);
  
  useEffect(() => {
    return auth.onAuthStateChanged((usr) => {
      setUser(usr || null);
    });
  }, []);

  return <AuthContext.Provider value={user}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
