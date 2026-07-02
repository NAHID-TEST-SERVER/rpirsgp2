'use client';
import { useState, useEffect } from 'react';
import { collection, getDocs, query } from 'firebase/firestore';
import { db, useAuth } from '@/lib/firebase';
import { Search, Lock, AlertTriangle } from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';

export default function BloodTab() {
  const user = useAuth();
  const [donors, setDonors] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');

  useEffect(() => {
    async function fetchDonors() {
      try {
        const q = query(collection(db, 'donors'));
        const querySnapshot = await getDocs(q);
        setDonors(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err) {
        console.error("Error fetching donors:", err);
      }
    }
    fetchDonors();
  }, []);

  useEffect(() => {
    if (!user) {
        const timer = setTimeout(() => {
            setProfile(null);
        }, 0);
        return () => clearTimeout(timer);
    }
    const docRef = doc(db, 'users', user.uid);
    const unsubscribe = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        setProfile(docSnap.data());
      }
    });
    return unsubscribe;
  }, [user]);

  // Completion logic (5 fields: name, bloodGroup, location, phone, lastDonation)
  const calculateCompletion = () => {
    if (!profile) return 0;
    const fields = ['name', 'bloodGroup', 'location', 'phone', 'lastDonation'];
    const filled = fields.filter(f => profile[f] && profile[f] !== '').length;
    return (filled / fields.length) * 100;
  };

  const completion = calculateCompletion();
  const canViewContact = user && completion >= 80;

  const filtered = donors.filter(d => 
    (search === '' || (d.name?.toLowerCase() || '').includes(search.toLowerCase()) || (d.location?.toLowerCase() || '').includes(search.toLowerCase())) &&
    (filter === '' || d.group === filter)
  );

  return (
    <div className="p-4 space-y-4 paper-texture min-h-screen">
      <h2 className="text-xl font-bold">Donor List</h2>
      
      {!canViewContact && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl flex gap-3 items-center">
            <AlertTriangle className="text-amber-600 w-8 h-8" />
            <div>
                <p className="text-sm font-bold text-amber-900">{user ? "Complete your profile" : "Log in to view contact info"}</p>
                <p className="text-xs text-amber-700">
                    {user ? `Your profile is ${completion.toFixed(0)}% complete. Please complete 80% to view contact info.` 
                          : "You are currently viewing a restricted list. Log in to see contact details."}
                </p>
            </div>
        </div>
      )}

      <div className="space-y-2">
         <div className="relative">
             <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
             <input className="w-full p-2 pl-10 border rounded-lg" placeholder="Search name or location..." value={search} onChange={e => setSearch(e.target.value)} />
         </div>
         <select className="w-full p-2 border rounded-lg" value={filter} onChange={e => setFilter(e.target.value)}>
             <option value="">All Blood Groups</option>
             {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map(g => <option key={g} value={g}>{g}</option>)}
         </select>
      </div>

      <div className="space-y-2">
        {filtered.map(donor => (
           <div key={donor.id} className="p-4 bg-white border rounded-xl shadow-sm flex justify-between items-center">
             <div>
                <p className="font-bold">{donor.name}</p>
                <p className="text-sm text-gray-500">{donor.location}</p>
                {!canViewContact && (
                    <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                        <Lock className="w-3 h-3" /> Contact hidden
                    </p>
                )}
                {canViewContact && (
                    <p className="text-xs text-blue-600 mt-1 font-bold">{donor.phone || 'No phone'}</p>
                )}
             </div>
             <span className="font-bold text-red-600 border px-3 py-1 rounded-lg bg-red-50">{donor.group}</span>
           </div>
        ))}
      </div>
    </div>
  );
}
