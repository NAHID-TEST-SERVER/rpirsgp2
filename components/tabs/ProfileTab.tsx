'use client';
import { useState, useEffect } from 'react';
import { User, Activity, Droplet, Award, Settings, Bell, Calendar, Edit2, Shield, Heart, MapPin, ChevronRight, Share2, LogOut, CheckCircle, Clock } from 'lucide-react';
import { auth, db, useAuth } from '@/lib/firebase';
import { doc, onSnapshot, setDoc, query, collection, where, deleteDoc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import LoginPage from '../LoginPage';

interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: string;
  bloodGroup?: string;
  lastDonation?: string;
  totalDonations?: number;
  location?: string;
  phone?: string;
  tokens: number;
  gold: number;
  diamonds: number;
}

interface ProfileTabProps {
  onAdminLogin?: () => void;
  onModLogin?: (name: string) => void;
}

export default function ProfileTab({ onAdminLogin, onModLogin }: ProfileTabProps) {
  const user = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<Partial<UserProfile>>({});
  const [bookedRequests, setBookedRequests] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    
    const docRef = doc(db, 'users', user.uid);
    const unsubscribe = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as UserProfile;
        setProfile({ ...data, uid: user.uid });
        setFormData({ ...data, uid: user.uid });
      }
    });

    const q = query(collection(db, 'bloodRequests'), where('bookedBy', '==', user.uid));
    const unsubscribeRequests = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setBookedRequests(data);
    });

    return () => {
      unsubscribe();
      unsubscribeRequests();
    };
  }, [user]);

  const handleSaveProfile = async () => {
    if (!user) return;
    setIsSaving(true);
    try {
      // 1. Update primary user document in 'users' collection
      await setDoc(doc(db, 'users', user.uid), formData, { merge: true });

      // 2. Synchronize with the public 'donors' collection
      if (formData.role === 'donor') {
        const donorData = {
          name: formData.name || '',
          group: formData.bloodGroup || '',
          location: formData.location || '',
          phone: formData.phone || '',
          date: formData.lastDonation || '',
          verified: true
        };
        await setDoc(doc(db, 'donors', user.uid), donorData, { merge: true });
      } else {
        // If opted out, remove from public donors collection to respect privacy
        await deleteDoc(doc(db, 'donors', user.uid));
      }

      setIsEditing(false);
    } catch (e) {
      console.error("Error updating profile", e);
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Logout error", err);
    }
  };

  if (user === undefined) {
    return (
      <div className="p-8 flex flex-col items-center justify-center h-full text-center space-y-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
        <p className="text-gray-500 text-sm">Loading profile data...</p>
      </div>
    );
  }

  if (user === null) {
    return (
      <LoginPage 
        onAdminLogin={() => onAdminLogin && onAdminLogin()}
        onModLogin={(name) => onModLogin && onModLogin(name)}
      />
    );
  }

  if (!profile) {
    return (
      <div className="p-8 flex flex-col items-center justify-center h-full text-center space-y-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
        <p className="text-gray-500 text-sm">Loading profile data...</p>
      </div>
    );
  }

  // Calculate days since last donation
  let daysSinceDonation = null;
  let nextEligibleDate = null;
  let canDonate = true;
  
  if (profile.lastDonation) {
    const lastDate = new Date(profile.lastDonation);
    const today = new Date();
    const diffTime = Math.abs(today.getTime() - lastDate.getTime());
    daysSinceDonation = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    // Typically 90 days (3 months) for next donation
    const eligibleTime = new Date(lastDate);
    eligibleTime.setDate(eligibleTime.getDate() + 90);
    nextEligibleDate = eligibleTime.toLocaleDateString();
    
    if (daysSinceDonation < 90) {
      canDonate = false;
    }
  }

  return (
    <div className="p-4 space-y-6 pb-24 paper-texture min-h-screen">
      {/* Header section */}
      <div className="relative rounded-2xl overflow-hidden paper-box p-4">
        <div className="absolute top-0 right-0 p-4 opacity-5">
          <Heart className="w-32 h-32 text-red-500" />
        </div>
        
        <div className="relative z-10 flex items-center gap-3">
          <div className="relative w-20 h-20 bg-red-50 rounded-full flex items-center justify-center shadow-inner border border-red-100 flex-shrink-0">
            {user.photoURL ? (
              <img src={user.photoURL} alt="Profile" className="w-full h-full rounded-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <User className="w-10 h-10 text-red-300" />
            )}
            {canDonate && (
              <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 bg-green-500 border-2 border-white rounded-full flex items-center justify-center" title="Ready to Donate">
                <CheckCircle className="w-2.5 h-2.5 text-white" />
              </div>
            )}
          </div>
          <div className="flex-1 w-full space-y-0.5">
            <div className="flex justify-between items-start w-full">
              <div>
                <h1 className="text-lg font-bold text-gray-900">{profile.name}</h1>
                <p className="text-gray-500 text-xs flex items-center gap-0.5">
                  <MapPin className="w-3 h-3" /> {profile.location || 'Location Not Set'}
                </p>
                <div className="flex flex-wrap items-center gap-1 mt-1">
                  <span className="inline-flex items-center gap-1 bg-stone-100 text-stone-600 text-[10px] font-medium px-2 py-0.5 rounded-md">
                     🏆 {profile.gold} Gold • 💎 {profile.diamonds} Diamond
                  </span>
                  {profile.bloodGroup ? (
                    <span className="inline-flex items-center gap-1 bg-red-100 text-red-700 text-[10px] font-bold px-2 py-0.5 rounded-md">
                      <Droplet className="w-3 h-3" /> Blood: {profile.bloodGroup}
                    </span>
                  ) : null}
                  {profile.role === 'donor' ? (
                    <span className="inline-flex items-center gap-1 bg-emerald-105 bg-emerald-100 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-md" title="Listed in Public Donor Registry">
                      ✨ Active Donor
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 bg-stone-100 text-stone-500 text-[10px] font-medium px-2 py-0.5 rounded-md">
                      👤 Member
                    </span>
                  )}
                </div>
              </div>
              <button 
                onClick={() => setIsEditing(!isEditing)}
                className="p-1.5 bg-gray-100 hover:bg-gray-200 rounded-full transition text-gray-600"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {isEditing && (
        <div className="paper-box p-5 rounded-2xl animate-in fade-in slide-in-from-top-4">
          <h3 className="font-bold mb-4 text-gray-800">Edit Profile</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Full Name</label>
              <input 
                type="text" 
                value={formData.name || ''} 
                onChange={e => setFormData({...formData, name: e.target.value})}
                className="w-full text-sm p-2 border rounded-lg bg-gray-50 outline-none focus:ring-2 focus:ring-red-100"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Blood Group</label>
                <select 
                  value={formData.bloodGroup || ''} 
                  onChange={e => setFormData({...formData, bloodGroup: e.target.value})}
                  className="w-full text-sm p-2 border rounded-lg bg-gray-50 outline-none focus:ring-2 focus:ring-red-100"
                >
                  <option value="">Select</option>
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Phone</label>
                <input 
                  type="text" 
                  value={formData.phone || ''} 
                  onChange={e => setFormData({...formData, phone: e.target.value})}
                  className="w-full text-sm p-2 border rounded-lg bg-gray-50 outline-none focus:ring-2 focus:ring-red-100"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Location</label>
              <input 
                type="text" 
                value={formData.location || ''} 
                onChange={e => setFormData({...formData, location: e.target.value})}
                className="w-full text-sm p-2 border rounded-lg bg-gray-50 outline-none focus:ring-2 focus:ring-red-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Last Donation Date</label>
              <input 
                type="date" 
                value={formData.lastDonation || ''} 
                onChange={e => setFormData({...formData, lastDonation: e.target.value})}
                className="w-full text-sm p-2 border rounded-lg bg-gray-50 outline-none focus:ring-2 focus:ring-red-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Donor Registration Status</label>
              <select 
                value={formData.role || 'user'} 
                onChange={e => setFormData({...formData, role: e.target.value})}
                className="w-full text-sm p-2 border rounded-lg bg-gray-50 outline-none focus:ring-2 focus:ring-red-100 font-medium"
              >
                <option value="user">Private Member (Receiver / Finder only)</option>
                <option value="donor">Active Blood Donor (Listed in public directory)</option>
              </select>
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={handleSaveProfile} disabled={isSaving} className="flex-1 bg-red-600 text-white font-medium text-sm py-2 rounded-lg hover:bg-red-700 disabled:bg-gray-400">
                {isSaving ? 'Saving...' : 'Save'}
              </button>
              <button onClick={() => setIsEditing(false)} disabled={isSaving} className="flex-1 bg-gray-200 text-gray-700 font-medium text-sm py-2 rounded-lg hover:bg-gray-300">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Bento Grid Stats */}
      <div className="grid grid-cols-2 gap-3">
        <div className="paper-box p-4 rounded-xl flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
            <Droplet className="w-4 h-4 text-red-500" />
          </div>
          <div>
            <p className="text-sm font-bold text-gray-800">{profile.totalDonations || 0}</p>
            <p className="text-[9px] text-gray-500 font-medium uppercase tracking-wider">Donations</p>
          </div>
        </div>
        
        <div className="paper-box p-4 rounded-xl flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-amber-50 flex items-center justify-center flex-shrink-0">
            <Award className="w-4 h-4 text-amber-500" />
          </div>
          <div>
            <p className="text-sm font-bold text-gray-800">{((profile.totalDonations || 0) * 3)}</p>
            <p className="text-[9px] text-gray-500 font-medium uppercase tracking-wider">Lives Saved</p>
          </div>
        </div>

        <div className="paper-box p-4 rounded-xl flex items-center gap-3 col-span-2">
            <div className={`w-8 h-8 rounded-full ${canDonate ? 'bg-green-50' : 'bg-orange-50'} flex items-center justify-center flex-shrink-0`}>
              {canDonate ? <CheckCircle className="w-4 h-4 text-green-500" /> : <Clock className="w-4 h-4 text-orange-500" />}
            </div>
            <div className="flex-1">
              <p className="text-xs font-bold text-gray-800">{canDonate ? 'Ready to Donate' : 'On Cooldown'}</p>
              <p className="text-[9px] text-gray-400 mt-0.5">
                {canDonate ? 'Your status is active' : `Next eligible: ${nextEligibleDate}`}
              </p>
            </div>
        </div>
      </div>

      {/* Become a Donor / Toggle Status CTA */}
      <div className="bg-gradient-to-r from-red-50 to-red-100 border border-red-200 p-5 rounded-xl shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-red-900 text-sm">Become a Life Saver</h3>
          <p className="text-xs text-red-700 mt-1">Whether you are a finder or a regular, sign up to donate blood and help your community. Update your availability anytime.</p>
        </div>
        <button 
          onClick={() => {
            setFormData({
              ...formData,
              role: 'donor' // Set role to donor when opting in
            });
            setIsEditing(true);
          }}
          className="flex-shrink-0 bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-4 py-2 rounded-lg shadow-sm transition"
        >
          {profile.role === 'donor' ? 'Manage Donor Profile' : 'Opt-in as Donor'}
        </button>
      </div>

      {/* Main Settings Menu */}
      <div className="paper-box rounded-2xl overflow-hidden">
        <div className="divide-y divide-gray-50">
          <button className="w-full px-5 py-4 flex items-center gap-4 hover:bg-gray-50 transition text-left">
            <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center flex-shrink-0">
              <Calendar className="w-4 h-4 text-slate-600" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-gray-800">Donation History</p>
              <p className="text-xs text-gray-500">View your past donations in the network</p>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-300" />
          </button>
          
          {bookedRequests.length > 0 && (
            <div className="px-5 py-4 bg-gray-50">
              <h3 className="text-sm font-bold text-gray-800 mb-3">Booked Requests</h3>
              <div className="space-y-2">
                {bookedRequests.map(req => (
                  <div key={req.id} className="bg-white p-3 rounded-lg border border-gray-100 text-xs">
                    <p className="font-bold">{req.bloodGroup}</p>
                    <p className="text-gray-500">{req.location}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <button className="w-full px-5 py-4 flex items-center gap-4 hover:bg-gray-50 transition text-left">
            <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center flex-shrink-0">
              <Shield className="w-4 h-4 text-slate-600" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-gray-800">Privacy & Security</p>
              <p className="text-xs text-gray-500">Manage who can see your contact info</p>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-300" />
          </button>

          <button className="w-full px-5 py-4 flex items-center gap-4 hover:bg-gray-50 transition text-left">
            <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center flex-shrink-0">
              <Share2 className="w-4 h-4 text-slate-600" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-gray-800">Invite Friends</p>
              <p className="text-xs text-gray-500">Grow the donor community</p>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-300" />
          </button>

          <button onClick={handleLogout} className="w-full px-5 py-4 flex items-center gap-4 hover:bg-red-50 transition text-left group">
            <div className="w-8 h-8 rounded-full bg-red-50 group-hover:bg-red-100 flex items-center justify-center flex-shrink-0 transition">
              <LogOut className="w-4 h-4 text-red-600" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-red-600">Log Out</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}

