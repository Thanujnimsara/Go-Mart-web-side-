import React, { useState, useEffect } from 'react';
import {
  User,
  Lock,
  Phone,
  Mail,
  MapPin,
  Home,
  Compass,
  LogIn,
  UserPlus,
  LogOut,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  X,
  FileText,
  Save,
} from 'lucide-react';
import { DataStore } from '../services/dataStore';
import { sound } from '../services/sound';

export default function CustomerAuthModal({
  isOpen,
  onClose,
  currentUser,
  onAuthSuccess,
  onLogout,
  initialMode = 'login',
  requireAuthMessage = '',
}) {
  const [mode, setMode] = useState(currentUser ? 'profile' : initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Login state
  const [loginData, setLoginData] = useState({
    identifier: '',
    password: '',
  });

  // Registration & Profile edit state (full delivery details)
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    password: '',
    phone: '',
    altPhone: '',
    email: '',
    houseNo: '',
    streetAddress: '',
    city: '',
    landmark: '',
    deliveryNotes: '',
  });

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setSuccessMsg('');
    if (currentUser) {
      setMode('profile');
      setFormData({
        name: currentUser.name || '',
        username: currentUser.username || '',
        password: '',
        phone: currentUser.phone || '',
        altPhone: currentUser.altPhone || '',
        email: currentUser.email || '',
        houseNo: currentUser.houseNo || '',
        streetAddress: currentUser.streetAddress || '',
        city: currentUser.city || '',
        landmark: currentUser.landmark || '',
        deliveryNotes: currentUser.deliveryNotes || '',
      });
    } else {
      setMode(initialMode === 'register' ? 'register' : 'login');
    }
  }, [isOpen, currentUser, initialMode]);

  if (!isOpen) return null;

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    sound.playClick();
    try {
      const user = await DataStore.loginCustomer(loginData.identifier, loginData.password);
      sound.playSuccessChime();
      onAuthSuccess(user);
    } catch (err) {
      setErrorMsg(err.message || 'Login failed. Please check your username and password.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    sound.playClick();
    try {
      const user = await DataStore.registerCustomer(formData);
      sound.playSuccessChime();
      onAuthSuccess(user);
    } catch (err) {
      setErrorMsg(err.message || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);
    sound.playClick();
    try {
      const updated = await DataStore.updateCustomerProfile({
        name: formData.name,
        phone: formData.phone,
        altPhone: formData.altPhone,
        email: formData.email,
        houseNo: formData.houseNo,
        streetAddress: formData.streetAddress,
        city: formData.city,
        landmark: formData.landmark,
        deliveryNotes: formData.deliveryNotes,
      });
      sound.playSuccessChime();
      setSuccessMsg('Delivery profile saved & synced! (පාරිභෝගික විස්තර සුරැකිණි)');
      onAuthSuccess(updated, true);
    } catch (err) {
      setErrorMsg(err.message || 'Could not update profile.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = () => {
    sound.playClick();
    DataStore.logoutCustomer();
    onLogout();
    setLoginData({ identifier: '', password: '' });
    setMode('login');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/65 backdrop-blur-sm animate-in fade-in duration-150 overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100 my-4 flex flex-col max-h-[94vh]">
        
        {/* Brand Header */}
        <div className="bg-gradient-to-r from-[#36A84C] via-[#2f9642] to-[#7DC242] text-white p-4 sm:p-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl overflow-hidden border-2 border-white/40 shadow-md shrink-0 bg-white">
              <img src="./logo.jpg" alt="Go Mart" className="w-full h-full object-cover" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-tight">
                  {mode === 'profile'
                    ? 'My Customer Profile'
                    : mode === 'register'
                    ? 'New Customer Registration'
                    : 'Customer Login (පිවිසෙන්න)'}
                </h2>
              </div>
              <p className="text-[11px] text-emerald-50 font-medium">
                {mode === 'profile'
                  ? `Signed in as @${currentUser?.username}`
                  : 'Complete delivery details for fast doorstep delivery'}
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="p-1.5 rounded-full hover:bg-white/20 text-white/90 transition cursor-pointer"
            title="Close / Browse Store"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher Tabs (When not logged in) */}
        {mode !== 'profile' && (
          <div className="px-4 sm:px-6 pt-3 bg-slate-50 border-b border-slate-200 flex gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setErrorMsg('');
                setMode('login');
              }}
              className={`flex-1 py-2.5 px-3 rounded-t-2xl text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 transition cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-[#36A84C] border border-b-0 border-slate-200 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <LogIn className="w-4 h-4" />
              <span>Login (ලොගින්)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setErrorMsg('');
                setMode('register');
              }}
              className={`flex-1 py-2.5 px-3 rounded-t-2xl text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 transition cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-[#F69B19] border border-b-0 border-slate-200 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              <span>New Customer (ලියාපදිංචි)</span>
            </button>
          </div>
        )}

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-slate-700">
          
          {requireAuthMessage && mode !== 'profile' && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 flex items-start gap-2.5 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-[#F69B19] shrink-0 mt-0.5" />
              <span>{requireAuthMessage}</span>
            </div>
          )}

          {errorMsg && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-3 flex items-start gap-2.5 text-xs text-red-800">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span className="font-semibold">{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 flex items-start gap-2.5 text-xs text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-[#36A84C] shrink-0 mt-0.5" />
              <span className="font-semibold">{successMsg}</span>
            </div>
          )}

          {/* VIEW 1: LOGIN FORM */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
              <div className="bg-emerald-50/60 border border-emerald-100 rounded-2xl p-3.5 text-emerald-900">
                <p className="font-bold">Already registered with Go Mart?</p>
                <p className="text-[11px] text-emerald-700 mt-0.5">
                  ඔබේ Username එක සහ Password එක ඇතුළත් කර පිවිසෙන්න.
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Username or Phone Number (පරිශීලක නාමය / දුරකථන අංකය) *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3.5 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={loginData.identifier}
                    onChange={(e) => setLoginData({ ...loginData, identifier: e.target.value })}
                    placeholder="e.g., kamal95 or 0771234567"
                    className="w-full pl-10 pr-3 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#36A84C] outline-none text-sm font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Password (මුරපදය) *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-2.5 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginData.password}
                    onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-10 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#36A84C] outline-none text-sm"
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
                className="w-full py-3 px-4 rounded-2xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white font-black text-sm shadow-lg shadow-[#36A84C]/25 flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" />
                <span>{loading ? 'Signing In...' : 'Log In to Go Mart (ඇතුළු වන්න)'}</span>
              </button>

              <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setMode('register');
                  }}
                  className="text-xs font-bold text-[#F69B19] hover:underline cursor-pointer"
                >
                  New Customer? Create Account with Delivery Details →
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="text-xs text-slate-400 hover:text-slate-600 underline cursor-pointer"
                >
                  Browse Store First
                </button>
              </div>
            </form>
          )}

          {/* VIEW 2 & 3: REGISTRATION FORM OR EDIT PROFILE FORM */}
          {(mode === 'register' || mode === 'profile') && (
            <form
              onSubmit={mode === 'register' ? handleRegisterSubmit : handleProfileSave}
              className="space-y-3.5 text-xs"
            >
              {/* Account Credentials Section */}
              {mode === 'register' && (
                <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-3.5 space-y-2.5">
                  <div className="text-[11px] font-black uppercase tracking-wider text-[#F69B19] flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    <span>1. Login Credentials (ලොගින් වීමේ විස්තර)</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Username (පරිශීලක නාමය) *
                      </label>
                      <input
                        type="text"
                        required
                        minLength={3}
                        value={formData.username}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            username: e.target.value.toLowerCase().replace(/\s+/g, ''),
                          })
                        }
                        placeholder="e.g., kamal95"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-[#36A84C] outline-none font-mono"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Password (මුරපදය) *
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={4}
                          value={formData.password}
                          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                          placeholder="Min 4 characters"
                          className="w-full px-3 pr-9 py-2 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-[#36A84C] outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Personal & Contact Details */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 space-y-2.5">
                <div className="text-[11px] font-black uppercase tracking-wider text-[#36A84C] flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" />
                  <span>Personal & Contact Details (පාරිභෝගික විස්තර)</span>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Full Name (සම්පූර්ණ නම) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Kamal Bandara Wickramasinghe"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-[#36A84C] outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Phone Number (දුරකථන අංකය) *
                    </label>
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                      <input
                        type="tel"
                        required
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="077 123 4567"
                        className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-[#36A84C] outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      WhatsApp / Extra Phone (අමතර අංකය)
                    </label>
                    <input
                      type="tel"
                      value={formData.altPhone}
                      onChange={(e) => setFormData({ ...formData, altPhone: e.target.value })}
                      placeholder="071 987 6543 (Optional)"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-[#36A84C] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Email Address (විද්‍යුත් තැපෑල)
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="name@gmail.com (Optional)"
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-[#36A84C] outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Complete Delivery Address Details */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 space-y-2.5">
                <div className="text-[11px] font-black uppercase tracking-wider text-[#36A84C] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Full Delivery Address (බෙදාහැරීමේ සම්පූර්ණ ලිපිනය)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      House / Apt / Flat No. (නිවසේ අංකය) *
                    </label>
                    <div className="relative">
                      <Home className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                      <input
                        type="text"
                        required
                        value={formData.houseNo}
                        onChange={(e) => setFormData({ ...formData, houseNo: e.target.value })}
                        placeholder="e.g., No. 45/A, 2nd Floor"
                        className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-[#36A84C] outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      City / Town (නගරය / ප්‍රදේශය) *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      placeholder="e.g., Maharagama / Kandy"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-[#36A84C] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Street / Road / Village Address (පාර / ගම / සම්පූර්ණ ලිපිනය) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.streetAddress}
                    onChange={(e) => setFormData({ ...formData, streetAddress: e.target.value })}
                    placeholder="e.g., High Level Road, Nawinna"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-[#36A84C] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nearest Landmark (ආසන්නතම ප්‍රධාන ස්ථානය) *
                  </label>
                  <div className="relative">
                    <Compass className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={formData.landmark}
                      onChange={(e) => setFormData({ ...formData, landmark: e.target.value })}
                      placeholder="e.g., Near Temple / Opposite Cargills"
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-[#36A84C] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Delivery Notes / Gate Instructions (බෙදාහැරීමේ උපදෙස්)
                  </label>
                  <div className="relative">
                    <FileText className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      value={formData.deliveryNotes}
                      onChange={(e) => setFormData({ ...formData, deliveryNotes: e.target.value })}
                      placeholder="e.g., Call before arriving / Blue gate"
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-[#36A84C] outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              {mode === 'register' ? (
                <div className="space-y-2 pt-1">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 px-4 rounded-2xl bg-[#F69B19] hover:bg-[#e0890f] text-white font-black text-sm shadow-lg shadow-[#F69B19]/25 flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{loading ? 'Creating Account...' : 'Create Account & Start Shopping (ලියාපදිංචි වන්න)'}</span>
                  </button>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg('');
                        setMode('login');
                      }}
                      className="text-xs font-bold text-[#36A84C] hover:underline cursor-pointer"
                    >
                      ← Back to Login
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="text-xs text-slate-400 hover:text-slate-600 underline cursor-pointer"
                    >
                      Browse Store First
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-2xl bg-red-50 hover:bg-red-100 text-red-700 font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Log Out (පිටවන්න)</span>
                  </button>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white font-black flex items-center justify-center gap-1.5 shadow-md transition cursor-pointer disabled:opacity-60"
                  >
                    <Save className="w-4 h-4" />
                    <span>{loading ? 'Saving...' : 'Save Delivery Profile'}</span>
                  </button>
                </div>
              )}
            </form>
          )}

        </div>
      </div>
    </div>
  );
}
