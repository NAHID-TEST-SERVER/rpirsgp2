'use client';

import { useState, useEffect } from 'react';
import { ArrowLeft, Plus, Trash2, Key, RefreshCw } from 'lucide-react';
import { db, auth } from '../../lib/firebase';
import { collection, addDoc, onSnapshot, deleteDoc, doc, query } from 'firebase/firestore';
import * as motion from 'motion/react-client';

// Helper function
function generateRandomModPin(): string {
  if (typeof window !== 'undefined' && window.crypto) {
    const array = new Uint32Array(1);
    window.crypto.getRandomValues(array);
    return 'MOD-' + (1000 + (array[0] % 9000));
  }
  return 'MOD-' + Math.floor(1000 + Math.random() * 9000);
}

export default function AdminDashboard({ onClose }: { onClose: () => void }) {
  const [user, setUser] = useState<any>(null);

  // Moderator Credentials State
  const [moderators, setModerators] = useState<Array<{ id: string; name: string; code: string }>>([]);
  const [newModName, setNewModName] = useState('');
  const [newModEmail, setNewModEmail] = useState('');
  const [newModCode, setNewModCode] = useState(() => generateRandomModPin());

  useEffect(() => {
    const q = query(collection(db, 'moderators'));
    const unsub = onSnapshot(q, (snapshot) => {
        const mods = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
        setModerators(mods);
    });
    return () => unsub();
  }, []);

  const handleAddModerator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModName.trim() || !newModEmail.trim()) return;
    try {
        await addDoc(collection(db, 'moderators'), {
            name: newModName.trim(),
            email: newModEmail.trim(),
            code: newModCode.trim()
        });
        setNewModName('');
        setNewModEmail('');
        setNewModCode(generateRandomModPin());
    } catch (e) {
        console.error("Error adding moderator", e);
    }
  };

  const handleRemoveModerator = async (id: string) => {
    try {
        await deleteDoc(doc(db, 'moderators', id));
    } catch (e) {
        console.error("Error removing moderator", e);
    }
  };

  return (
    <div className="paper-texture min-h-screen font-sans text-gray-800 pb-12 flex flex-col">
      <header className="bg-gradient-to-r from-[#C1121F] to-[#780A10] text-white p-4 shadow-md sticky top-0 z-50">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
            <h1 className="text-sm font-black tracking-wider uppercase flex items-center gap-2">Admin Panel</h1>
            <button onClick={onClose} className="bg-white text-[#C1121F] p-1 px-3 rounded text-[10px] font-bold tracking-wider uppercase shadow-sm">Close</button>
        </div>
      </header>
      
      <main className="max-w-4xl mx-auto w-full px-4 mt-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-150 space-y-6">
            <h2 className="text-xl font-black text-gray-900 border-b pb-4">Moderator Management</h2>
            
            <form onSubmit={handleAddModerator} className="space-y-4 p-4 bg-gray-50 rounded-xl border border-gray-100">
                <h3 className="font-bold text-sm text-gray-800">Add New Moderator</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input type="text" placeholder="Name" value={newModName} onChange={e => setNewModName(e.target.value)} className="p-2 border rounded-lg" required/>
                    <input type="email" placeholder="Email" value={newModEmail} onChange={e => setNewModEmail(e.target.value)} className="p-2 border rounded-lg" required/>
                </div>
                <div className="flex gap-2">
                    <input type="text" value={newModCode} readOnly className="p-2 border rounded-lg flex-1 font-mono"/>
                    <button type="submit" className="bg-[#C1121F] text-white px-4 py-2 rounded-lg font-bold">Add Moderator</button>
                </div>
            </form>

            {/* Pending Requests */}
            <div className="space-y-3 pt-6 border-t">
                <h3 className="font-bold text-sm text-gray-800">Pending Moderator Requests</h3>
                <div className="flex justify-between items-center p-3 bg-white border rounded-xl shadow-sm">
                    <div>
                        <p className="font-bold">Rahul Alam</p>
                        <p className="text-xs text-gray-500">rahul.a@example.com</p>
                    </div>
                    <div className="flex gap-2">
                        <button className="text-emerald-600 text-xs font-bold">Approve</button>
                        <button className="text-red-500 text-xs font-bold">Reject</button>
                    </div>
                </div>
            </div>

            <div className="space-y-3">
                <h3 className="font-bold text-sm text-gray-800">Active Moderators</h3>
                {moderators.map((mod, idx) => (
                    <div key={idx} className="flex justify-between items-center p-3 bg-white border rounded-xl shadow-sm">
                        <div>
                            <p className="font-bold">{mod.name}</p>
                            <p className="text-xs text-gray-500 font-mono">{mod.code}</p>
                        </div>
                        <button onClick={() => handleRemoveModerator(mod.id)} className="text-red-500 text-xs font-bold">Remove</button>
                    </div>
                ))}
            </div>
        </div>
      </main>
    </div>
  );
}
