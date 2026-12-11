import React, { useState, useRef, useEffect } from 'react';
import {
  Bike,
  User,
  Lock,
  ShieldCheck,
  Camera,
  CheckCircle2,
  AlertTriangle,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  LogIn,
  UserPlus,
  Landmark,
  FileCheck,
  Search,
  ChevronDown,
  MapPin,
  X,
} from 'lucide-react';
import { DataStore } from '../services/dataStore';
import { sound } from '../services/sound';

const SRI_LANKA_DISTRICTS = [
  { name: 'Ampara', sinhala: 'අම්පාර' },
  { name: 'Anuradhapura', sinhala: 'අනුරාධපුර' },
  { name: 'Badulla', sinhala: 'බදුල්ල' },
  { name: 'Batticaloa', sinhala: 'මඩකලපුව' },
  { name: 'Colombo', sinhala: 'කොළඹ' },
  { name: 'Galle', sinhala: 'ගාල්ල' },
  { name: 'Gampaha', sinhala: 'ගම්පහ' },
  { name: 'Hambantota', sinhala: 'හම්බන්තොට' },
  { name: 'Jaffna', sinhala: 'යාපනය' },
  { name: 'Kalutara', sinhala: 'කළුතර' },
  { name: 'Kandy', sinhala: 'මහනුවර' },
  { name: 'Kegalle', sinhala: 'කෑගල්ල' },
  { name: 'Kilinochchi', sinhala: 'කිලිනොච්චිය' },
  { name: 'Kurunegala', sinhala: 'කුරුණෑගල' },
  { name: 'Mannar', sinhala: 'මන්නාරම' },
  { name: 'Matale', sinhala: 'මාතලේ' },
  { name: 'Matara', sinhala: 'මාතර' },
  { name: 'Monaragala', sinhala: 'මොණරාගල' },
  { name: 'Mullaitivu', sinhala: 'මුලතිව්' },
  { name: 'Nuwara Eliya', sinhala: 'නුවරඑළිය' },
  { name: 'Polonnaruwa', sinhala: 'පොළොන්නරුව' },
  { name: 'Puttalam', sinhala: 'පුත්තලම' },
  { name: 'Ratnapura', sinhala: 'රත්නපුර' },
  { name: 'Trincomalee', sinhala: 'ත්‍රිකුණාමලය' },
  { name: 'Vavuniya', sinhala: 'වවුනියාව' },
];

const SRI_LANKA_BANKS = [
  'Bank of Ceylon (BOC)',
  "People's Bank",
  'Commercial Bank',
  'Sampath Bank',
  'Hatton National Bank (HNB)',
  'Seylan Bank',
  'National Savings Bank (NSB)',
  'NDB Bank',
  'DFCC Bank',
  'Nations Trust Bank (NTB)',
  'FriMi / eZ Cash Mobile Wallet',
];

const VEHICLE_OPTIONS = [
  { id: 'Motorbike', label: 'Motorbike', sinhala: 'මෝටර් බයිසිකලය', emoji: '🏍️' },
  { id: 'Three-Wheeler (Tuk)', label: 'Three-Wheeler', sinhala: 'ත්‍රීවීලර් රථය', emoji: '🛺' },
  { id: 'Car / Van', label: 'Car / Van', sinhala: 'කාර් / වෑන්', emoji: '🚗' },
  { id: 'Bicycle / E-Bike', label: 'Bicycle / E-Bike', sinhala: 'බයිසිකලය', emoji: '🚲' },
];

// Compress uploaded rider verification photos cleanly so Firestore docs stay well under 1MB
async function compressImageToDataUrl(file, maxWidth = 640, quality = 0.65) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function DocumentUploadBox({ label, sinhala, value, onChange, required = false }) {
  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      sound.playClick();
      const compressed = await compressImageToDataUrl(file, 640, 0.62);
      onChange(compressed);
    } catch {
      // ignore invalid file
    }
  };

  return (
    <label className="relative block rounded-2xl border-2 border-dashed border-slate-200 hover:border-[#36A84C] bg-slate-50/70 hover:bg-emerald-50/30 p-3 text-center cursor-pointer transition group overflow-hidden">
      <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
      {value ? (
        <div className="space-y-1.5">
          <div className="relative h-24 rounded-xl overflow-hidden border border-emerald-200 bg-white">
            <img src={value} alt={label} className="w-full h-full object-cover" />
            <span className="absolute top-1.5 right-1.5 bg-[#36A84C] text-white text-[9px] font-black px-1.5 py-0.5 rounded-full flex items-center gap-0.5 shadow-sm">
              <CheckCircle2 className="w-2.5 h-2.5" /> Uploaded
            </span>
          </div>
          <p className="text-[11px] font-bold text-slate-700 truncate">{label}</p>
          <p className="text-[10px] text-[#36A84C] font-semibold">Tap to change photo</p>
        </div>
      ) : (
        <div className="py-3 flex flex-col items-center justify-center gap-1.5">
          <div className="w-10 h-10 rounded-full bg-white border border-slate-200 group-hover:border-[#36A84C] flex items-center justify-center text-slate-400 group-hover:text-[#36A84C] shadow-2xs transition">
            <Camera className="w-5 h-5" />
          </div>
          <p className="text-xs font-bold text-slate-800">
            {label} {required && <span className="text-red-500">*</span>}
          </p>
          <p className="text-[10px] text-slate-400">{sinhala} • Tap to upload</p>
        </div>
      )}
    </label>
  );
}

export default function RiderAuthPortal({ onAuthSuccess, onBackToStore }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [step, setStep] = useState(1); // 1..4
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [districtDropdownOpen, setDistrictDropdownOpen] = useState(false);
  const [districtSearch, setDistrictSearch] = useState('');
  const districtDropdownRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (districtDropdownRef.current && !districtDropdownRef.current.contains(event.target)) {
        setDistrictDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const filteredDistricts = SRI_LANKA_DISTRICTS.filter((d) => {
    const q = districtSearch.trim().toLowerCase();
    if (!q) return true;
    return d.name.toLowerCase().includes(q) || d.sinhala.includes(q);
  });

  const selectedDistrictObj =
    SRI_LANKA_DISTRICTS.find((d) => d.name === formData.operatingZone) || {
      name: formData.operatingZone || 'Colombo',
      sinhala: '',
    };

  const [loginData, setLoginData] = useState({
    identifier: '',
    password: '',
  });

  const [formData, setFormData] = useState({
    fullName: '',
    username: '',
    password: '',
    phone: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    email: '',
    address: '',
    city: '',
    operatingZone: 'Colombo',
    profilePhoto: '',
    nicNumber: '',
    licenseNumber: '',
    licenseExpiry: '',
    nicFrontPhoto: '',
    nicBackPhoto: '',
    licensePhoto: '',
    vehicleType: 'Motorbike',
    vehicleBrandModel: '',
    vehiclePlateNumber: '',
    vehicleColor: '',
    vehiclePhoto: '',
    revenueLicensePhoto: '',
    bankName: 'Commercial Bank',
    bankBranch: '',
    accountHolderName: '',
    accountNumber: '',
    agreedTerms: false,
  });

  const updateField = (key, val) => {
    setFormData((prev) => ({ ...prev, [key]: val }));
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    sound.playClick();
    try {
      const rider = await DataStore.loginRider(loginData.identifier, loginData.password);
      sound.playSuccessChime();
      onAuthSuccess(rider);
    } catch (err) {
      setErrorMsg(err.message || 'Login failed. Check your Rider ID and password.');
    } finally {
      setLoading(false);
    }
  };

  const validateStep = (targetStep) => {
    setErrorMsg('');
    if (targetStep === 1) {
      if (!formData.fullName.trim()) return 'කරුණාකර ඔබේ සම්පූර්ණ නම (Full Name) ඇතුළත් කරන්න.';
      if (!formData.username.trim() || formData.username.trim().length < 3) {
        return 'Username එක අකුරු 3ට වඩා දිග විය යුතුය (හිස්තැන් නැතිව).';
      }
      if (!formData.password || formData.password.length < 4) {
        return 'Password එක අකුරු/ඉලක්කම් 4ට වඩා වැඩි විය යුතුය.';
      }
      if (!formData.phone.trim()) return 'කරුණාකර Mobile / WhatsApp අංකය ඇතුළත් කරන්න.';
      if (!formData.emergencyContactPhone.trim()) {
        return 'කරුණාකර හදිසි ඇමතුම් අංකය (Emergency Phone) ඇතුළත් කරන්න.';
      }
      if (!formData.address.trim() || !formData.city.trim()) {
        return 'කරුණාකර ඔබේ ලිපිනය සහ නගරය (Address & City) ඇතුළත් කරන්න.';
      }
    } else if (targetStep === 2) {
      if (!formData.nicNumber.trim()) return 'කරුණාකර ජාතික හැඳුනුම්පත් අංකය (NIC) ඇතුළත් කරන්න.';
      if (formData.vehicleType !== 'Bicycle / E-Bike' && !formData.licenseNumber.trim()) {
        return 'කරුණාකර රියදුරු බලපත්‍ර අංකය (Driving License No) ඇතුළත් කරන්න.';
      }
    } else if (targetStep === 3) {
      if (!formData.vehicleBrandModel.trim()) {
        return 'කරුණාකර ඔබේ වාහනයේ වර්ගය / මාදිලිය (උදා: Honda Dio / Bajaj RE) සඳහන් කරන්න.';
      }
      if (formData.vehicleType !== 'Bicycle / E-Bike' && !formData.vehiclePlateNumber.trim()) {
        return 'කරුණාකර වාහන අංක තහඩුව (Plate No - උදා: WP BCB-4582) ඇතුළත් කරන්න.';
      }
    } else if (targetStep === 4) {
      if (!formData.bankName.trim() || !formData.accountNumber.trim()) {
        return 'කරුණාකර මුදල් ලබාගැනීමට බැංකු ගිණුම් අංකය ඇතුළත් කරන්න.';
      }
      if (!formData.agreedTerms) {
        return 'ලියාපදිංචිය සම්පූර්ණ කිරීමට කොන්දේසි (Terms & Conditions) වලට එකඟ වන්න.';
      }
    }
    return '';
  };

  const handleNextStep = () => {
    const err = validateStep(step);
    if (err) {
      setErrorMsg(err);
      return;
    }
    sound.playClick();
    if (step === 1 && !formData.accountHolderName) {
      updateField('accountHolderName', formData.fullName.trim());
    }
    setStep((s) => Math.min(4, s + 1));
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    const err = validateStep(4);
    if (err) {
      setErrorMsg(err);
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      const rider = await DataStore.registerRider(formData);
      sound.playSuccessChime();
      onAuthSuccess(rider);
    } catch (err2) {
      setErrorMsg(err2.message || 'Registration failed. Please review your details.');
    } finally {
      setLoading(false);
    }
  };

  const stepLabels = [
    { num: 1, title: 'Personal', sub: 'පුද්ගලික' },
    { num: 2, title: 'NIC & License', sub: 'ලියකියවිලි' },
    { num: 3, title: 'Vehicle', sub: 'වාහනය' },
    { num: 4, title: 'Bank & Finish', sub: 'බැංකු' },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16">
      {/* Top Bar */}
      <div className="bg-gradient-to-r from-[#1E293B] via-[#1f3b2c] to-[#36A84C] text-white px-4 py-4 shadow-md">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#F69B19] text-white flex items-center justify-center shadow-lg">
              <Bike className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded-full">
                Go Mart Partner Driver App
              </span>
              <h1 className="text-base sm:text-lg font-black tracking-tight mt-0.5">
                Rider Partner Login & Onboarding
              </h1>
            </div>
          </div>

          <button
            onClick={onBackToStore}
            className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs transition cursor-pointer"
          >
            Back to Store
          </button>
        </div>
      </div>

      {/* Main Card */}
      <div className="max-w-2xl mx-auto px-4 py-6">
        <div className="bg-white rounded-3xl shadow-xl border border-slate-200/80 overflow-hidden">
          {/* Login / Register Mode Switcher */}
          <div className="p-4 sm:p-5 bg-slate-50 border-b border-slate-200 flex gap-2">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg('');
                sound.playClick();
              }}
              className={`flex-1 py-2.5 px-3 rounded-2xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#36A84C] text-white shadow-md shadow-[#36A84C]/25'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <LogIn className="w-4 h-4" />
              <span>Rider Sign In (ලොගින්)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg('');
                sound.playClick();
              }}
              className={`flex-1 py-2.5 px-3 rounded-2xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#F69B19] text-white shadow-md shadow-[#F69B19]/25'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              <span>Register as Rider (ලියාපදිංචිය)</span>
            </button>
          </div>

          <div className="p-5 sm:p-7 space-y-5">
            {errorMsg && (
              <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* MODE 1: RIDER LOGIN */}
            {mode === 'login' && (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div className="text-center space-y-1 pb-2">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-[#36A84C] flex items-center justify-center mx-auto border border-emerald-200">
                    <Bike className="w-7 h-7" />
                  </div>
                  <h2 className="text-lg font-black text-slate-900">
                    Sign In to Start Delivering
                  </h2>
                  <p className="text-xs text-slate-500">
                    ඔබගේ Rider Username, Mobile අංකය හෝ NIC අංකය සමඟ Password ඇතුළත් කරන්න.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Username / Mobile Phone / NIC Number *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. kamal_rider or 0771234567"
                      value={loginData.identifier}
                      onChange={(e) => setLoginData({ ...loginData, identifier: e.target.value })}
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-[#36A84C]"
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
                      placeholder="Enter your rider password"
                      value={loginData.password}
                      onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-[#36A84C]"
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
                  className="w-full py-3.5 px-4 rounded-2xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white font-black text-sm shadow-lg shadow-[#36A84C]/25 flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{loading ? 'Signing In...' : 'Go Online & Open Rider Panel'}</span>
                </button>

                <div className="pt-3 border-t border-slate-100 text-center">
                  <p className="text-xs text-slate-500">
                    තවම Go Mart Rider කෙනෙක් විදියට ලියාපදිංචි වී නැද්ද?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('register');
                        setStep(1);
                        setErrorMsg('');
                      }}
                      className="font-black text-[#F69B19] hover:underline cursor-pointer"
                    >
                      අලුතින් Register වන්න →
                    </button>
                  </p>
                </div>
              </form>
            )}

            {/* MODE 2: PICKME-STYLE 4-STEP RIDER REGISTRATION */}
            {mode === 'register' && (
              <form onSubmit={handleRegisterSubmit} className="space-y-5">
                {/* PickMe Driver Stepper Bar */}
                <div className="grid grid-cols-4 gap-2">
                  {stepLabels.map((s) => {
                    const active = step === s.num;
                    const done = step > s.num;
                    return (
                      <button
                        key={s.num}
                        type="button"
                        onClick={() => {
                          if (s.num < step) {
                            setStep(s.num);
                            setErrorMsg('');
                          }
                        }}
                        className={`p-2 rounded-2xl border text-center transition ${
                          active
                            ? 'bg-emerald-50 border-[#36A84C] text-[#15803D] shadow-xs'
                            : done
                            ? 'bg-[#36A84C] border-[#36A84C] text-white cursor-pointer'
                            : 'bg-slate-50 border-slate-200 text-slate-400'
                        }`}
                      >
                        <div className="text-[11px] font-black">
                          {done ? '✓ ' : `${s.num}. `}
                          {s.title}
                        </div>
                        <div className="text-[9px] opacity-85">{s.sub}</div>
                      </button>
                    );
                  })}
                </div>

                {/* STEP 1: PERSONAL, SELFIE & ACCOUNT DETAILS */}
                {step === 1 && (
                  <div className="space-y-3.5 text-xs animate-in fade-in">
                    <div className="flex items-center gap-4 p-3 rounded-2xl bg-slate-50 border border-slate-200">
                      <label className="relative w-16 h-16 rounded-2xl bg-white border-2 border-dashed border-[#36A84C]/60 flex items-center justify-center overflow-hidden cursor-pointer shrink-0 group">
                        <input
                          type="file"
                          accept="image/*"
                          capture="user"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const url = await compressImageToDataUrl(f, 400, 0.7);
                            updateField('profilePhoto', url);
                          }}
                        />
                        {formData.profilePhoto ? (
                          <img src={formData.profilePhoto} alt="Rider Selfie" className="w-full h-full object-cover" />
                        ) : (
                          <Camera className="w-6 h-6 text-[#36A84C] group-hover:scale-110 transition" />
                        )}
                      </label>
                      <div>
                        <p className="font-black text-slate-900 text-xs sm:text-sm">
                          Rider Profile Selfie (ඔබේ ඡායාරූපය)
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Customer ට ඔබව හඳුනාගැනීමට පැහැදිලි මුහුණේ ඡායාරූපයක් upload කරන්න.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Full Name (සම්පූර්ණ නම) *</label>
                        <input
                          type="text"
                          placeholder="e.g. Kamal Perera"
                          value={formData.fullName}
                          onChange={(e) => updateField('fullName', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C]"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Rider Username (Login ID) *</label>
                        <input
                          type="text"
                          placeholder="e.g. kamal_rider"
                          value={formData.username}
                          onChange={(e) => updateField('username', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C]"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Password *</label>
                        <input
                          type="password"
                          placeholder="Min 4 characters"
                          value={formData.password}
                          onChange={(e) => updateField('password', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C]"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Mobile / WhatsApp No *</label>
                        <input
                          type="tel"
                          placeholder="e.g. 077 123 4567"
                          value={formData.phone}
                          onChange={(e) => updateField('phone', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C]"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Emergency Contact Name</label>
                        <input
                          type="text"
                          placeholder="e.g. Nimal Perera (Father/Spouse)"
                          value={formData.emergencyContactName}
                          onChange={(e) => updateField('emergencyContactName', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C]"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Emergency Phone (හදිසි ඇමතුම්) *</label>
                        <input
                          type="tel"
                          placeholder="e.g. 071 987 6543"
                          value={formData.emergencyContactPhone}
                          onChange={(e) => updateField('emergencyContactPhone', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block font-bold text-slate-700 mb-1">Home Address (පදිංචි ලිපිනය) *</label>
                        <input
                          type="text"
                          placeholder="e.g. No. 25, Temple Road, Maharagama"
                          value={formData.address}
                          onChange={(e) => updateField('address', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C]"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Home City (නගරය) *</label>
                        <input
                          type="text"
                          placeholder="e.g. Maharagama"
                          value={formData.city}
                          onChange={(e) => updateField('city', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div ref={districtDropdownRef} className="relative">
                        <label className="block font-bold text-slate-700 mb-1">
                          Operating District / Zone * (දිස්ත්‍රික්ක 25ම)
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            setDistrictDropdownOpen((prev) => !prev);
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#36A84C] bg-white flex items-center justify-between gap-2 text-left cursor-pointer"
                        >
                          <span className="flex items-center gap-1.5 font-semibold text-slate-800 truncate">
                            <MapPin className="w-3.5 h-3.5 text-[#36A84C] shrink-0" />
                            <span>
                              {selectedDistrictObj.name}
                              {selectedDistrictObj.sinhala ? ` (${selectedDistrictObj.sinhala})` : ''}
                            </span>
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                              districtDropdownOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>

                        {districtDropdownOpen && (
                          <div className="absolute left-0 right-0 bottom-full mb-1.5 sm:top-full sm:bottom-auto sm:mt-1.5 z-40 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden animate-in fade-in">
                            {/* Search Bar inside District Picker */}
                            <div className="p-2 border-b border-slate-100 bg-slate-50 flex items-center gap-1.5">
                              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
                              <input
                                type="text"
                                autoFocus
                                value={districtSearch}
                                onChange={(e) => setDistrictSearch(e.target.value)}
                                placeholder="Search district... (උදා: Ampara, කොළඹ)"
                                className="w-full bg-transparent text-xs text-slate-800 placeholder-slate-400 outline-none py-1"
                              />
                              {districtSearch && (
                                <button
                                  type="button"
                                  onClick={() => setDistrictSearch('')}
                                  className="p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                                  aria-label="Clear search"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>

                            {/* All 25 Districts List */}
                            <div className="max-h-52 overflow-y-auto divide-y divide-slate-50">
                              {filteredDistricts.length === 0 ? (
                                <div className="px-3 py-4 text-center text-slate-400 text-xs">
                                  දිස්ත්‍රික්කයක් හමු නොවීය ("{districtSearch}")
                                </div>
                              ) : (
                                filteredDistricts.map((d) => {
                                  const isSelected = formData.operatingZone === d.name;
                                  return (
                                    <button
                                      key={d.name}
                                      type="button"
                                      onClick={() => {
                                        sound.playClick();
                                        updateField('operatingZone', d.name);
                                        setDistrictDropdownOpen(false);
                                        setDistrictSearch('');
                                      }}
                                      className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition cursor-pointer ${
                                        isSelected
                                          ? 'bg-emerald-50 text-[#15803D] font-bold'
                                          : 'text-slate-700 hover:bg-slate-50'
                                      }`}
                                    >
                                      <span>
                                        {d.name}{' '}
                                        <span className="text-slate-400 font-normal">({d.sinhala})</span>
                                      </span>
                                      {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-[#36A84C] shrink-0" />}
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Email (Optional)</label>
                        <input
                          type="email"
                          placeholder="rider@gmail.com"
                          value={formData.email}
                          onChange={(e) => updateField('email', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C]"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 2: NIC & DRIVING LICENSE VERIFICATION */}
                {step === 2 && (
                  <div className="space-y-4 text-xs animate-in fade-in">
                    <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#F69B19] shrink-0" />
                      <span>
                        PickMe Driver verification සඳහා ඔබගේ ජාතික හැඳුනුම්පත (NIC) සහ රියදුරු බලපත්‍ර විස්තර ඇතුළත් කරන්න.
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">NIC Number (හැඳුනුම්පත් අංකය) *</label>
                        <input
                          type="text"
                          placeholder="e.g. 199812345678 / 981234567V"
                          value={formData.nicNumber}
                          onChange={(e) => updateField('nicNumber', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C] uppercase font-mono"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          Driving License No {formData.vehicleType !== 'Bicycle / E-Bike' ? '*' : '(Optional)'}
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. B4567890"
                          value={formData.licenseNumber}
                          onChange={(e) => updateField('licenseNumber', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C] uppercase font-mono"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">License Expiry Date</label>
                        <input
                          type="date"
                          value={formData.licenseExpiry}
                          onChange={(e) => updateField('licenseExpiry', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <DocumentUploadBox
                        label="NIC Front Photo"
                        sinhala="NIC ඉදිරිපස"
                        value={formData.nicFrontPhoto}
                        onChange={(v) => updateField('nicFrontPhoto', v)}
                      />
                      <DocumentUploadBox
                        label="NIC Back Photo"
                        sinhala="NIC පසුපස"
                        value={formData.nicBackPhoto}
                        onChange={(v) => updateField('nicBackPhoto', v)}
                      />
                      <DocumentUploadBox
                        label="Driving License"
                        sinhala="රියදුරු බලපත්‍රය"
                        value={formData.licensePhoto}
                        onChange={(v) => updateField('licensePhoto', v)}
                      />
                    </div>
                  </div>
                )}

                {/* STEP 3: VEHICLE DETAILS & PHOTOS */}
                {step === 3 && (
                  <div className="space-y-4 text-xs animate-in fade-in">
                    <div>
                      <label className="block font-bold text-slate-700 mb-2">
                        Select Vehicle Type (ඔබේ වාහන වර්ගය තෝරන්න) *
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {VEHICLE_OPTIONS.map((v) => {
                          const selected = formData.vehicleType === v.id;
                          return (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                updateField('vehicleType', v.id);
                              }}
                              className={`p-3 rounded-2xl border text-center transition cursor-pointer ${
                                selected
                                  ? 'border-[#36A84C] bg-emerald-50 ring-2 ring-[#36A84C]/30 text-[#15803D]'
                                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <div className="text-2xl mb-1">{v.emoji}</div>
                              <div className="font-black text-xs">{v.label}</div>
                              <div className="text-[10px] text-slate-500">{v.sinhala}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Vehicle Brand & Model *</label>
                        <input
                          type="text"
                          placeholder="e.g. Honda Dio / Bajaj RE"
                          value={formData.vehicleBrandModel}
                          onChange={(e) => updateField('vehicleBrandModel', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C]"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          Number Plate (අංක තහඩුව) {formData.vehicleType !== 'Bicycle / E-Bike' ? '*' : ''}
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. WP BCB-4582"
                          value={formData.vehiclePlateNumber}
                          onChange={(e) => updateField('vehiclePlateNumber', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C] uppercase font-mono"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Vehicle Color (වර්ණය)</label>
                        <input
                          type="text"
                          placeholder="e.g. Black / Red"
                          value={formData.vehicleColor}
                          onChange={(e) => updateField('vehicleColor', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <DocumentUploadBox
                        label="Vehicle Photo (with Number Plate)"
                        sinhala="වාහනයේ ඉදිරිපස ඡායාරූපය"
                        value={formData.vehiclePhoto}
                        onChange={(v) => updateField('vehiclePhoto', v)}
                      />
                      <DocumentUploadBox
                        label="Revenue License / Insurance (Optional)"
                        sinhala="ආදායම් බලපත්‍රය / රක්ෂණය"
                        value={formData.revenueLicensePhoto}
                        onChange={(v) => updateField('revenueLicensePhoto', v)}
                      />
                    </div>
                  </div>
                )}

                {/* STEP 4: BANK PAYOUT DETAILS & CONFIRMATION */}
                {step === 4 && (
                  <div className="space-y-4 text-xs animate-in fade-in">
                    <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#15803D] flex items-center gap-2">
                      <Landmark className="w-4 h-4 shrink-0" />
                      <span>
                        Delivery ගාස්තු (Earnings) ඔබගේ බැංකු ගිණුමට ලබාගැනීම සඳහා පහත විස්තර පුරවන්න.
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Bank Name / Wallet *</label>
                        <select
                          value={formData.bankName}
                          onChange={(e) => updateField('bankName', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C] bg-white"
                        >
                          {SRI_LANKA_BANKS.map((b) => (
                            <option key={b} value={b}>{b}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Branch Name (ශාඛාව)</label>
                        <input
                          type="text"
                          placeholder="e.g. Maharagama / Colombo 03"
                          value={formData.bankBranch}
                          onChange={(e) => updateField('bankBranch', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C]"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Account Holder Name *</label>
                        <input
                          type="text"
                          placeholder="Name as on bank passbook"
                          value={formData.accountHolderName}
                          onChange={(e) => updateField('accountHolderName', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C]"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Account / Wallet Number *</label>
                        <input
                          type="text"
                          placeholder="e.g. 8001234567"
                          value={formData.accountNumber}
                          onChange={(e) => updateField('accountNumber', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C] font-mono"
                        />
                      </div>
                    </div>

                    {/* Registration Summary Preview */}
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                      <div className="font-black text-slate-900 flex items-center gap-1.5">
                        <FileCheck className="w-4 h-4 text-[#36A84C]" />
                        <span>Rider Onboarding Summary</span>
                      </div>
                      <p className="text-slate-600">
                        <strong>Name:</strong> {formData.fullName} (@{formData.username}) • <strong>Zone:</strong> {formData.operatingZone}
                      </p>
                      <p className="text-slate-600">
                        <strong>NIC:</strong> {formData.nicNumber} • <strong>Vehicle:</strong> {formData.vehicleType} ({formData.vehicleBrandModel} - {formData.vehiclePlateNumber || 'N/A'})
                      </p>
                    </div>

                    <label className="flex items-start gap-2.5 p-3 rounded-2xl border border-slate-200 bg-white cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.agreedTerms}
                        onChange={(e) => updateField('agreedTerms', e.target.checked)}
                        className="mt-0.5 rounded text-[#36A84C] focus:ring-[#36A84C]"
                      />
                      <span className="text-slate-600 leading-relaxed">
                        ඉහත ලබා දුන් NIC, රියදුරු බලපත්‍ර සහ වාහන විස්තර සියල්ල නිවැරදි බවත් Go Mart Express Rider නීති රීති වලට එකඟ වන බවත් තහවුරු කරමි.
                      </span>
                    </label>
                  </div>
                )}

                {/* Navigation Buttons */}
                <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  {step > 1 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg('');
                        setStep((s) => Math.max(1, s - 1));
                      }}
                      className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back</span>
                    </button>
                  ) : (
                    <div />
                  )}

                  {step < 4 ? (
                    <button
                      type="button"
                      onClick={handleNextStep}
                      className="px-6 py-3 rounded-2xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white font-black text-xs sm:text-sm shadow-md flex items-center gap-2 cursor-pointer"
                    >
                      <span>Continue (ඊළඟ පියවර)</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-6 py-3 rounded-2xl bg-[#F69B19] hover:bg-[#e0890f] text-white font-black text-xs sm:text-sm shadow-lg flex items-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{loading ? 'Registering Rider...' : 'Complete Registration & Go Online'}</span>
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
