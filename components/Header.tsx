'use client';
import { useState, useEffect } from 'react';
import { 
  MoreVertical, 
  ShieldCheck, 
  User, 
  Lock, 
  Settings, 
  LogOut, 
  CheckCircle, 
  X, 
  Info,
  Users,
  Bell,
  HeartHandshake,
  Key,
  RefreshCw,
  Compass,
  Flame,
  Activity,
  Award,
  Milestone,
  Heart
} from 'lucide-react';
import { auth, googleProvider, db } from '@/lib/firebase';
import { 
  onAuthStateChanged, 
  signOut, 
  signInWithPopup
} from 'firebase/auth';
import { doc, onSnapshot, setDoc, collection, query, where, getDocs } from 'firebase/firestore';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  
  // Guard background/read snapshots from throwing uncaught runtime exceptions.
  // Writes and security-sensitive updates will still throw so that errors are reported cleanly.
  if (operationType !== OperationType.GET) {
    throw new Error(JSON.stringify(errInfo));
  }
}

const ICON_MAP: Record<string, React.ComponentType<any>> = {
  ShieldCheck,
  Compass,
  Flame,
  Activity,
  Award,
  Milestone,
  Heart
};

export default function Header({
  isAdminAuthed: externalIsAdminAuthed,
  setIsAdminAuthed: externalSetIsAdminAuthed,
  isModAuthed: externalIsModAuthed,
  setIsModAuthed: externalSetIsModAuthed,
  currentModName: externalCurrentModName,
  setCurrentModName: externalSetCurrentModName
}: {
  isAdminAuthed?: boolean;
  setIsAdminAuthed?: (val: boolean) => void;
  isModAuthed?: boolean;
  setIsModAuthed?: (val: boolean) => void;
  currentModName?: string;
  setCurrentModName?: (val: string) => void;
} = {}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [modalType, setModalType] = useState<'login' | 'admin' | 'moderator' | null>(null);
  
  // Auth Form State
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  // Core Branding and Configuration States
  const [logoType, setLogoType] = useState<'icon' | 'image'>('icon');
  const [logoIcon, setLogoIcon] = useState<string>('ShieldCheck');
  const [logoUrl, setLogoUrl] = useState<string>('');

  // Admin Custom State
  const [adminNotice, setAdminNotice] = useState('scout drill on Saturday at 10:00 AM');
  const [newNotice, setNewNotice] = useState('');
  const [crewStatus, setCrewStatus] = useState<'active' | 'suspended'>('active');

  // Moderator State (Loaded dynamically from Firestore)
  const [modCodeInput, setModCodeInput] = useState('');
  
  const [internalIsModAuthed, setInternalIsModAuthed] = useState(false);
  const isModAuthed = externalIsModAuthed !== undefined ? externalIsModAuthed : internalIsModAuthed;
  const setIsModAuthed = externalSetIsModAuthed !== undefined ? externalSetIsModAuthed : setInternalIsModAuthed;

  const [internalCurrentModName, setInternalCurrentModName] = useState('Authorized Moderator');
  const currentModName = externalCurrentModName !== undefined ? externalCurrentModName : internalCurrentModName;
  const setCurrentModName = externalSetCurrentModName !== undefined ? externalSetCurrentModName : setInternalCurrentModName;

  const [modAuthError, setModAuthError] = useState('');

  // Real-time synchronization of brand config adjustments
  useEffect(() => {
    const unsubConfig = onSnapshot(doc(db, 'settings', 'global_config'), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        if (data.logoType) setLogoType(data.logoType);
        if (data.logoIcon) setLogoIcon(data.logoIcon);
        if (data.logoUrl !== undefined) setLogoUrl(data.logoUrl);
        if (data.adminNotice) setAdminNotice(data.adminNotice);
        if (data.crewStatus) setCrewStatus(data.crewStatus);
      }
    }, (error) => {
      console.warn("Global settings loading bypassed (unconfigured Firestore context):", error);
      handleFirestoreError(error, OperationType.GET, 'settings/global_config');
    });

    return () => {
      unsubConfig();
    };
  }, []);

  const handleSaveSettings = async (updates: any) => {
    if (!auth.currentUser) {
      console.log("Local-only settings change (unauthenticated context)");
      return;
    }
    try {
      await setDoc(doc(db, 'settings', 'global_config'), {
        logoType,
        logoIcon,
        logoUrl,
        adminNotice,
        crewStatus,
        ...updates
      }, { merge: true });
    } catch (err) {
      console.error("Error saving global credentials properties:", err);
      handleFirestoreError(err, OperationType.WRITE, 'settings/global_config');
    }
  };

  // Moderator Custom State
  const [donorVerifyStatus, setDonorVerifyStatus] = useState<any>({
    'Rahim': 'Verified',
    'Karim': 'Pending'
  });

  // Admin Authorization State
  const [adminCode, setAdminCode] = useState('');
  const [internalIsAdminAuthed, setInternalIsAdminAuthed] = useState(false);
  const isAdminAuthed = externalIsAdminAuthed !== undefined ? externalIsAdminAuthed : internalIsAdminAuthed;
  const setIsAdminAuthed = externalSetIsAdminAuthed !== undefined ? externalSetIsAdminAuthed : setInternalIsAdminAuthed;
  const [adminAuthError, setAdminAuthError] = useState('');

  useEffect(() => {
    return onAuthStateChanged(auth, (usr) => {
      setUser(usr);
    });
  }, []);

  const handleDropdownToggle = () => setDropdownOpen(prev => !prev);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
      setAuthSuccess('Signed in with Google Account!');
      setTimeout(() => setModalType(null), 1500);
    } catch (err: any) {
      setAuthError(err.message || 'Google Auth failed.');
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setDropdownOpen(false);
  };

  return (
    <>
      <header className="relative flex items-center justify-between p-3 border-b shadow-sm bg-white z-40">
        {/* Left: Logo + RPIRSG */}
        <div className="flex items-center gap-2">
          {logoType === 'image' && logoUrl ? (
            <div className="w-6 h-6 rounded overflow-hidden flex items-center justify-center bg-gray-50 border border-gray-150 flex-shrink-0">
              <img 
                src={logoUrl} 
                alt="Logo" 
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = 'https://img.icons8.com/color/48/scout-badge.png';
                }}
              />
            </div>
          ) : (
            <div className="w-6 h-6 bg-[#C1121F] rounded flex items-center justify-center text-white flex-shrink-0 animate-fade-in">
              {(() => {
                const SelectedIcon = ICON_MAP[logoIcon] || ShieldCheck;
                return <SelectedIcon className="w-3.5 h-3.5" />;
              })()}
            </div>
          )}
          <span className="font-bold text-xs text-[#C1121F] tracking-wide">RPIRSG</span>
        </div>

        {/* Right Area */}
        <div className="relative flex items-center gap-2">
          {user && (
            <span className="text-[9px] text-green-700 bg-green-50 px-2 py-0.5 rounded border border-green-200">
              Online
            </span>
          )}
          <button 
            onClick={handleDropdownToggle}
            className="p-1 px-2 rounded hover:bg-gray-100 transition-colors"
            aria-label="Menu"
          >
            <MoreVertical className="w-5 h-5 text-gray-600" />
          </button>

          {/* Elegant Dropdown Menu */}
          {dropdownOpen && (
            <div className="absolute right-0 top-8 w-44 bg-white border border-gray-100 shadow-xl rounded-lg py-1 z-50 text-[10px]">
              {user ? (
                <>
                  <div className="px-3 py-1.5 border-b border-gray-100 bg-gray-50">
                    <p className="text-gray-400 text-[8px] uppercase font-bold">Logged In</p>
                    <p className="text-gray-700 truncate font-semibold">{user.email}</p>
                  </div>
                  <button 
                    onClick={() => {
                        setDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 text-indigo-700 hover:bg-indigo-50 flex items-center gap-2 border-b border-gray-100 font-bold"
                  >
                    <User className="w-3.5 h-3.5 text-indigo-600" />
                    <span>My Dashboard & Profile</span>
                  </button>
                  <button 
                    onClick={handleLogout}
                    className="w-full text-left px-3 py-2 text-red-600 hover:bg-red-50 flex items-center gap-2 font-semibold"
                  >
                    <LogOut className="w-3.5 h-3.5 text-red-600" />
                    <span>Disconnect App</span>
                  </button>
                </>
              ) : (
                <div className="px-3 py-2 text-gray-500 text-center">
                  <p>Please go to the Profile tab to sign in.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Main Authentication & Action Modal Backdrop */}
      {modalType && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm border border-gray-100 overflow-hidden text-[11px] text-gray-700">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-3 bg-gray-50 border-b border-gray-100">
              <span className="font-bold flex items-center gap-1.5 uppercase text-gray-800 tracking-wider">
                {modalType === 'login' && 'User Access Gate'}
                {modalType === 'admin' && 'Enterprise Admin Console'}
                {modalType === 'moderator' && 'Security Moderator Board'}
              </span>
              <button 
                onClick={() => { setModalType(null); setAuthError(''); setAuthSuccess(''); }}
                className="p-1 rounded-full hover:bg-gray-200 transition-colors"
              >
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 space-y-3">
              {modalType === 'login' && (
                <div className="space-y-4">
                  <div className="bg-red-55/70 p-3 rounded-lg border border-red-100 text-center space-y-1">
                    <p className="font-extrabold text-[#C1121F] uppercase text-[9px] tracking-wider">
                      Security Protocol Standard
                    </p>
                    <p className="text-gray-700 text-[10px] leading-relaxed">
                      Approved Protocol of Rajshahi Polytechnic Institute Rover Scout Group sign in login only with google auth.
                    </p>
                  </div>

                  <div className="py-2 flex flex-col items-center justify-center space-y-3">
                    <div className="w-12 h-12 bg-[#FAF7F2] rounded-full border border-gray-150 flex items-center justify-center shadow-inner">
                      <User className="w-6 h-6 text-[#C1121F]" />
                    </div>
                    <div className="text-center">
                      <p className="font-bold text-gray-850 text-xs font-sans">Verify your profile status</p>
                      <p className="text-[9px] text-gray-500">Safe, secure verification using Google credentials</p>
                    </div>
                  </div>

                  {authError && <p className="text-red-650 font-bold text-[10px] text-center bg-red-50 p-2 rounded border border-red-150">{authError}</p>}
                  {authSuccess && <p className="text-green-700 font-bold text-[10px] text-center bg-green-50 p-2 rounded border border-green-150">{authSuccess}</p>}

                  <button 
                    type="button"
                    onClick={handleGoogleSignIn}
                    className="w-full bg-[#FAF7F2] hover:bg-gray-100 text-gray-800 p-2.5 rounded-lg font-bold flex items-center justify-center gap-2.5 border border-gray-305 shadow-sm transition-all text-[11px]"
                  >
                    <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="none">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
                    </svg>
                    <span>🚀 Sign-in with secure Google Accounts</span>
                  </button>

                  <p className="text-[8px] text-gray-400 text-center uppercase tracking-wider">
                    Authorized and encrypted platform entry
                  </p>
                </div>
              )}

              {modalType === 'admin' && (
                <div className="space-y-3 font-sans">
                  {!isAdminAuthed ? (
                    <form 
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (adminCode === '515357') {
                          setIsAdminAuthed(true);
                          setAdminAuthError('');
                          setModalType(null);
                        } else {
                          setAdminAuthError('Invalid Admin Access Code!');
                        }
                      }} 
                      className="space-y-3"
                    >
                      <div className="bg-red-50 p-2.5 rounded border border-red-100 text-center text-[#C1121F] font-bold text-[9px] uppercase tracking-wider">
                        Protected Admin Authorization Window
                      </div>
                      <div className="space-y-1">
                        <label className="font-bold text-gray-600 block">System Access Code</label>
                        <input 
                          type="password" 
                          required
                          placeholder="Enter Admin Code" 
                          value={adminCode}
                          onChange={(e) => setAdminCode(e.target.value)}
                          className="w-full p-2 border border-gray-200 bg-[#FAF7F2] focus:ring-1 focus:ring-[#C1121F] rounded text-[11px] text-center tracking-widest font-bold font-mono" 
                        />
                      </div>
                      {adminAuthError && (
                        <p className="text-red-600 font-bold text-[10px] text-center">{adminAuthError}</p>
                      )}
                      <button 
                        type="submit" 
                        className="w-full bg-[#C1121F] text-white p-2 rounded font-bold hover:bg-[#a00f19] transition-all uppercase tracking-wider text-[10px]"
                      >
                        Unlock Enterprise Admin
                      </button>
                    </form>
                  ) : (
                    <>
                      <div className="bg-emerald-50 border border-emerald-100 p-2.5 rounded-lg flex items-center justify-between">
                        <div>
                          <p className="font-bold text-emerald-800 flex items-center gap-1.5">
                            <CheckCircle className="w-3.5 h-3.5" /> Identity Verified
                          </p>
                          <p className="text-gray-600 text-[10px] mt-0.5 font-semibold">Role authorized: System Admin</p>
                        </div>
                        <button 
                          onClick={() => { setIsAdminAuthed(false); setAdminCode(''); }}
                          className="text-[9px] text-red-600 hover:underline border border-red-200 bg-white px-2 py-0.5 rounded"
                        >
                          Lock
                        </button>
                      </div>

                      {(!user || user.email !== 'info.rpirsg@gmail.com') && (
                        <div className="bg-amber-50 border border-amber-200 p-2 text-amber-800 rounded-lg space-y-1">
                          <p className="font-bold flex items-center gap-1 text-[10px]">
                            <Info className="w-3.5 h-3.5 text-amber-600" /> Database Write Security Notice
                          </p>
                          <p className="text-[9.5px] text-gray-750 leading-relaxed font-medium">
                            To persist settings in the Firestore DB, please <strong>Sign In with Google using info.rpirsg@gmail.com</strong> from the top menus. Unauthenticated edits will not be saved.
                          </p>
                        </div>
                      )}

                      {/* Control 1: Broadcast Notice */}
                      <div className="space-y-1.5 border-t pt-2 border-gray-100">
                        <label className="font-bold text-gray-800 flex items-center gap-1">
                          <Bell className="w-3 h-3 text-[#C1121F]" /> Active System Announcement:
                        </label>
                        <p className="bg-[#FAF7F2] p-2 rounded text-[10px] text-gray-600 italic border">
                          &ldquo;{adminNotice}&rdquo;
                        </p>
                        <div className="flex gap-1.5">
                          <input 
                            type="text" 
                            placeholder="Add alert message..." 
                            value={newNotice} 
                            onChange={(e) => setNewNotice(e.target.value)}
                            className="flex-1 p-1.5 border rounded text-[10px] bg-[#FAF7F2]" 
                          />
                          <button 
                            type="button"
                            onClick={() => {
                              if (newNotice.trim()) {
                                setAdminNotice(newNotice);
                                handleSaveSettings({ adminNotice: newNotice });
                                setNewNotice('');
                              }
                            }}
                            className="bg-[#C1121F] text-white px-3 py-1 rounded font-bold text-[9px] hover:bg-[#a5101b]"
                          >
                            Update
                          </button>
                        </div>
                      </div>

                      {/* Control 2: Custom Logo Branding */}
                      <div className="space-y-2 border-t pt-2 border-gray-100">
                        <label className="font-bold text-gray-800 flex items-center gap-1">
                          <Settings className="w-3 h-3 text-[#C1121F]" /> Logo & Branding System:
                        </label>
                        
                        {/* Logo Type Selector */}
                        <div className="flex gap-1.5 p-1 bg-gray-100 rounded-lg">
                          <button
                            type="button"
                            onClick={() => {
                              setLogoType('icon');
                              handleSaveSettings({ logoType: 'icon' });
                            }}
                            className={`flex-1 py-1 rounded font-bold text-[9px] uppercase transition-all ${logoType === 'icon' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                          >
                            ⭐ Icon Logo
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setLogoType('image');
                              handleSaveSettings({ logoType: 'image' });
                            }}
                            className={`flex-1 py-1 rounded font-bold text-[9px] uppercase transition-all ${logoType === 'image' ? 'bg-[#C1121F] text-white shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                          >
                            📷 Custom Link
                          </button>
                        </div>

                        {logoType === 'icon' ? (
                          <div className="space-y-1 bg-[#FAF7F2] p-2 rounded-lg border border-gray-150">
                            <p className="text-[9px] text-gray-500 font-bold mb-1">Select Rover Icon Symbol:</p>
                            <div className="grid grid-cols-4 gap-1">
                              {Object.keys(ICON_MAP).map((iconName) => {
                                const IconComp = ICON_MAP[iconName];
                                return (
                                  <button
                                    key={iconName}
                                    type="button"
                                    onClick={() => {
                                      setLogoIcon(iconName);
                                      handleSaveSettings({ logoIcon: iconName });
                                    }}
                                    className={`p-1 rounded border flex flex-col items-center justify-center transition-all ${logoIcon === iconName ? 'border-[#C1121F] bg-red-50 text-[#C1121F]' : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'}`}
                                  >
                                    <IconComp className="w-4 h-4" />
                                    <span className="text-[7.5px] mt-0.5 truncate max-w-full font-mono">{iconName}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1.5 bg-[#FAF7F2] p-2 rounded-lg border border-gray-150">
                            <label className="text-[9px] font-bold text-gray-600 block">Logo Image URL Link:</label>
                            <div className="flex gap-1">
                              <input 
                                type="text" 
                                placeholder="Paste Logo Image URL..." 
                                value={logoUrl} 
                                onChange={(e) => setLogoUrl(e.target.value)}
                                className="flex-1 p-1 px-1.5 border rounded text-[9.5px] bg-white text-gray-800" 
                              />
                              <button 
                                type="button"
                                onClick={() => {
                                  handleSaveSettings({ logoUrl: logoUrl });
                                }}
                                className="bg-[#C1121F] text-white px-2.5 py-1 rounded font-bold text-[9px] hover:bg-[#a5101b] shrink-0"
                              >
                                Save Logo
                              </button>
                            </div>
                            <p className="text-[7.5px] text-gray-400">Pasted links (PNG, JPG, SVG) will update universally and in real-time on all client views.</p>
                          </div>
                        )}
                      </div>

                      {/* Control 3: Scout Crew Command */}
                      <div className="space-y-1 border-t pt-2 border-gray-100 flex items-center justify-between">
                        <span className="font-bold text-gray-800 flex items-center gap-1">
                          <Users className="w-3 h-3 text-emerald-600" /> Scout Crew Command Code:
                        </span>
                        <button 
                          onClick={() => {
                            const nextStatus = crewStatus === 'active' ? 'suspended' : 'active';
                            setCrewStatus(nextStatus);
                            handleSaveSettings({ crewStatus: nextStatus });
                          }}
                          className={`p-1 px-2.5 rounded font-bold text-[9px] uppercase transition-colors ${crewStatus === 'active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-705'}`}
                        >
                          {crewStatus}
                        </button>
                      </div>

                      <div className="bg-[#FAF7F2] p-2 rounded border text-[9px] text-gray-500">
                        System Integrity: Secured under Firestore Rules blueprint 4.2.
                      </div>
                    </>
                  )}
                </div>
              )}

              {modalType === 'moderator' && (
                <div className="space-y-3">
                  {!isModAuthed ? (
                    <form 
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const pinInput = modCodeInput.trim();
                        try {
                          const q = query(collection(db, 'moderators'), where('code', '==', pinInput));
                          const snapshot = await getDocs(q);
                          if (!snapshot.empty) {
                            const matchedMod = snapshot.docs[0].data();
                            setIsModAuthed(true);
                            if (setCurrentModName) setCurrentModName(matchedMod.name);
                            setModAuthError('');
                            setModCodeInput('');
                            setModalType(null);
                          } else {
                            setModAuthError('Invalid Moderator Access Pin!');
                          }
                        } catch (err) {
                          console.error("Error authenticating moderator:", err);
                          setModAuthError('Auth failed. Please try again.');
                        }
                      }}
                      className="space-y-3"
                    >
                      <div className="bg-orange-50 p-2.5 rounded border border-orange-100 text-center text-orange-700 font-bold text-[9px] uppercase tracking-wider">
                        Protected Moderator Security Entrance
                      </div>
                      <div className="space-y-1">
                        <label className="font-bold text-gray-600 block">Moderator Access Code</label>
                        <input 
                          type="text" 
                          required
                          placeholder="Enter your Moderator Code (e.g. MOD-1234)" 
                          value={modCodeInput}
                          onChange={(e) => setModCodeInput(e.target.value)}
                          className="w-full p-2 border border-gray-250 bg-[#FAF7F2] focus:ring-1 focus:ring-orange-500 rounded text-[11px] text-center font-mono font-bold tracking-wider" 
                        />
                      </div>
                      {modAuthError && (
                        <p className="text-red-500 font-bold text-[10px] text-center">{modAuthError}</p>
                      )}
                      <button 
                        type="submit" 
                        className="w-full bg-[#C1121F] text-white p-2 rounded font-bold hover:bg-[#a00f19] transition-all uppercase tracking-wider text-[10px]"
                      >
                        Verify Credentials
                      </button>
                    </form>
                  ) : (
                    <>
                      <div className="bg-orange-50 border border-orange-100 p-2.5 rounded-lg flex items-center justify-between">
                        <div>
                          <p className="font-bold text-orange-850 flex items-center gap-1.5">
                            <HeartHandshake className="w-3.5 h-3.5 text-orange-600" /> Moderator Clearance
                          </p>
                          <p className="text-gray-600 text-[10px] mt-0.5 font-semibold">Auditing active moderator session</p>
                        </div>
                        <button 
                          onClick={() => { setIsModAuthed(false); setModCodeInput(''); }}
                          className="text-[9px] text-red-600 hover:underline border border-red-200 bg-white px-2 py-0.5 rounded"
                        >
                          Lock
                        </button>
                      </div>

                      {/* Moderator action 1: Verify donor */}
                      <div className="space-y-1 border-t pt-2 border-gray-100">
                        <p className="font-bold text-gray-800">Pending Blood Donor Approvals:</p>
                        <div className="space-y-1.5 mt-1">
                          <div className="flex items-center justify-between p-1.5 bg-[#FAF7F2] rounded border">
                            <span>Donor: Rahim (O+)</span>
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 border border-emerald-200">
                              {donorVerifyStatus['Rahim']}
                            </span>
                          </div>
                          <div className="flex items-center justify-between p-1.5 bg-[#FAF7F2] rounded border">
                            <span>Donor: Karim (O+ RMC)</span>
                            <button 
                              onClick={() => setDonorVerifyStatus((prev: any) => ({ ...prev, 'Karim': 'Verified' }))}
                              className={`text-[9px] font-bold px-1.5 py-0.5 rounded transition-colors border ${donorVerifyStatus['Karim'] === 'Verified' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'}`}
                            >
                              {donorVerifyStatus['Karim']}
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1 border-t pt-2 border-gray-100">
                        <p className="font-bold text-gray-800 flex items-center gap-1">
                          <Info className="w-3 h-3 text-blue-500" /> Operational Log
                        </p>
                        <p className="text-[9px] text-gray-500">
                          - Verified 1 new emergency blood request at RMC.<br />
                          - System heartbeat normal.
                        </p>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="bg-gray-50 p-2.5 border-t border-gray-100 text-center text-[9px] text-gray-400">
              Approved Protocol of Rajshahi Polytechnic Institute Rover Scout Group
            </div>
          </div>
        </div>
      )}
    </>
  );
}
