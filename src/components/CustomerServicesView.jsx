import React, { useState, useMemo } from 'react';
import {
  Phone,
  MapPin,
  Wrench,
  CheckCircle2,
  UserPlus,
  Clock,
  ShieldCheck,
  Award,
  X,
  AlertTriangle,
  ArrowLeft,
  Send,
  Briefcase,
} from 'lucide-react';
import { SERVICE_CATEGORIES, getTechnicianFallbackAvatar } from '../data/servicesData';
import { DataStore } from '../services/dataStore';
import { sound } from '../services/sound';

export default function CustomerServicesView({
  technicians = [],
  serviceBookings = [],
  currentUser,
  currentLocation,
  searchQuery = '',
  onOpenAuthModal,
  onOpenLocationModal,
  onOpenServicesPortal,
  onBackToGroceries,
}) {
  const [selectedTradeId, setSelectedTradeId] = useState('all');
  const [bookingTech, setBookingTech] = useState(null);
  const [bookingSuccess, setBookingSuccess] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [bookingForm, setBookingForm] = useState({
    customerName: currentUser?.name || '',
    customerPhone: currentUser?.phone || '',
    customerAddress:
      currentLocation?.formattedAddress ||
      [currentUser?.houseNo, currentUser?.streetAddress, currentUser?.city].filter(Boolean).join(', ') ||
      '',
    locationType: 'Home (නිවස)',
    urgency: 'Urgent (Today)',
    issueDescription: '',
  });

  // Only show non-suspended / approved technicians to customers
  const visibleTechnicians = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return technicians.filter((t) => {
      if (t.verificationStatus === 'Suspended' || t.verificationStatus === 'Pending Review') {
        return false;
      }
      if (selectedTradeId !== 'all' && t.serviceCategory !== selectedTradeId) {
        return false;
      }
      if (!q) return true;
      const cat = SERVICE_CATEGORIES.find((c) => c.id === t.serviceCategory);
      return (
        t.fullName?.toLowerCase().includes(q) ||
        t.operatingArea?.toLowerCase().includes(q) ||
        t.city?.toLowerCase().includes(q) ||
        t.bio?.toLowerCase().includes(q) ||
        cat?.name?.toLowerCase().includes(q) ||
        cat?.sinhalaName?.toLowerCase().includes(q) ||
        (t.specialties || []).some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [technicians, selectedTradeId, searchQuery]);

  const techCountsByTrade = useMemo(() => {
    const counts = { all: 0 };
    technicians.forEach((t) => {
      if (t.verificationStatus === 'Suspended' || t.verificationStatus === 'Pending Review') return;
      counts[t.serviceCategory] = (counts[t.serviceCategory] || 0) + 1;
      counts.all += 1;
    });
    return counts;
  }, [technicians]);

  // Customer's own recent service requests (matched by username or phone)
  const myBookings = useMemo(() => {
    if (!currentUser) return [];
    return serviceBookings.filter(
      (b) =>
        (currentUser.username && b.customer?.username === currentUser.username) ||
        (currentUser.phone && b.customer?.phone === currentUser.phone)
    );
  }, [serviceBookings, currentUser]);

  const openBookingModal = (tech) => {
    sound.playClick();
    if (!currentUser) {
      if (onOpenAuthModal) {
        onOpenAuthModal('Please log in to your customer account before requesting a technician. (කාර්මිකයෙකු වෙන්කරවා ගැනීමට පෙර ලොගින් වන්න)');
      }
      return;
    }
    setErrorMsg('');
    setBookingForm({
      customerName: currentUser.name || '',
      customerPhone: currentUser.phone || '',
      customerAddress:
        currentLocation?.formattedAddress ||
        [currentUser.houseNo, currentUser.streetAddress, currentUser.city].filter(Boolean).join(', ') ||
        '',
      locationType: 'Home (නිවස)',
      urgency: 'Urgent (Today)',
      issueDescription: '',
    });
    setBookingTech(tech);
  };

  const handleSubmitBooking = async (e) => {
    e.preventDefault();
    if (!bookingTech) return;
    if (!bookingForm.customerName.trim() || !bookingForm.customerPhone.trim() || !bookingForm.customerAddress.trim()) {
      setErrorMsg('කරුණාකර ඔබේ නම, දුරකථන අංකය සහ ලිපිනය සම්පූර්ණ කරන්න.');
      return;
    }
    if (!bookingForm.issueDescription.trim()) {
      setErrorMsg('කරුණාකර ඔබට සිදුකර ගැනීමට අවශ්‍ය කාර්යය හෝ ගැටලුව කෙටියෙන් සඳහන් කරන්න.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      const cat = SERVICE_CATEGORIES.find((c) => c.id === bookingTech.serviceCategory);
      const created = await DataStore.createServiceBooking({
        serviceCategory: bookingTech.serviceCategory,
        serviceLabel: cat?.fullTitle || bookingTech.serviceCategory,
        technicianId: bookingTech.id,
        technicianName: bookingTech.fullName,
        technicianPhone: bookingTech.phone,
        technicianPhoto: bookingTech.photo || '',
        visitCharge: bookingTech.visitCharge || 1000,
        customer: {
          username: currentUser?.username || '',
          name: bookingForm.customerName.trim(),
          phone: bookingForm.customerPhone.trim(),
          altPhone: currentUser?.altPhone || '',
          address: bookingForm.customerAddress.trim(),
          lat: currentLocation?.coords?.lat || null,
          lng: currentLocation?.coords?.lng || null,
        },
        locationType: bookingForm.locationType,
        urgency: bookingForm.urgency,
        issueDescription: bookingForm.issueDescription.trim(),
      });
      setBookingTech(null);
      setBookingSuccess(created);
    } catch (err) {
      setErrorMsg(err.message || 'Could not submit service request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeCategoryObj = SERVICE_CATEGORIES.find((c) => c.id === selectedTradeId);

  return (
    <div className="space-y-6">
      {/* Services Hero Banner */}
      <div className="bg-gradient-to-r from-[#0F172A] via-[#075985] to-[#0284C7] rounded-3xl p-5 sm:p-7 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-xs px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider">
              <Wrench className="w-3.5 h-3.5 text-[#F69B19]" />
              <span>Go Mart Verified Home & Office Services</span>
            </div>
            <h2 className="text-xl sm:text-3xl font-black tracking-tight">
              නිවසේ හා කාර්යාලයේ ඕනෑම අලුත්වැඩියාවකට විශ්වාසවන්ත කාර්මිකයන්
            </h2>
            <p className="text-xs sm:text-sm text-sky-100 leading-relaxed">
              වතුර බට කැඩීම්, විදුලි දෝෂ, AC අලුත්වැඩියා, මේසන්, වඩු, පින්තාරු ඇතුළු සියලුම සේවාවන් සඳහා කාර්මිකයාගේ ඡායාරූපය සහ දුරකථන අංකය බලා වෙන්කරවා ගන්න.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                if (onOpenServicesPortal) onOpenServicesPortal('register');
              }}
              className="px-4 py-2.5 rounded-2xl bg-[#F69B19] hover:bg-[#e0890f] text-white font-black text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition"
            >
              <UserPlus className="w-4 h-4" />
              <span>කාර්මිකයෙක් ලෙස Register වන්න</span>
            </button>
            <button
              type="button"
              onClick={onBackToGroceries}
              className="px-3.5 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Groceries</span>
            </button>
          </div>
        </div>
      </div>

      {/* Booking Success Toast Banner */}
      {bookingSuccess && (
        <div className="bg-emerald-50 border-2 border-[#36A84C] rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#36A84C] text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="text-xs space-y-1">
              <div className="font-black text-slate-900 text-sm">
                Service Request Sent! ({bookingSuccess.id})
              </div>
              <p className="text-slate-700">
                ඔබ තේරූ <strong>{bookingSuccess.technicianName}</strong> ({bookingSuccess.serviceLabel}) පිළිබඳ පණිවිඩය Go Mart Admin වෙත යොමු කළා. Admin අනුමත කළ සැණින් කාර්මිකයාගේ දුරකථනයට දැනුම් දෙනු ලැබේ!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setBookingSuccess(null)}
            className="px-3 py-1.5 rounded-xl bg-white border border-emerald-200 text-emerald-800 font-bold text-xs self-end sm:self-center cursor-pointer"
          >
            OK
          </button>
        </div>
      )}

      {/* Customer's Active Service Requests */}
      {myBookings.length > 0 && (
        <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-2xs space-y-2.5">
          <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
            <Briefcase className="w-4 h-4 text-[#0284C7]" />
            <span>My Service Requests ({myBookings.length})</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {myBookings.slice(0, 4).map((b) => (
              <div
                key={b.id}
                className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-black text-slate-900 truncate">
                    {b.id} • {b.technicianName}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">{b.serviceLabel}</div>
                  <div className="text-[11px] text-slate-600 truncate">"{b.issueDescription}"</div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-black shrink-0 ${
                    b.status === 'Completed'
                      ? 'bg-emerald-100 text-[#15803D]'
                      : b.status === 'In Progress'
                      ? 'bg-purple-100 text-purple-800'
                      : b.status === 'Approved & Sent to Technician'
                      ? 'bg-sky-100 text-sky-800'
                      : b.status === 'Rejected'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {b.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* All 10 Service Category Selector Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-sm sm:text-base font-black text-slate-900">
            Select a Service Category (සේවා වර්ගය තෝරන්න)
          </h3>
          {selectedTradeId !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedTradeId('all')}
              className="text-xs font-bold text-[#0284C7] hover:underline cursor-pointer"
            >
              Show All 10 Services ({techCountsByTrade.all})
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
          {SERVICE_CATEGORIES.map((cat) => {
            const isSelected = selectedTradeId === cat.id;
            const count = techCountsByTrade[cat.id] || 0;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setSelectedTradeId(isSelected ? 'all' : cat.id);
                }}
                className={`p-3 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between gap-2 ${
                  isSelected
                    ? 'bg-[#0284C7] border-[#0284C7] text-white shadow-lg shadow-sky-600/20 scale-[1.01]'
                    : 'bg-white border-slate-200 hover:border-sky-300 hover:bg-sky-50/40 text-slate-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-2xl leading-none">{cat.emoji}</span>
                  <span
                    className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                      isSelected
                        ? 'bg-white/25 text-white'
                        : count > 0
                        ? 'bg-sky-100 text-sky-800'
                        : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {count} {count === 1 ? 'Pro' : 'Pros'}
                  </span>
                </div>
                <div>
                  <div className="text-xs font-black leading-snug">{cat.sinhalaName}</div>
                  <div
                    className={`text-[10px] font-semibold ${
                      isSelected ? 'text-sky-100' : 'text-slate-500'
                    }`}
                  >
                    {cat.name}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Technicians Directory */}
      <div className="space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h3 className="text-base sm:text-lg font-black text-slate-900">
              {activeCategoryObj ? activeCategoryObj.fullTitle : 'All Available Technicians (සියලුම කාර්මිකයන්)'}
            </h3>
            <p className="text-xs text-slate-500">
              {activeCategoryObj
                ? activeCategoryObj.description
                : 'Select a technician below by checking their photo, experience, and phone number.'}
            </p>
          </div>
          <span className="text-xs font-bold text-slate-600 bg-white px-3 py-1 rounded-full border border-slate-200">
            {visibleTechnicians.length} Technicians Available
          </span>
        </div>

        {visibleTechnicians.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 space-y-3">
            <Wrench className="w-12 h-12 text-sky-300 mx-auto" />
            <div className="space-y-1">
              <p className="font-black text-slate-800 text-sm">
                මෙම සේවාව සඳහා තවම කාර්මිකයන් ලියාපදිංචි කර නොමැත
              </p>
              <p className="text-xs text-slate-500">
                Admin Panel හරහා හෝ Services Panel හි Register form එකෙන් කාර්මිකයන් ඇතුළත් කළ සැණින් මෙහි පෙනෙනු ඇත.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (onOpenServicesPortal) onOpenServicesPortal('register', selectedTradeId === 'all' ? 'plumber' : selectedTradeId);
              }}
              className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369a1] text-white font-black text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Register as {activeCategoryObj ? activeCategoryObj.name : 'Technician'} Now</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleTechnicians.map((tech) => {
              const cat = SERVICE_CATEGORIES.find((c) => c.id === tech.serviceCategory);
              const avatarSrc =
                tech.photo || getTechnicianFallbackAvatar(tech.fullName, cat?.color || '#0284C7');
              return (
                <div
                  key={tech.id}
                  className="bg-white rounded-3xl border border-slate-200/90 shadow-xs hover:shadow-lg transition overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    {/* Top Image & Status Strip */}
                    <div className="relative h-48 bg-slate-100 overflow-hidden">
                      <img
                        src={avatarSrc}
                        alt={tech.fullName}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-xs text-slate-900 px-2.5 py-1 rounded-full text-[11px] font-black shadow-sm flex items-center gap-1">
                        <span>{cat?.emoji}</span>
                        <span>{cat?.sinhalaName || tech.serviceCategory}</span>
                      </div>
                      <div
                        className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-black shadow-sm ${
                          tech.isAvailable !== false
                            ? 'bg-[#36A84C] text-white'
                            : 'bg-amber-500 text-white'
                        }`}
                      >
                        {tech.isAvailable !== false ? '● Available' : '○ Busy'}
                      </div>
                    </div>

                    {/* Technician Info */}
                    <div className="p-4 space-y-2.5 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-base font-black text-slate-900 flex items-center gap-1.5">
                            <span>{tech.fullName}</span>
                            <ShieldCheck className="w-4 h-4 text-[#36A84C] shrink-0" />
                          </h4>
                          <p className="text-[11px] text-slate-500 font-semibold flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3 text-[#0284C7]" />
                            <span>{tech.operatingArea || tech.city || 'Colombo'}</span>
                            <span>•</span>
                            <Award className="w-3 h-3 text-[#F69B19]" />
                            <span>{tech.experienceYears || 1}+ yrs exp</span>
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="text-[10px] text-slate-400 font-bold block">Visit Fee</span>
                          <span className="text-sm font-black text-[#36A84C]">
                            Rs. {(Number(tech.visitCharge) || 1000).toLocaleString()}
                          </span>
                        </div>
                      </div>

                      {/* Visible Phone Number + Call Link */}
                      <div className="p-2.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between gap-2">
                        <div className="font-black text-slate-900 flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-[#36A84C]" />
                          <span className="font-mono">{tech.phone}</span>
                        </div>
                        <a
                          href={`tel:${tech.phone}`}
                          onClick={() => sound.playClick()}
                          className="px-2.5 py-1 rounded-xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white font-black text-[11px] transition"
                        >
                          Call Now
                        </a>
                      </div>

                      {/* Specialties */}
                      {Array.isArray(tech.specialties) && tech.specialties.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {tech.specialties.slice(0, 4).map((sp) => (
                            <span
                              key={sp}
                              className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold"
                            >
                              {sp}
                            </span>
                          ))}
                        </div>
                      )}

                      {tech.bio && (
                        <p className="text-[11px] text-slate-500 line-clamp-2">{tech.bio}</p>
                      )}
                    </div>
                  </div>

                  {/* Book Button */}
                  <div className="px-4 pb-4">
                    <button
                      type="button"
                      onClick={() => openBookingModal(tech)}
                      className="w-full py-2.5 px-4 rounded-2xl bg-[#0284C7] hover:bg-[#0369a1] active:scale-98 text-white font-black text-xs shadow-md shadow-sky-600/20 flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Book / Request Technician (සේවාව ලබාගන්න)</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* BOOKING MODAL */}
      {bookingTech && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/65 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
            <div className="bg-gradient-to-r from-[#0F172A] to-[#0284C7] text-white p-4 sm:p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src={
                    bookingTech.photo ||
                    getTechnicianFallbackAvatar(bookingTech.fullName, '#0284C7')
                  }
                  alt={bookingTech.fullName}
                  className="w-11 h-11 rounded-2xl object-cover border-2 border-white/40"
                />
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-sky-200">
                    Request Service Technician
                  </span>
                  <h3 className="text-base font-black leading-tight">{bookingTech.fullName}</h3>
                  <p className="text-[11px] text-sky-100">
                    {SERVICE_CATEGORIES.find((c) => c.id === bookingTech.serviceCategory)?.fullTitle} • {bookingTech.phone}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBookingTech(null)}
                className="p-1.5 rounded-full hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitBooking} className="p-5 space-y-3.5 overflow-y-auto text-xs">
              {errorMsg && (
                <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 font-bold flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200 text-sky-900 text-[11px] font-semibold">
                ℹ️ ඔබ ඇණවුම යොමු කළ පසු Go Mart Admin පුවරුවට පණිවිඩය යන අතර Admin අනුමත කළ පසු කාර්මිකයා ඔබගේ ස්ථානයට පැමිණෙනු ඇත.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Your Name (නම) *</label>
                  <input
                    type="text"
                    required
                    value={bookingForm.customerName}
                    onChange={(e) => setBookingForm({ ...bookingForm, customerName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#0284C7]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Contact Phone *</label>
                  <input
                    type="tel"
                    required
                    value={bookingForm.customerPhone}
                    onChange={(e) => setBookingForm({ ...bookingForm, customerPhone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#0284C7]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-bold text-slate-700">Home / Office Address *</label>
                  {onOpenLocationModal && (
                    <button
                      type="button"
                      onClick={onOpenLocationModal}
                      className="text-[11px] font-bold text-[#0284C7] hover:underline cursor-pointer"
                    >
                      {currentLocation?.coords ? '📍 GPS Pin Attached' : '+ Pin GPS on Map'}
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  required
                  value={bookingForm.customerAddress}
                  onChange={(e) => setBookingForm({ ...bookingForm, customerAddress: e.target.value })}
                  placeholder="House No, Street, City"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#0284C7]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Location Type</label>
                  <select
                    value={bookingForm.locationType}
                    onChange={(e) => setBookingForm({ ...bookingForm, locationType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white outline-none focus:ring-2 focus:ring-[#0284C7]"
                  >
                    <option value="Home (නිවස)">Home (නිවස)</option>
                    <option value="Office (කාර්යාලය)">Office (කාර්යාලය)</option>
                    <option value="Shop / Commercial (වෙළඳසැල)">Shop / Commercial (වෙළඳසැල)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">When Needed? (කවදාටද?)</label>
                  <select
                    value={bookingForm.urgency}
                    onChange={(e) => setBookingForm({ ...bookingForm, urgency: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white outline-none focus:ring-2 focus:ring-[#0284C7]"
                  >
                    <option value="Urgent (Today)">Urgent / හදිසි (අදම)</option>
                    <option value="Tomorrow">Tomorrow (හෙට)</option>
                    <option value="This Week">This Week (මේ සතියේ)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Describe Your Issue / Work Needed (ගැටලුව කෙටියෙන් විස්තර කරන්න) *
                </label>
                <textarea
                  rows={3}
                  required
                  value={bookingForm.issueDescription}
                  onChange={(e) => setBookingForm({ ...bookingForm, issueDescription: e.target.value })}
                  placeholder="උදා: කුස්සියේ වතුර බටයක් කැඩිලා / AC එක cool වෙන්නේ නෑ / Switch board එක trip වෙනවා..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#0284C7]"
                />
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setBookingTech(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white font-black flex items-center gap-1.5 shadow-md cursor-pointer disabled:opacity-60"
                >
                  <Clock className="w-4 h-4" />
                  <span>{submitting ? 'Sending Request...' : 'Confirm & Request Technician'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
