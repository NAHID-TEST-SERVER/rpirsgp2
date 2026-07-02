'use client';

import React, { useState } from 'react';
import { Shield, User, KeyRound, ArrowRight, ShieldCheck, UserCheck } from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import { db, auth, googleProvider } from '@/lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';

interface LoginPageProps {
  onAdminLogin: () => void;
  onModLogin: (name: string) => void;
}

export default function LoginPage({ onAdminLogin, onModLogin }: LoginPageProps) {
  const [activeTab, setActiveTab] = useState<'user' | 'mod' | 'admin'>('user');
  const [adminCode, setAdminCode] = useState('');
  const [adminError, setAdminError] = useState('');
  const [modPassword, setModPassword] = useState('');
  const [modError, setModError] = useState('');
  
  const handleUserLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      alert("Failed to login: " + err.message);
    }
  };

  const handleAdminSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminCode === '515357') {
      onAdminLogin();
    } else {
      setAdminError('Invalid Admin Access Code!');
    }
  };

  const handleModSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
        const q = query(collection(db, 'moderators'), where('code', '==', modPassword.trim()));
        const snapshot = await getDocs(q);
        if (!snapshot.empty) {
            onModLogin(snapshot.docs[0].data().name);
        } else {
            setModError('Invalid Moderator Code!');
        }
    } catch (e) {
        console.error("Login error", e);
        setModError('An error occurred. Please try again.');
    }
  };

  const tabConfigs = {
    user: { color: 'emerald', icon: UserCheck, title: 'User Sign In' },
    mod: { color: 'blue', icon: ShieldCheck, title: 'Moderator Access' },
    admin: { color: 'red', icon: KeyRound, title: 'Admin Authorization' },
  };

  const { color, icon: Icon, title } = tabConfigs[activeTab];

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-stone-50 font-sans">
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-stone-100 overflow-hidden">
        
        <div className="bg-stone-900 p-8 text-white text-center">
          <h1 className="text-2xl font-black tracking-tight">RPIRSG PORTAL</h1>
          <p className="text-xs text-stone-400 uppercase tracking-widest mt-1">Authentication Gateway</p>
        </div>

        <div className="flex border-b border-stone-100">
          {(['user', 'mod', 'admin'] as const).map(tab => (
            <button 
              key={tab}
              className={`flex-1 py-4 text-[10px] font-black tracking-widest uppercase transition-all ${activeTab === tab ? `text-${tabConfigs[tab].color}-600 bg-${tabConfigs[tab].color}-50` : 'text-stone-400 hover:text-stone-600'}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="p-8">
          <div className="space-y-6 text-center">
            <Icon className={`w-12 h-12 text-${color}-500 mx-auto opacity-80`} />
            <div>
              <h3 className="text-lg font-black text-stone-800">{title}</h3>
            </div>
            
            {activeTab === 'user' && (
              <button 
                onClick={handleUserLogin}
                className="w-full py-3 bg-stone-900 text-white rounded-xl font-bold text-sm tracking-wide hover:bg-stone-800 transition shadow-lg"
              >
                Sign in with Google
              </button>
            )}

            {(activeTab === 'mod' || activeTab === 'admin') && (
              <form onSubmit={activeTab === 'mod' ? handleModSubmit : handleAdminSubmit} className="space-y-4">
                <input 
                  type={activeTab === 'mod' ? 'text' : 'password'} 
                  className="w-full p-3 text-center text-sm border border-stone-200 rounded-xl outline-none focus:border-stone-400 focus:ring-1 focus:ring-stone-400 bg-stone-50 font-mono font-bold tracking-wider"
                  placeholder={activeTab === 'mod' ? 'Enter Moderator Code (e.g. MOD-1234)...' : 'Enter Admin Code...'}
                  value={activeTab === 'mod' ? modPassword : adminCode}
                  onChange={(e) => activeTab === 'mod' ? setModPassword(e.target.value) : setAdminCode(e.target.value)}
                />
                {(activeTab === 'mod' ? modError : adminError) && (
                  <p className="text-[10px] text-red-500 font-bold">{activeTab === 'mod' ? modError : adminError}</p>
                )}
                <button 
                  type="submit"
                  className={`w-full py-3 bg-${color}-600 text-white rounded-xl font-bold text-sm tracking-wide hover:bg-${color}-700 transition flex justify-center items-center gap-2 uppercase`}
                >
                  Authorize <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
