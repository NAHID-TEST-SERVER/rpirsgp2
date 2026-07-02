'use client';

import { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Activity, 
  AlertTriangle,
  Award, 
  Bell, 
  CheckCircle, 
  Compass, 
  Cpu, 
  Database, 
  Droplet, 
  Flame, 
  Heart, 
  Info, 
  Laptop, 
  LogOut, 
  MapPin, 
  Milestone, 
  Plus, 
  RefreshCw, 
  Save, 
  Server, 
  Smartphone, 
  TrendingUp, 
  Users, 
  Trash2,
  FileText,
  Clock,
  Briefcase
} from 'lucide-react';
import { auth, db } from '../../lib/firebase';
import { doc, onSnapshot, setDoc, collection, addDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import * as motion from 'motion/react-client';

type ModTab = 'overview' | 'donors' | 'dispatch' | 'crewduty' | 'future';

export default function ModeratorDashboard({ 
  onClose, 
  moderatorName = 'Authorized Moderator' 
}: { 
  onClose: () => void;
  moderatorName?: string;
}) {
  const [activeTab, setActiveTab] = useState<ModTab>('overview');
  const [user, setUser] = useState<any>(null);

  // Synchronized Config States from Firestore settings/global_config
  const [adminNotice, setAdminNotice] = useState('scout drill on Saturday at 10:00 AM');
  const [crewStatus, setCrewStatus] = useState<'active' | 'suspended'>('active');

  // Blood Donors state (local fallback, matching main app database)
  const [donors, setDonors] = useState([
    { id: '1', name: 'Rahim Uddin', group: 'O+', location: 'Rajshahi Town', verified: true, date: '21-May-2026' },
    { id: '2', name: 'Karimul Islam', group: 'AB+', location: 'RMC Campus', verified: false, date: '10-June-2026' },
    { id: '3', name: 'Sabbir Hossain', group: 'B-', location: 'Talaimari', verified: true, date: '12-June-2026' },
    { id: '4', name: 'Taskin Ahmed', group: 'A+', location: 'Kazla, Rajshahi', verified: false, date: '15-June-2026' }
  ]);

  // Command Logs (Simulating active moderator activities)
  const [cmdLogs, setCmdLogs] = useState<Array<{ time: string, action: string, type: string }>>([
    { time: '12:45 PM', action: `Moderator session started under credentials: [${moderatorName}]`, type: 'info' },
    { time: '12:15 PM', action: 'Initiated Rover Scout Blood Verification engine', type: 'success' },
    { time: '10:00 AM', action: 'Synchronized with primary scout communications satellite', type: 'system' }
  ]);

  // Form inputs for verification & dispatches
  const [newDonorName, setNewDonorName] = useState('');
  const [newDonorGroup, setNewDonorGroup] = useState('O+');
  const [newDonorLoc, setNewDonorLoc] = useState('');

  const [dispatchAlertMsg, setDispatchAlertMsg] = useState('');
  const [dispatchUrgency, setDispatchUrgency] = useState<'LOW' | 'MEDIUM' | 'HIGH'>('HIGH');

  // Crew Duty Tracker
  const [rosters, setRosters] = useState([
    { id: 1, name: 'Main Campus Patrol', status: 'Completed', crewCount: 4, leader: 'Asif Mahmud' },
    { id: 2, name: 'Blood Drive Support RMC', status: 'In-Game', crewCount: 6, leader: 'Sabbir Hossain' },
    { id: 3, name: 'RPI Gate Security Duty', status: 'Scheduled', crewCount: 3, leader: 'Tanvir Rahman' }
  ]);
  const [newRosterName, setNewRosterName] = useState('');
  const [newRosterLeader, setNewRosterLeader] = useState('');
  const [newRosterCount, setNewRosterCount] = useState(4);

  // Futuristic Modules Simulations
  const [isQrSannerActive, setIsQrScannerActive] = useState(false);
  const [scannedBadgeInfo, setScannedBadgeInfo] = useState<string | null>(null);
  const [bloodBankReserve, setBloodBankReserve] = useState({ 'O+': 12, 'A+': 5, 'B-': 2, 'AB+': 8 });

  // Track Firebase status
  useEffect(() => {
    const unsubAuth = auth.onAuthStateChanged((usr) => {
      setUser(usr);
    });

    const unsubSnap = onSnapshot(doc(db, 'settings', 'global_config'), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        if (data.adminNotice) setAdminNotice(data.adminNotice);
        if (data.crewStatus) setCrewStatus(data.crewStatus);
      }
    }, (error) => {
      console.warn("Moderator Dashboard snapshot load bypassed:", error);
    });

    return () => {
      unsubAuth();
      unsubSnap();
    };
  }, []);

  const addLog = (action: string, type: string) => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setCmdLogs(prev => [{ time, action, type }, ...prev].slice(0, 15));
  };

  const handleToggleVerifyDonor = (id: string) => {
    setDonors(prev => prev.map(d => {
      if (d.id === id) {
        const nextState = !d.verified;
        addLog(`Changed donor status of [${d.name}] to ${nextState ? 'Verified ✅' : 'Pending ⏳'}`, 'verification');
        return { ...d, verified: nextState };
      }
      return d;
    }));
  };

  const handleAddNewDonor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDonorName.trim()) return;
    const newD = {
      name: newDonorName.trim(),
      group: newDonorGroup,
      location: newDonorLoc.trim() || 'Rajshahi Town',
      verified: true,
      date: new Date().toISOString()
    };
    try {
      await addDoc(collection(db, 'donors'), newD);
      addLog(`Moderator added and pre-verified donor: ${newD.name} (${newD.group})`, 'plus');
      setNewDonorName('');
      setNewDonorLoc('');
    } catch (err) {
      console.error("Error adding donor:", err);
    }
  };

  const handleCreateDispatchAlert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispatchAlertMsg.trim()) return;
    addLog(`BROADCAST DISPATCH TRIGGERED: [${dispatchUrgency}] ${dispatchAlertMsg.trim()}`, 'alert');
    setDispatchAlertMsg('');
  };

  const handleAddNewRoster = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRosterName.trim()) return;
    const newR = {
      id: rosters.length + 1,
      name: newRosterName.trim(),
      status: 'Scheduled',
      crewCount: newRosterCount,
      leader: newRosterLeader.trim() || 'Scout Leader'
    };
    setRosters(prev => [...prev, newR]);
    addLog(`Moderator listed field patrol roster: [${newR.name}] led by ${newR.leader}`, 'crew');
    setNewRosterName('');
    setNewRosterLeader('');
    setNewRosterCount(4);
  };

  const simulateQrScan = () => {
    setIsQrScannerActive(true);
    setScannedBadgeInfo('Scanning dynamic security code...');
    setTimeout(() => {
      const badges = [
        'ID: RPI-R-7701. Rank: Troop Leader (Verified)',
        'ID: RPI-R-3542. Rank: Scout Mate (A+ Blood Verified)',
        'ID: RPI-R-1090. Rank: Roving Assistant (Warning: Roster expired)'
      ];
      setScannedBadgeInfo(badges[Math.floor(Math.random() * badges.length)]);
      addLog('Successfully scanned dynamic digital scout e-badge passport', 'qr');
    }, 2500);
  };

  return (
    <div className="flex flex-col md:flex-row min-h-screen paper-texture text-gray-800 font-sans">
      
      {/* Left Sidebar Menu */}
      <div className="w-full md:w-64 bg-gray-900 text-white flex flex-col p-4 border-r border-gray-800 flex-shrink-0">
        
        {/* Panel Title */}
        <div className="flex items-center gap-2 mb-6 border-b border-gray-800 pb-4">
          <div className="w-8 h-8 rounded bg-gradient-to-tr from-amber-500 to-orange-600 flex items-center justify-center text-white">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xs font-black tracking-wider text-orange-400">RPI SECURITY</h1>
            <p className="text-[9px] text-gray-400 uppercase tracking-widest">Moderator Board v5.2</p>
          </div>
        </div>

        {/* Current Moderator Identity Info */}
        <div className="bg-gray-800/80 p-3 rounded-lg border border-gray-750 mb-6 space-y-1.5">
          <p className="text-[8px] uppercase text-orange-400 font-bold tracking-wider">Active Credentials</p>
          <div className="flex items-center gap-2">
            <div className="w-3.5 h-3.5 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
            <p className="text-[10.5px] font-extrabold truncate text-gray-150">{moderatorName}</p>
          </div>
          <p className="text-[8px] text-gray-400">Auth Level: security moderator console</p>
        </div>

        {/* Navigation Tabs */}
        <div className="flex-1 space-y-1.5 text-xs text-gray-300">
          <button
            onClick={() => setActiveTab('overview')}
            className={`w-full flex items-center justify-between p-2.5 rounded-lg transition-all ${activeTab === 'overview' ? 'bg-orange-600 text-white font-bold shadow-md' : 'hover:bg-gray-800'}`}
          >
            <span className="flex items-center gap-2">
              <Activity className="w-4 h-4" /> Overview Dashboard
            </span>
          </button>

          <button
            onClick={() => setActiveTab('donors')}
            className={`w-full flex items-center justify-between p-2.5 rounded-lg transition-all ${activeTab === 'donors' ? 'bg-orange-600 text-white font-bold shadow-md' : 'hover:bg-gray-800'}`}
          >
            <span className="flex items-center gap-2">
              <Droplet className="w-4 h-4" /> Donor Approval Registry
            </span>
            <span className="text-[8px] bg-red-600 text-white px-1.5 py-0.5 rounded-full font-bold">
              {donors.filter(d => !d.verified).length} New
            </span>
          </button>

          <button
            onClick={() => setActiveTab('dispatch')}
            className={`w-full flex items-center justify-between p-2.5 rounded-lg transition-all ${activeTab === 'dispatch' ? 'bg-orange-600 text-white font-bold shadow-md' : 'hover:bg-gray-800'}`}
          >
            <span className="flex items-center gap-2">
              <Bell className="w-4 h-4" /> Moderator Alerts &amp; Dispatch
            </span>
          </button>

          <button
            onClick={() => setActiveTab('crewduty')}
            className={`w-full flex items-center justify-between p-2.5 rounded-lg transition-all ${activeTab === 'crewduty' ? 'bg-orange-600 text-white font-bold shadow-md' : 'hover:bg-gray-800'}`}
          >
            <span className="flex items-center gap-2">
              <Briefcase className="w-4 h-4" /> Patrol Duty Roster
            </span>
          </button>

          <button
            onClick={() => setActiveTab('future')}
            className={`w-full flex items-center justify-between p-2.5 rounded-lg transition-all ${activeTab === 'future' ? 'bg-orange-600 text-white font-bold shadow-md' : 'hover:bg-gray-800'}`}
          >
            <span className="flex items-center gap-2">
              <Cpu className="w-4 h-4" /> Futuristic Scout Extensions
            </span>
            <span className="text-[8px] bg-amber-500/25 text-amber-400 border border-amber-500/40 px-1 rounded">v6.0</span>
          </button>
        </div>

        {/* Exit & Lock Actions */}
        <div className="border-t border-gray-800 pt-4 mt-4 space-y-2">
          {(!user || user.email !== 'info.rpirsg@gmail.com') && (
            <div className="p-2 rounded bg-amber-950/40 border border-amber-900/40 text-[8.5px] text-amber-200">
              Database Write Sync Mode: Unauthenticated edits cannot write to global Firestore document. Sign in with info.rpirsg@gmail.com at the main screen menus.
            </div>
          )}

          <button
            onClick={onClose}
            className="w-full bg-gray-800 hover:bg-red-950 text-gray-200 hover:text-white p-2 rounded-lg text-[10.5px] font-semibold flex items-center justify-center gap-2 transition-colors border border-gray-700"
          >
            <LogOut className="w-3.5 h-3.5" /> Lock &amp; Exit Dashboard
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col p-4 md:p-6 overflow-y-auto">
        
        {/* Header Ticker */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-gray-200 mb-6 gap-3">
          <div>
            <span className="text-[8.5px] uppercase tracking-widest font-bold text-orange-600">Console Directories</span>
            <h2 className="text-lg font-black text-gray-900 flex items-center gap-2 leading-none">
              Command Center Info
              <span className="bg-emerald-100 text-emerald-800 text-[8.5px] font-extrabold px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" /> Live
              </span>
            </h2>
          </div>

          {/* Alert Notice Section */}
          <div className="bg-[#FAF0E6] p-2.5 rounded-lg border border-[#ECDCC3] max-w-sm text-[9.5px]">
            <p className="font-extrabold text-orange-850 uppercase tracking-wider mb-0.5">Notice &amp; Emergency:</p>
            <p className="text-gray-700 italic font-medium leading-relaxed">&ldquo;{adminNotice}&rdquo;</p>
          </div>
        </div>

        {/* Content Router */}
        <div className="flex-1">
          
          {/* Active Sub Tab 1: Overview */}
          {activeTab === 'overview' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              
              {/* Quick Metrics Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-xl shadow-xs border border-gray-150 relative overflow-hidden">
                  <span className="text-gray-400 font-bold block text-[8px] uppercase tracking-wider">My Patrols</span>
                  <span className="text-2xl font-black text-[#C1121F] mt-1 block">14 Crews</span>
                  <p className="text-[8px] text-gray-500 mt-1">Rajshahi Campus Division</p>
                </div>

                <div className="bg-white p-4 rounded-xl shadow-xs border border-gray-150 relative overflow-hidden">
                  <span className="text-gray-400 font-bold block text-[8px] uppercase tracking-wider">System Status</span>
                  <span className="text-2xl font-black text-emerald-750 mt-1 block">Active</span>
                  <p className="text-[8px] text-gray-500 mt-1">Scout Heartbeat normal</p>
                </div>

                <div className="bg-white p-4 rounded-xl shadow-xs border border-gray-150 relative overflow-hidden">
                  <span className="text-gray-400 font-bold block text-[8px] uppercase tracking-wider">Donors Loaded</span>
                  <span className="text-2xl font-black text-blue-800 mt-1 block">{donors.length}</span>
                  <p className="text-[8px] text-gray-500 mt-1">Verified registries listed</p>
                </div>

                <div className="bg-white p-4 rounded-xl shadow-xs border border-gray-150 relative overflow-hidden">
                  <span className="text-gray-400 font-bold block text-[8px] uppercase tracking-wider">Security Audit</span>
                  <span className="text-2xl font-black text-[#C1121F] mt-1 block">PASS</span>
                  <p className="text-[8px] text-gray-500 mt-1">DB ID: ai-studio-7ae082a6</p>
                </div>
              </div>

              {/* Middle Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Active Patrol List */}
                <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs lg:col-span-2 space-y-3">
                  <h3 className="font-extrabold text-[#C1121F] text-[10.5px] uppercase tracking-wider border-b pb-2 flex items-center justify-between">
                    <span>Field Patrol Crews Logged</span>
                    <span className="text-[9px] text-[#C1121F] px-2 py-0.5 rounded bg-red-50 border border-red-100">Live Shifts</span>
                  </h3>
                  
                  <div className="divide-y divide-gray-100 text-[10.5px]">
                    {rosters.map(roster => (
                      <div key={roster.id} className="py-2.5 flex items-center justify-between">
                        <div>
                          <p className="font-bold text-gray-800">{roster.name}</p>
                          <p className="text-[8.5px] text-gray-500">Leader: {roster.leader} • {roster.crewCount} personnel</p>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[8.5px] font-black border ${
                          roster.status === 'Completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-250' :
                          roster.status === 'In-Game' ? 'bg-amber-50 text-amber-700 border-amber-250' :
                          'bg-blue-50 text-blue-700 border-blue-250'
                        }`}>
                          {roster.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Operations Terminal Logs */}
                <div className="bg-gray-900 text-[#00FF66] p-4 rounded-xl font-mono text-[9px] shadow-lg border border-gray-800 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between border-b border-gray-800 pb-2 mb-3">
                      <span className="text-[8px] uppercase text-gray-400 font-extrabold tracking-widest">Moderator Diagnostics</span>
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    </div>
                    <div className="space-y-11.5 max-h-48 overflow-y-auto pr-1">
                      {cmdLogs.map((log, idx) => (
                        <div key={idx} className="mb-2 leading-relaxed">
                          <span className="text-gray-500">[{log.time}]</span>{' '}
                          <span className={log.type === 'alert' ? 'text-orange-400 font-bold' : log.type === 'success' ? 'text-[#00FF66]' : 'text-gray-300'}>
                            {log.action}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="pt-3 border-t border-gray-850 flex items-center justify-between text-gray-500 text-[7.5px] uppercase">
                    <span>Terminal Link Secure</span>
                    <span>v5.2</span>
                  </div>
                </div>

              </div>

            </motion.div>
          )}

          {/* Active Sub Tab 2: Donor Approval Registry */}
          {activeTab === 'donors' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Verified Donor Approval List */}
                <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs lg:col-span-2 space-y-4">
                  <div className="border-b pb-2 flex justify-between items-center">
                    <div>
                      <h3 className="font-extrabold text-[#C1121F] text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                        <Droplet className="w-4 h-4 text-red-600" /> Verify Blood Donor Accounts
                      </h3>
                      <p className="text-[9.5px] text-gray-500 mt-0.5">Moderate who is verified as an active blood donor for the Rajshahi Polytechnic Group.</p>
                    </div>
                    <span className="text-[9px] bg-red-50 text-[#C1121F] font-bold border border-red-100 px-2 py-0.5 rounded">
                      {donors.filter(d => !d.verified).length} awaiting moderations
                    </span>
                  </div>

                  <div className="divide-y divide-gray-150 text-[10.5px]">
                    {donors.map(donor => (
                      <div key={donor.id} className="py-3 flex items-center justify-between hover:bg-gray-50 px-2 rounded-lg transition-colors">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-gray-800 text-xs">{donor.name}</span>
                            <span className="font-black bg-[#C1121F] text-white px-2 py-0.5 rounded text-[8.5px] tracking-wide">{donor.group}</span>
                          </div>
                          <p className="text-[8.5px] text-gray-500">
                            Location: {donor.location} • Enrolled: {donor.date}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleVerifyDonor(donor.id)}
                            className={`p-1 px-3 rounded-full text-[9.5px] font-extrabold transition-all border ${
                              donor.verified 
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' 
                                : 'bg-red-50 text-[#C1121F] border-red-200 hover:bg-red-100'
                            }`}
                          >
                            {donor.verified ? 'Verified ✅' : 'Verify Account ⏳'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Moderator Adding Donors directly */}
                <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs space-y-4">
                  <div className="border-b pb-2">
                    <h3 className="font-extrabold text-orange-650 text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                      <Plus className="w-4 h-4 text-orange-600" /> Direct-Add Verified Donor
                    </h3>
                    <p className="text-[9px] text-gray-500 mt-0.5">Instantly add a scout as a confirmed active volunteer donor.</p>
                  </div>

                  <form onSubmit={handleAddNewDonor} className="space-y-3.5">
                    <div className="space-y-1">
                      <label className="text-[9.5px] font-bold text-gray-600 block">Volunteer Name</label>
                      <input 
                        type="text" 
                        required
                        placeholder="e.g., Alomgir Hossain" 
                        value={newDonorName}
                        onChange={(e) => setNewDonorName(e.target.value)}
                        className="w-full p-2 border border-gray-250 bg-[#FAF7F2] rounded text-[10.5px] focus:ring-1 focus:ring-orange-500 font-medium" 
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9.5px] font-bold text-gray-600 block">Blood Group</label>
                      <select 
                        value={newDonorGroup}
                        onChange={(e) => setNewDonorGroup(e.target.value)}
                        className="w-full p-2 border border-gray-255 bg-[#FAF7F2] rounded text-[10.5px] focus:ring-1 focus:ring-orange-500"
                      >
                        <option value="O+">O+</option>
                        <option value="A+">A+</option>
                        <option value="B+">B+</option>
                        <option value="B-">B-</option>
                        <option value="AB+">AB+</option>
                        <option value="O-">O-</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9.5px] font-bold text-gray-600 block">Campus Location / Contact</label>
                      <input 
                        type="text" 
                        placeholder="e.g., Hostel Block B" 
                        value={newDonorLoc}
                        onChange={(e) => setNewDonorLoc(e.target.value)}
                        className="w-full p-2 border border-gray-250 bg-[#FAF7F2] rounded text-[10.5px] focus:ring-1 focus:ring-orange-500 font-medium" 
                      />
                    </div>

                    <button 
                      type="submit"
                      className="w-full bg-[#C1121F] hover:bg-red-850 text-white p-2 rounded text-[10.5px] font-bold transition-all flex items-center justify-center gap-1 shadow-sm font-sans"
                    >
                      <Plus className="w-3.5 h-3.5" /> Save Direct verified donor
                    </button>
                  </form>
                </div>

              </div>

            </motion.div>
          )}

          {/* Active Sub Tab 3: Alerts & Dispatch */}
          {activeTab === 'dispatch' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Trigger Alerts Form */}
                <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs lg:col-span-2 space-y-4">
                  <div className="border-b pb-2">
                    <h3 className="font-extrabold text-[#C1121F] text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                      <Bell className="w-4 h-4 text-[#C1121F]" /> Broadcast Emergency Group Alert
                    </h3>
                    <p className="text-[9.5px] text-gray-500 mt-0.5 font-medium">Moderate live announcements that display immediately in the local notice block ticker.</p>
                  </div>

                  <form onSubmit={handleCreateDispatchAlert} className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-[9.5px] font-bold text-gray-600">Urgent Level Priority</label>
                      <div className="flex gap-2">
                        {(['LOW', 'MEDIUM', 'HIGH'] as const).map(prio => (
                          <button
                            key={prio}
                            type="button"
                            onClick={() => setDispatchUrgency(prio)}
                            className={`flex-1 py-1.5 rounded-lg border text-[9.5px] font-black uppercase transition-all ${
                              dispatchUrgency === prio 
                                ? prio === 'HIGH' ? 'bg-red-650 text-white border-red-650' : prio === 'MEDIUM' ? 'bg-amber-500 text-white border-amber-500' : 'bg-blue-650 text-white border-blue-650'
                                : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'
                            }`}
                          >
                            ⭐ {prio} Priority
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9.5px] font-bold text-gray-600 block">Emergency Dispatch message:</label>
                      <textarea
                        required
                        placeholder="e.g. URGENT: 2 units of B- Blood required at RMC. Call coordinator Tanvir: 01712-XXXXXX."
                        value={dispatchAlertMsg}
                        onChange={(e) => setDispatchAlertMsg(e.target.value)}
                        className="w-full text-[10.5px] p-2 bg-[#FAF7F2] border border-gray-250 rounded h-24 focus:ring-1 focus:ring-orange-500 font-medium"
                      />
                    </div>

                    <button 
                      type="submit"
                      className="w-full bg-[#C1121F] text-white p-2 rounded-lg font-bold hover:bg-[#a00f19] text-[10.5px] tracking-wider transition-all shadow-sm"
                    >
                      📡 Broadcast Dispatch Alert Globally
                    </button>
                  </form>
                </div>

                {/* Secure Checkpoints and info */}
                <div className="bg-[#FAF7F2] border border-gray-200 p-4 rounded-xl space-y-4 text-[10px]">
                  <h4 className="font-bold uppercase tracking-wider text-[#C1121F] flex items-center gap-1 border-b pb-1">
                    <Info className="w-3.5 h-3.5" /> Emergency Protocols
                  </h4>
                  <ul className="space-y-2.5 text-gray-600 font-medium leading-relaxed">
                    <li className="flex items-start gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-orange-500 mt-1.5 shrink-0" />
                      <span>Always verify Blood donor matches before dispatching emergency sirens.</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-orange-500 mt-1.5 shrink-0" />
                      <span>Coordinate directly with physical dispatch scouts checking in at RMC.</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-orange-500 mt-1.5 shrink-0" />
                      <span>Only broadcast approved notifications. Avoid repeating identical requests within 30 minutes.</span>
                    </li>
                  </ul>
                </div>

              </div>

            </motion.div>
          )}

          {/* Active Sub Tab 4: Patrol Duty Roster */}
          {activeTab === 'crewduty' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Active Patrol Log list */}
                <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs lg:col-span-2 space-y-3">
                  <div className="border-b pb-2 flex justify-between items-center">
                    <div>
                      <h3 className="font-extrabold text-[#C1121F] text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-emerald-600" /> Duty Patrol schedule log
                      </h3>
                      <p className="text-[9.5px] text-gray-500 mt-0.5">Assign, supervise, or reschedule field duty rosters for available scout personnel.</p>
                    </div>
                  </div>

                  <div className="divide-y divide-gray-100 text-[10.5px]">
                    {rosters.map(r => (
                      <div key={r.id} className="py-2.5 flex items-center justify-between hover:bg-gray-50 px-2 rounded">
                        <div>
                          <p className="font-black text-gray-800">{r.name}</p>
                          <p className="text-[8.5px] text-gray-500">Patrol Squad: {r.crewCount} scouts led by <strong className="text-gray-700">{r.leader}</strong></p>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => {
                              setRosters(prev => prev.map(item => {
                                if (item.id === r.id) {
                                  const nextStatus = item.status === 'Completed' ? 'Scheduled' : item.status === 'Scheduled' ? 'In-Game' : 'Completed';
                                  addLog(`Updated roster status of [${item.name}] to ${nextStatus}`, 'crew');
                                  return { ...item, status: nextStatus };
                                }
                                return item;
                              }));
                            }}
                            className={`px-2 py-0.5 rounded text-[8.5px] font-black border uppercase transition-colors ${
                              r.status === 'Completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                              r.status === 'In-Game' ? 'bg-amber-50 text-amber-700 border-amber-200 animate-pulse' :
                              'bg-indigo-50 text-indigo-700 border-indigo-200'
                            }`}
                          >
                            {r.status}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Add new roster task */}
                <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs space-y-4">
                  <div className="border-b pb-2">
                    <h3 className="font-extrabold text-indigo-650 text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                      <Plus className="w-4 h-4 text-indigo-600" /> Direct-Add Patrol Duty Assignment
                    </h3>
                    <p className="text-[9px] text-gray-500 mt-0.5">Quickly dispatch a crew for gates, rallies, or volunteer blood drives.</p>
                  </div>

                  <form onSubmit={handleAddNewRoster} className="space-y-3.5">
                    <div className="space-y-1">
                      <label className="text-[9.5px] font-bold text-gray-600 block">Duty Event/Location Name</label>
                      <input 
                        type="text" 
                        required
                        placeholder="e.g. Night Camp Security Patrol" 
                        value={newRosterName}
                        onChange={(e) => setNewRosterName(e.target.value)}
                        className="w-full p-2 border border-gray-250 bg-[#FAF7F2] rounded text-[10.5px] focus:ring-1 focus:ring-orange-500 font-medium" 
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9.5px] font-bold text-gray-600 block">Patrol Leader Name</label>
                      <input 
                        type="text" 
                        placeholder="e.g. Rabbi Islam" 
                        value={newRosterLeader}
                        onChange={(e) => setNewRosterLeader(e.target.value)}
                        className="w-full p-2 border border-gray-250 bg-[#FAF7F2] rounded text-[10.5px] focus:ring-1 focus:ring-orange-500 font-medium" 
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9.5px] font-bold text-gray-600 block">Scouts Participating</label>
                      <input 
                        type="number" 
                        min={1} 
                        max={20}
                        value={newRosterCount}
                        onChange={(e) => setNewRosterCount(Number(e.target.value))}
                        className="w-full p-2 border border-gray-250 bg-[#FAF7F2] rounded text-[10.5px] focus:ring-1 focus:ring-orange-500 font-medium" 
                      />
                    </div>

                    <button 
                      type="submit"
                      className="w-full bg-gray-900 border border-gray-800 hover:bg-gray-800 text-white p-2 rounded text-[10.5px] font-bold transition-all flex items-center justify-center gap-1 shadow-sm font-sans"
                    >
                      <Plus className="w-3.5 h-3.5" /> Save patrol roster
                    </button>
                  </form>
                </div>

              </div>

            </motion.div>
          )}

          {/* Active Sub Tab 5: Futuristic Scout Extensions */}
          {activeTab === 'future' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              
              <div className="bg-white p-4 rounded-xl shadow-xs border border-gray-150 space-y-4">
                <div className="border-b pb-2">
                  <h3 className="font-extrabold text-[#C1121F] text-[11.5px] uppercase tracking-wider flex items-center gap-1.5">
                    <Cpu className="w-4 h-4 text-blue-600" /> Future Security Modules (V6.0 pre-integration)
                  </h3>
                  <p className="text-[9.5px] text-gray-500 mt-0.5">Preview next-generation modular additions being developed for the Rajshahi Polytechnic Rover scouts.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Digital QR Badge verification simulator */}
                  <div className="border border-gray-200 p-4 rounded-xl space-y-3.5 bg-[#FAF7F2]">
                    <div className="flex justify-between items-start border-b pb-2">
                      <span className="p-1 px-1.5 bg-indigo-100 text-indigo-700 text-[8px] uppercase tracking-wider font-extrabold rounded">QR Badge Verification System</span>
                      <span className={`w-2.5 h-2.5 rounded-full ${isQrSannerActive ? 'bg-green-500 animate-pulse' : 'bg-gray-300'}`}></span>
                    </div>

                    <div className="py-2.5 flex flex-col items-center justify-center space-y-2 border-2 border-dashed border-gray-200 bg-white rounded-lg">
                      <Smartphone className="w-8 h-8 text-gray-400" />
                      {scannedBadgeInfo ? (
                        <p className="text-[10px] text-gray-800 font-bold px-2 text-center break-all font-mono leading-relaxed bg-emerald-50 text-emerald-800 border border-emerald-150 p-2 rounded">{scannedBadgeInfo}</p>
                      ) : (
                        <p className="text-[9.5px] text-gray-500">Camera scanner engine uninitialized.</p>
                      )}
                    </div>

                    <button 
                      type="button"
                      onClick={simulateQrScan}
                      disabled={isQrSannerActive && !scannedBadgeInfo}
                      className="w-full bg-[#C1121F] hover:bg-red-850 text-white p-2 rounded text-[10px] font-bold flex items-center justify-center gap-1 shadow-xs font-sans disabled:opacity-50"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Initialize simulator verification scan
                    </button>
                  </div>

                  {/* High urgency Blood Reserves visual representation */}
                  <div className="border border-gray-200 p-4 rounded-xl space-y-3 bg-[#FAF7F2]">
                    <div className="flex justify-between items-start border-b pb-2">
                      <span className="p-1 px-1.5 bg-red-100 text-[#C1121F] text-[8px] uppercase tracking-wider font-extrabold rounded">Blood Reserve inventory visualizer</span>
                    </div>

                    <div className="space-y-2 pt-2 text-[10px]">
                      {Object.entries(bloodBankReserve).map(([group, bags]) => (
                        <div key={group} className="space-y-1">
                          <div className="flex justify-between font-bold">
                            <span>Group {group}</span>
                            <span>{bags} bags on hand</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-red-650 h-2 rounded-full" 
                              style={{ width: `${Math.min(100, (bags / 15) * 100)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <p className="text-[8px] text-gray-500">Provides local forecasts and alert signals when any essential group reserve falls below 4 units.</p>
                  </div>

                </div>
              </div>

            </motion.div>
          )}

        </div>

      </div>

    </div>
  );
}
