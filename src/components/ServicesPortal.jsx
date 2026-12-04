import React, { useState, useEffect, useMemo } from 'react';
import {
  Wrench,
  User,
  Lock,
  Phone,
  MapPin,
  Camera,
  CheckCircle2,
  AlertTriangle,
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
  LogOut,
  Power,
  Volume2,
  VolumeX,
  BellRing,
  Navigation,
  ExternalLink,
  ShieldCheck,
  Clock,
  Check,
  Briefcase,
} from 'lucide-react';
import { SERVICE_CATEGORIES, getTechnicianFallbackAvatar } from '../data/servicesData';
import { DataStore } from '../services/dataStore';
import { sound } from '../services/sound';
import { compressImageToDataUrl } from '../utils/imageCompress';

export default function ServicesPortal({
  currentTech,
  serviceBookings = [],
  initialMode = 'login',
  initialTradeId = 'electrician',
  onAuthSuccess,
  onLogout,
  onBackToStore,
}) {
  const [authMode, setAuthMode] = useState(initialMode === 'register' ? 'register' : 'login');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [loginData, setLoginData] = useState({ identifier: '', password: '' });

  const [regForm, setRegForm] = useState({
    serviceCategory: initialTradeId || 'electrician',
    fullName: '',
    username: '',
    password: '',
    phone: '',
    whatsappPhone: '',
    nicNumber: '',
    city: '',
    operatingArea: '',
    address: '',
    experienceYears: 2,
    visitCharge: 1000,
    specialties: [],
    toolsNote: '',
    bio: '',
    photo: '',
  });

  // Logged-in Dashboard state
  const [activeTab, setActiveTab] = useState('unlocked'); // 'unlocked' | 'pending' | 'completed' | 'profile'
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [ackedJobIds, setAckedJobIds] = useState([]);

  const selectedTradeObj =
    SERVICE_CATEGORIES.find((c) => c.id === regForm.serviceCategory) || SERVICE_CATEGORIES[0];

  // Bookings belonging to logged-in technician
  const myBookings = useMemo(() => {
    if (!currentTech) return [];
    return serviceBookings.filter(
      (b) =>
        b.technicianId === currentTech.id ||
        (currentTech.phone && b.technicianPhone === currentTech.phone)
    );
  }, [serviceBookings, currentTech]);

  const unlockedJobs = useMemo(
    () =>
      myBookings.filter(
        (b) => b.status === 'Approved & Sent to Technician' || b.status === 'In Progress'
      ),
    [myBookings]
  );
  const pendingApprovalJobs = useMemo(
    () => myBookings.filter((b) => b.status === 'Pending Admin Approval'),
    [myBookings]
  );
  const completedJobs = useMemo(
    () => myBookings.filter((b) => b.status === 'Completed'),
    [myBookings]
  );

  // Incoming notification ONLY for Admin-Approved jobs assigned to this technician
  const incomingApprovedJob = useMemo(() => {
    if (!currentTech) return null;
    return (
      myBookings.find(
        (b) =>
          b.status === 'Approved & Sent to Technician' && !ackedJobIds.includes(b.id)
      ) || null
    );
  }, [myBookings, currentTech, ackedJobIds]);

  const incomingJobId = incomingApprovedJob?.id || null;
  const currentTechId = currentTech?.id || null;

  useEffect(() => {
    if (currentTechId && incomingJobId && soundEnabled) {
      sound.startUberOrderRing(2600);
    } else {
      sound.stopUberOrderRing();
    }
    return () => {
      sound.stopUberOrderRing();
    };
  }, [currentTechId, incomingJobId, soundEnabled]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    sound.playClick();
    try {
      const tech = await DataStore.loginTechnician(loginData.identifier, loginData.password);
      sound.playSuccessChime();
      if (onAuthSuccess) onAuthSuccess(tech);
    } catch (err) {
      setErrorMsg(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!regForm.photo) {
      setErrorMsg('කරුණාකර ඔබේ පැහැදිලි ඡායාරූපයක් (Technician Photo) upload කරන්න — ගනුදෙනුකරුවන් ඡායාරූපය බලා සේවාව ලබාගනී.');
      return;
    }
    setLoading(true);
    sound.playClick();
    try {
      const created = await DataStore.saveOrRegisterTechnician(regForm, { createdByAdmin: false });
      sound.playSuccessChime();
      if (onAuthSuccess) onAuthSuccess(created);
    } catch (err) {
      setErrorMsg(err.message || 'Registration failed. Please check required fields.');
    } finally {
      setLoading(false);
    }
  };

  const toggleSpecialty = (sp) => {
    sound.playClick();
    setRegForm((prev) => {
      const exists = prev.specialties.includes(sp);
      return {
        ...prev,
        specialties: exists
          ? prev.specialties.filter((x) => x !== sp)
          : [...prev.specialties, sp],
      };
    });
  };

  // IF NOT LOGGED IN: SHOW SERVICES PANEL LOGIN & 10-TRADE REGISTRATION PORTAL
  if (!currentTech) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] pb-16">
        <div className="bg-gradient-to-r from-[#0F172A] via-[#075985] to-[#0284C7] text-white px-4 py-4 shadow-md">
          <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#F69B19] text-white flex items-center justify-center shadow-lg">
                <Wrench className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded-full">
                  Go Mart Services Panel
                </span>
                <h1 className="text-base sm:text-lg font-black tracking-tight mt-0.5">
                  Technician Login & Job Registration (කාර්මික පුවරුව)
                </h1>
              </div>
            </div>

            <button
              type="button"
              onClick={onBackToStore}
              className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs cursor-pointer"
            >
              Back to Store
            </button>
          </div>
        </div>

        <div className="max-w-3xl mx-auto px-4 py-6">
          <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
            {/* Switch Tabs */}
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setErrorMsg('');
                  sound.playClick();
                }}
                className={`flex-1 py-2.5 px-3 rounded-2xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition cursor-pointer ${
                  authMode === 'login'
                    ? 'bg-[#0284C7] text-white shadow-md'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <LogIn className="w-4 h-4" />
                <span>Technician Login (ලොගින්)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setErrorMsg('');
                  sound.playClick();
                }}
                className={`flex-1 py-2.5 px-3 rounded-2xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition cursor-pointer ${
                  authMode === 'register'
                    ? 'bg-[#36A84C] text-white shadow-md'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <UserPlus className="w-4 h-4" />
                <span>Register for a Job (ලියාපදිංචි වන්න)</span>
              </button>
            </div>

            <div className="p-5 sm:p-7 space-y-5">
              {errorMsg && (
                <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {authMode === 'login' ? (
                <form onSubmit={handleLoginSubmit} className="space-y-4 max-w-md mx-auto py-2">
                  <div className="text-center space-y-1 pb-2">
                    <div className="w-14 h-14 rounded-2xl bg-sky-50 text-[#0284C7] flex items-center justify-center mx-auto border border-sky-200">
                      <Wrench className="w-7 h-7" />
                    </div>
                    <h2 className="text-lg font-black text-slate-900">Technician Sign In</h2>
                    <p className="text-xs text-slate-500">
                      Admin විසින් අනුමත කර එවන සේවා ඇණවුම් ලබාගැනීමට ඔබේ Username හෝ Phone අංකය සමඟ Password ඇතුළත් කරන්න.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Username / Phone / NIC *
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        required
                        placeholder="e.g. plumber_nimal or 0771234567"
                        value={loginData.identifier}
                        onChange={(e) => setLoginData({ ...loginData, identifier: e.target.value })}
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-[#0284C7]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Password *
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        placeholder="Enter password (default if added by admin: 1234)"
                        value={loginData.password}
                        onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-[#0284C7]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 rounded-2xl bg-[#0284C7] hover:bg-[#0369a1] text-white font-black text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{loading ? 'Signing In...' : 'Open Services Panel'}</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="space-y-5 text-xs">
                  {/* STEP A: SELECT ONE OF THE 10 SERVICE JOBS */}
                  <div>
                    <label className="block font-black text-slate-900 text-sm mb-2">
                      1. ඔබ සේවය ලබාදෙන රැකියා ක්ෂේත්‍රය තෝරන්න (Select Job Trade) *
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {SERVICE_CATEGORIES.map((cat) => {
                        const selected = regForm.serviceCategory === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              setRegForm((prev) => ({
                                ...prev,
                                serviceCategory: cat.id,
                                specialties: [],
                              }));
                            }}
                            className={`p-2.5 rounded-2xl border text-center transition cursor-pointer ${
                              selected
                                ? 'bg-[#0284C7] border-[#0284C7] text-white shadow-md'
                                : 'bg-slate-50 border-slate-200 hover:bg-sky-50 text-slate-700'
                            }`}
                          >
                            <div className="text-xl mb-1">{cat.emoji}</div>
                            <div className="font-black text-[11px] leading-tight">{cat.sinhalaName}</div>
                            <div className={`text-[9px] mt-0.5 ${selected ? 'text-sky-100' : 'text-slate-400'}`}>
                              {cat.name}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* STEP B: TECHNICIAN PHOTO UPLOAD (REQUIRED) */}
                  <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200 flex flex-col sm:flex-row sm:items-center gap-4">
                    <label className="relative w-24 h-24 rounded-2xl bg-white border-2 border-dashed border-[#0284C7] flex items-center justify-center overflow-hidden cursor-pointer shrink-0 group">
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await compressImageToDataUrl(f, 520, 0.7);
                          setRegForm((prev) => ({ ...prev, photo: url }));
                        }}
                      />
                      {regForm.photo ? (
                        <img src={regForm.photo} alt="Technician" className="w-full h-full object-cover" />
                      ) : (
                        <div className="text-center p-2">
                          <Camera className="w-6 h-6 text-[#0284C7] mx-auto" />
                          <span className="text-[9px] font-bold text-[#0284C7] block mt-1">Upload Photo</span>
                        </div>
                      )}
                    </label>
                    <div className="space-y-1">
                      <div className="font-black text-slate-900 text-sm">
                        2. ඔබේ ඡායාරූපය ඇතුළත් කරන්න (Technician Photo) *
                      </div>
                      <p className="text-slate-600">
                        ගනුදෙනුකරුවන් ඔබගේ ඡායාරූපය, නම සහ දුරකථන අංකය බලා ඔබව තෝරාගන්නා බැවින් පැහැදිලි මුහුණේ ඡායාරූපයක් upload කරන්න.
                      </p>
                    </div>
                  </div>

                  {/* STEP C: JOB-SPECIFIC SPECIALTIES & TOOLS */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="font-black text-slate-900 text-sm">
                      3. {selectedTradeObj.fullTitle} — ඔබට කළ හැකි විශේෂ වැඩ තෝරන්න
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedTradeObj.specialties.map((sp) => {
                        const checked = regForm.specialties.includes(sp);
                        return (
                          <button
                            key={sp}
                            type="button"
                            onClick={() => toggleSpecialty(sp)}
                            className={`px-3 py-1.5 rounded-xl font-bold text-[11px] border transition cursor-pointer flex items-center gap-1 ${
                              checked
                                ? 'bg-[#36A84C] text-white border-[#36A84C]'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                            }`}
                          >
                            {checked && <Check className="w-3 h-3" />}
                            <span>{sp}</span>
                          </button>
                        );
                      })}
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Tools & Equipment Available (ඔබ සතු උපකරණ)
                      </label>
                      <input
                        type="text"
                        placeholder={selectedTradeObj.toolsHint}
                        value={regForm.toolsNote}
                        onChange={(e) => setRegForm({ ...regForm, toolsNote: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white outline-none focus:ring-2 focus:ring-[#0284C7]"
                      />
                    </div>
                  </div>

                  {/* STEP D: PERSONAL, CONTACT & ACCOUNT DETAILS */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Full Name (සම්පූර්ණ නම) *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Nimal Kumara"
                        value={regForm.fullName}
                        onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#0284C7]"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Phone / WhatsApp Number *</label>
                      <input
                        type="tel"
                        required
                        placeholder="e.g. 077 123 4567"
                        value={regForm.phone}
                        onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#0284C7]"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Login Username *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. plumber_nimal"
                        value={regForm.username}
                        onChange={(e) => setRegForm({ ...regForm, username: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#0284C7]"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Login Password *</label>
                      <input
                        type="password"
                        required
                        placeholder="Min 4 characters"
                        value={regForm.password}
                        onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#0284C7]"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Operating City / Areas *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Maharagama, Nugegoda, Colombo"
                        value={regForm.operatingArea}
                        onChange={(e) => setRegForm({ ...regForm, operatingArea: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#0284C7]"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">NIC Number</label>
                      <input
                        type="text"
                        placeholder="e.g. 199512345678 / 951234567V"
                        value={regForm.nicNumber}
                        onChange={(e) => setRegForm({ ...regForm, nicNumber: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#0284C7] uppercase font-mono"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Experience (Years)</label>
                      <input
                        type="number"
                        min="0"
                        max="50"
                        value={regForm.experienceYears}
                        onChange={(e) => setRegForm({ ...regForm, experienceYears: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#0284C7]"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Visit / Inspection Fee (Rs.)</label>
                      <input
                        type="number"
                        min="0"
                        step="100"
                        value={regForm.visitCharge}
                        onChange={(e) => setRegForm({ ...regForm, visitCharge: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#0284C7]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      About Your Work / Bio (කෙටි විස්තරයක්)
                    </label>
                    <textarea
                      rows={2}
                      placeholder="වසර 8ක පළපුරුද්ද ඇති අතර නිවසේ ඕනෑම වැඩක් ඉක්මනින් හා පිරිසිදුව සිදුකර දෙමි..."
                      value={regForm.bio}
                      onChange={(e) => setRegForm({ ...regForm, bio: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#0284C7]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 rounded-2xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white font-black text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{loading ? 'Registering Technician...' : 'Complete Registration & Open Services Panel'}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // LOGGED-IN TECHNICIAN SERVICES PANEL
  const tradeInfo =
    SERVICE_CATEGORIES.find((c) => c.id === currentTech.serviceCategory) || SERVICE_CATEGORIES[0];
  const avatarUrl =
    currentTech.photo || getTechnicianFallbackAvatar(currentTech.fullName, tradeInfo.color);
  const isAvailable = currentTech.isAvailable !== false;

  const displayedJobs =
    activeTab === 'unlocked'
      ? unlockedJobs
      : activeTab === 'pending'
      ? pendingApprovalJobs
      : completedJobs;

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16">
      {/* Top Services Panel Bar */}
      <div className="bg-gradient-to-r from-[#0F172A] via-[#075985] to-[#0284C7] text-white px-4 py-4 sticky top-14 z-30 shadow-md">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={avatarUrl}
              alt={currentTech.fullName}
              className="w-12 h-12 rounded-2xl object-cover border-2 border-white/40 shrink-0"
            />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-sm sm:text-base font-black">{currentTech.fullName}</h1>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-white/20">
                  {tradeInfo.emoji} {tradeInfo.sinhalaName}
                </span>
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                    isAvailable ? 'bg-[#36A84C] text-white' : 'bg-slate-600 text-slate-200'
                  }`}
                >
                  {isAvailable ? '● Available' : '○ Busy'}
                </span>
              </div>
              <p className="text-[11px] text-sky-100">
                {currentTech.techCode} • {currentTech.phone} • {currentTech.operatingArea || currentTech.city}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap self-end sm:self-center">
            <button
              type="button"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) sound.playUberDriverPing();
                else sound.stopUberOrderRing();
              }}
              className="px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={async () => {
                sound.playClick();
                await DataStore.updateTechnicianFields(currentTech.id, { isAvailable: !isAvailable });
              }}
              className={`px-3 py-1.5 rounded-xl font-black text-xs flex items-center gap-1.5 cursor-pointer ${
                isAvailable ? 'bg-[#F69B19] text-white' : 'bg-white text-slate-800'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>{isAvailable ? 'Set Busy' : 'Go Available'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.stopUberOrderRing();
                if (onLogout) onLogout();
              }}
              className="px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-red-500/80 text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>

            <button
              type="button"
              onClick={onBackToStore}
              className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white font-bold text-xs cursor-pointer"
            >
              Storefront
            </button>
          </div>
        </div>
      </div>

      {/* ADMIN-APPROVED JOB NOTIFICATION POPUP (FIRES ON TECHNICIAN PHONE IN SERVICES PANEL) */}
      {incomingApprovedJob && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-slate-900 text-white rounded-3xl shadow-2xl border-2 border-[#0284C7] overflow-hidden">
            <div className="bg-gradient-to-r from-[#0284C7] to-[#36A84C] px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center animate-bounce">
                  <BellRing className="w-5 h-5 text-white" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-sky-100">
                    Admin Approved Job Dispatch!
                  </span>
                  <h2 className="text-base font-black leading-tight">
                    New Job • {incomingApprovedJob.id}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.stopUberOrderRing();
                  setSoundEnabled(false);
                }}
                className="p-1.5 rounded-full bg-white/15 text-white cursor-pointer"
              >
                <VolumeX className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3.5 rounded-2xl bg-slate-800 border border-slate-700 space-y-1.5">
                <div className="text-[10px] font-bold text-sky-300 uppercase">Customer & Work Details</div>
                <div className="text-sm font-black text-white">
                  {incomingApprovedJob.customer?.name} ({incomingApprovedJob.locationType})
                </div>
                <div className="text-slate-300">{incomingApprovedJob.customer?.address}</div>
                <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-200 font-semibold mt-1">
                  "{incomingApprovedJob.issueDescription}"
                </div>
                <div className="text-emerald-300 font-bold pt-1">
                  Urgency: {incomingApprovedJob.urgency} • Visit Fee: Rs. {Number(incomingApprovedJob.visitCharge || 1000).toLocaleString()}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    sound.stopUberOrderRing();
                    setAckedJobIds((prev) => [...prev, incomingApprovedJob.id]);
                  }}
                  className="py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold cursor-pointer"
                >
                  View in List
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    sound.stopUberOrderRing();
                    sound.playSuccessChime();
                    setAckedJobIds((prev) => [...prev, incomingApprovedJob.id]);
                    await DataStore.updateServiceBooking(incomingApprovedJob.id, {
                      status: 'In Progress',
                    });
                    setActiveTab('unlocked');
                  }}
                  className="py-3 rounded-2xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white font-black shadow-lg cursor-pointer"
                >
                  Accept & Start Work →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-4xl mx-auto px-4 py-5 space-y-5">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Admin Approved Jobs</span>
            <div className="text-xl font-black text-[#0284C7] mt-0.5">{unlockedJobs.length}</div>
            <span className="text-[10px] text-slate-500">Ready to visit site</span>
          </div>
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Waiting Admin Access</span>
            <div className="text-xl font-black text-[#F69B19] mt-0.5">{pendingApprovalJobs.length}</div>
            <span className="text-[10px] text-slate-500">Pending admin review</span>
          </div>
          <div className="bg-emerald-50/70 p-3.5 rounded-2xl border border-emerald-200 shadow-2xs">
            <span className="text-[10px] font-bold text-emerald-800 uppercase">Completed Work</span>
            <div className="text-xl font-black text-[#15803D] mt-0.5">{completedJobs.length}</div>
            <span className="text-[10px] text-emerald-700">Jobs finished</span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-200 pb-2">
          <button
            onClick={() => setActiveTab('unlocked')}
            className={`px-3.5 py-2 rounded-2xl text-xs font-bold whitespace-nowrap cursor-pointer ${
              activeTab === 'unlocked'
                ? 'bg-[#0284C7] text-white shadow-md'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            Admin Approved Jobs ({unlockedJobs.length})
          </button>
          <button
            onClick={() => setActiveTab('pending')}
            className={`px-3.5 py-2 rounded-2xl text-xs font-bold whitespace-nowrap cursor-pointer ${
              activeTab === 'pending'
                ? 'bg-[#F69B19] text-white shadow-md'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            Waiting Admin Access ({pendingApprovalJobs.length})
          </button>
          <button
            onClick={() => setActiveTab('completed')}
            className={`px-3.5 py-2 rounded-2xl text-xs font-bold whitespace-nowrap cursor-pointer ${
              activeTab === 'completed'
                ? 'bg-[#36A84C] text-white shadow-md'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            Completed ({completedJobs.length})
          </button>
          <button
            onClick={() => setActiveTab('profile')}
            className={`px-3.5 py-2 rounded-2xl text-xs font-bold whitespace-nowrap cursor-pointer ${
              activeTab === 'profile'
                ? 'bg-slate-900 text-white shadow-md'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            My Profile & Skills
          </button>
        </div>

        {activeTab === 'profile' ? (
          <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-4 text-xs">
            <div className="flex items-center gap-4 border-b border-slate-100 pb-4">
              <img
                src={avatarUrl}
                alt={currentTech.fullName}
                className="w-20 h-20 rounded-2xl object-cover border border-slate-200"
              />
              <div>
                <h2 className="text-lg font-black text-slate-900">{currentTech.fullName}</h2>
                <p className="font-bold text-[#0284C7]">{tradeInfo.fullTitle}</p>
                <p className="text-slate-600 mt-0.5">
                  Phone: <strong>{currentTech.phone}</strong> • Area: {currentTech.operatingArea} • Visit Fee: Rs. {currentTech.visitCharge}
                </p>
              </div>
            </div>
            {Array.isArray(currentTech.specialties) && currentTech.specialties.length > 0 && (
              <div>
                <div className="font-black text-slate-900 mb-1.5">Registered Skills:</div>
                <div className="flex flex-wrap gap-1.5">
                  {currentTech.specialties.map((s) => (
                    <span key={s} className="px-2.5 py-1 rounded-full bg-sky-50 text-sky-900 font-bold border border-sky-200">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {currentTech.bio && (
              <p className="text-slate-600 bg-slate-50 p-3 rounded-2xl border border-slate-200">
                {currentTech.bio}
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {displayedJobs.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 text-slate-400">
                <Briefcase className="w-11 h-11 mx-auto mb-2 opacity-40 text-[#0284C7]" />
                <p className="font-bold text-sm text-slate-700">No service jobs in this tab right now</p>
                <p className="text-xs text-slate-400 mt-1">
                  Admin පුවරුවෙන් ඔබට සේවා ඇණවුමක් අනුමත කළ සැණින් මෙහි පෙනෙනු ඇත.
                </p>
              </div>
            ) : (
              displayedJobs.map((job) => {
                const isLocked = job.status === 'Pending Admin Approval';
                const mapQuery =
                  job.customer?.lat && job.customer?.lng
                    ? `https://www.google.com/maps/dir/?api=1&destination=${job.customer.lat},${job.customer.lng}`
                    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(job.customer?.address || 'Colombo')}`;

                return (
                  <div
                    key={job.id}
                    className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-3.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-black text-base text-slate-900">{job.id}</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-900 font-bold">
                          {job.locationType} • {job.urgency}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-black ${
                            job.status === 'Completed'
                              ? 'bg-emerald-100 text-[#15803D]'
                              : job.status === 'In Progress'
                              ? 'bg-purple-100 text-purple-800'
                              : job.status === 'Approved & Sent to Technician'
                              ? 'bg-sky-600 text-white'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {job.status}
                        </span>
                      </div>
                      <span className="font-black text-[#36A84C]">
                        Visit Fee: Rs. {Number(job.visitCharge || 1000).toLocaleString()}
                      </span>
                    </div>

                    {isLocked ? (
                      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 space-y-1">
                        <div className="font-black flex items-center gap-1.5">
                          <Clock className="w-4 h-4 text-[#F69B19]" />
                          <span>Waiting for Admin Access (Admin අනුමැතිය බලාපොරොත්තුවෙන්)</span>
                        </div>
                        <p>
                          ගැටලුව: <strong>"{job.issueDescription}"</strong> ({job.locationType}).
                          Go Mart Admin පුවරුවෙන් Access ලබාදුන් පසු පාරිභෝගිකයාගේ සම්පූර්ණ ලිපිනය හා යාමට අවසරය ලැබේ.
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                          <div className="space-y-1">
                            <span className="text-[10px] font-bold text-slate-400 uppercase">Customer Details</span>
                            <div className="font-black text-sm text-slate-900">{job.customer?.name}</div>
                            <a
                              href={`tel:${job.customer?.phone}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#36A84C] text-white font-black"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              <span>Call: {job.customer?.phone}</span>
                            </a>
                          </div>

                          <div className="space-y-1">
                            <span className="text-[10px] font-bold text-slate-400 uppercase">Site Address & Issue</span>
                            <div className="font-bold text-slate-800 flex items-start gap-1">
                              <MapPin className="w-3.5 h-3.5 text-[#0284C7] shrink-0 mt-0.5" />
                              <span>{job.customer?.address}</span>
                            </div>
                            <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-semibold">
                              Issue: "{job.issueDescription}"
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <a
                            href={mapQuery}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3.5 py-2 rounded-xl bg-[#F69B19] hover:bg-[#e0890f] text-white font-black flex items-center gap-1.5"
                          >
                            <Navigation className="w-3.5 h-3.5" />
                            <span>Navigate to Site (Google Maps)</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>

                          <div className="flex items-center gap-2">
                            {job.status === 'Approved & Sent to Technician' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  sound.playSuccessChime();
                                  await DataStore.updateServiceBooking(job.id, { status: 'In Progress' });
                                }}
                                className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369a1] text-white font-black cursor-pointer"
                              >
                                Heading to Site / Start Work
                              </button>
                            )}
                            {job.status === 'In Progress' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  sound.playSuccessChime();
                                  await DataStore.updateServiceBooking(job.id, { status: 'Completed' });
                                  await DataStore.updateTechnicianFields(currentTech.id, {
                                    completedJobs: (Number(currentTech.completedJobs) || 0) + 1,
                                  });
                                }}
                                className="px-4 py-2 rounded-xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white font-black flex items-center gap-1.5 cursor-pointer"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                                <span>Mark Job Completed ✓</span>
                              </button>
                            )}
                            {job.status === 'Completed' && (
                              <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[#15803D] font-black flex items-center gap-1">
                                <ShieldCheck className="w-3.5 h-3.5" /> Completed ✓
                              </span>
                            )}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
