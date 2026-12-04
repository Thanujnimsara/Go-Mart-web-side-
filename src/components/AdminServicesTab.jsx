import React, { useState, useMemo } from 'react';
import {
  Wrench,
  Phone,
  MapPin,
  CheckCircle2,
  ShieldCheck,
  UserPlus,
  Trash2,
  Camera,
  Check,
  MessageSquare,
  ExternalLink,
  Clock,
  X,
} from 'lucide-react';
import { SERVICE_CATEGORIES, getTechnicianFallbackAvatar } from '../data/servicesData';
import { DataStore } from '../services/dataStore';
import { sound } from '../services/sound';
import { compressImageToDataUrl } from '../utils/imageCompress';

function formatWhatsAppPhone(phone = '') {
  const digits = String(phone).replace(/[^0-9]/g, '');
  if (digits.startsWith('0')) return `94${digits.slice(1)}`;
  if (digits.startsWith('94')) return digits;
  return digits;
}

export default function AdminServicesTab({
  technicians = [],
  serviceBookings = [],
  onToast,
}) {
  const [subTab, setSubTab] = useState('bookings'); // 'bookings' | 'technicians'
  const [tradeFilter, setTradeFilter] = useState('all');
  const [techSearch, setTechSearch] = useState('');
  const [confirmDeleteTechId, setConfirmDeleteTechId] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const [techForm, setTechForm] = useState({
    serviceCategory: 'electrician',
    fullName: '',
    phone: '',
    whatsappPhone: '',
    username: '',
    password: '',
    nicNumber: '',
    operatingArea: '',
    experienceYears: 2,
    visitCharge: 1000,
    specialties: [],
    bio: '',
    photo: '',
  });

  const selectedTrade =
    SERVICE_CATEGORIES.find((c) => c.id === techForm.serviceCategory) || SERVICE_CATEGORIES[0];

  const pendingBookingsCount = serviceBookings.filter(
    (b) => b.status === 'Pending Admin Approval'
  ).length;

  const filteredTechs = useMemo(() => {
    const q = techSearch.toLowerCase().trim();
    return technicians.filter((t) => {
      if (tradeFilter !== 'all' && t.serviceCategory !== tradeFilter) return false;
      if (!q) return true;
      return (
        t.fullName?.toLowerCase().includes(q) ||
        t.phone?.toLowerCase().includes(q) ||
        t.operatingArea?.toLowerCase().includes(q)
      );
    });
  }, [technicians, tradeFilter, techSearch]);

  const handleAddTechnician = async (e) => {
    e.preventDefault();
    if (!techForm.photo) {
      if (onToast) onToast('⚠️ Please upload a Technician Photo before saving!');
      return;
    }
    setSaving(true);
    try {
      const saved = await DataStore.saveOrRegisterTechnician(techForm, { createdByAdmin: true });
      sound.playSuccessChime();
      setShowAddForm(false);
      setTechForm({
        serviceCategory: techForm.serviceCategory,
        fullName: '',
        phone: '',
        whatsappPhone: '',
        username: '',
        password: '',
        nicNumber: '',
        operatingArea: '',
        experienceYears: 2,
        visitCharge: 1000,
        specialties: [],
        bio: '',
        photo: '',
      });
      if (onToast) onToast(`✓ Added technician "${saved.fullName}" to store & Services Panel!`);
    } catch (err) {
      if (onToast) onToast(`⚠️ ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const buildPhoneNotifyText = (b) => {
    const mapUrl =
      b.customer?.lat && b.customer?.lng
        ? `https://maps.google.com/?q=${b.customer.lat},${b.customer.lng}`
        : '';
    return `Go Mart Service Job (${b.id})\nService: ${b.serviceLabel}\nCustomer: ${b.customer?.name}\nPhone: ${b.customer?.phone}\nType: ${b.locationType}\nAddress: ${b.customer?.address}\nIssue: ${b.issueDescription}\n${mapUrl ? `Map: ${mapUrl}\n` : ''}Admin has approved this job. Please proceed!`;
  };

  return (
    <div className="space-y-4">
      {/* Sub-navigation bar */}
      <div className="bg-white rounded-3xl p-4 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('bookings')}
            className={`px-4 py-2 rounded-2xl text-xs font-black transition cursor-pointer ${
              subTab === 'bookings'
                ? 'bg-[#0284C7] text-white shadow-md'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Service Requests & Dispatch ({serviceBookings.length})
            {pendingBookingsCount > 0 && (
              <span className="ml-1.5 px-1.5 py-0.2 rounded-full bg-[#F69B19] text-white text-[10px]">
                {pendingBookingsCount} New
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSubTab('technicians')}
            className={`px-4 py-2 rounded-2xl text-xs font-black transition cursor-pointer ${
              subTab === 'technicians'
                ? 'bg-[#36A84C] text-white shadow-md'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Technicians Across 10 Trades ({technicians.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setSubTab('technicians');
            setShowAddForm(true);
            sound.playClick();
          }}
          className="px-4 py-2 rounded-2xl bg-[#F69B19] hover:bg-[#e0890f] text-white font-black text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>+ Add New Technician (කාර්මිකයෙක් එක් කරන්න)</span>
        </button>
      </div>

      {/* SUBTAB 1: SERVICE BOOKINGS & ADMIN ACCESS GRANTING */}
      {subTab === 'bookings' && (
        <div className="space-y-3.5">
          {serviceBookings.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 text-slate-400">
              <Wrench className="w-11 h-11 mx-auto mb-2 opacity-40 text-[#0284C7]" />
              <p className="font-bold text-sm text-slate-700">No service requests yet</p>
              <p className="text-xs text-slate-400 mt-1">
                When a customer books a Plumber, Electrician, AC Tech, etc., it pops up here for Admin Access approval.
              </p>
            </div>
          ) : (
            serviceBookings.map((b) => {
              const waPhone = formatWhatsAppPhone(b.technicianPhone);
              const notifyMsg = buildPhoneNotifyText(b);
              const isPending = b.status === 'Pending Admin Approval';

              return (
                <div
                  key={b.id}
                  className={`bg-white rounded-3xl p-5 border shadow-xs space-y-3.5 text-xs ${
                    isPending ? 'border-amber-300 ring-2 ring-amber-200/60' : 'border-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-black text-base text-slate-900">{b.id}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-900 font-bold">
                        {b.serviceLabel}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-black ${
                          isPending
                            ? 'bg-amber-100 text-amber-800 animate-pulse'
                            : b.status === 'Completed'
                            ? 'bg-emerald-100 text-[#15803D]'
                            : b.status === 'In Progress'
                            ? 'bg-purple-100 text-purple-800'
                            : b.status === 'Rejected'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-sky-600 text-white'
                        }`}
                      >
                        {b.status}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-500">
                      {new Date(b.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {/* Customer Box */}
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                      <div className="text-[10px] font-bold text-slate-400 uppercase">Customer Details</div>
                      <div className="font-black text-sm text-slate-900">
                        {b.customer?.name} ({b.locationType})
                      </div>
                      <div className="font-bold text-[#36A84C]">
                        <a href={`tel:${b.customer?.phone}`} className="hover:underline">
                          📞 {b.customer?.phone}
                        </a>
                      </div>
                      <div className="text-slate-700">{b.customer?.address}</div>
                      <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-semibold mt-1">
                        Issue ({b.urgency}): "{b.issueDescription}"
                      </div>
                    </div>

                    {/* Selected Technician Box */}
                    <div className="p-3.5 rounded-2xl bg-sky-50/60 border border-sky-200 flex items-start gap-3">
                      <img
                        src={
                          b.technicianPhoto ||
                          getTechnicianFallbackAvatar(b.technicianName, '#0284C7')
                        }
                        alt={b.technicianName}
                        className="w-14 h-14 rounded-2xl object-cover border border-sky-200 shrink-0"
                      />
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="text-[10px] font-bold text-sky-700 uppercase">
                          Customer Selected Technician
                        </div>
                        <div className="font-black text-sm text-slate-900 truncate">{b.technicianName}</div>
                        <div className="font-mono font-bold text-slate-700">📞 {b.technicianPhone}</div>
                        <div className="text-[11px] text-slate-500">
                          Visit Fee: Rs. {Number(b.visitCharge || 1000).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Admin Access & Phone Dispatch Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <div className="flex flex-wrap items-center gap-2">
                      {waPhone && (
                        <a
                          href={`https://wa.me/${waPhone}?text=${encodeURIComponent(notifyMsg)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Send WhatsApp to Tech</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {b.technicianPhone && (
                        <a
                          href={`sms:${b.technicianPhone}?body=${encodeURIComponent(notifyMsg)}`}
                          className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center gap-1"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>Send SMS</span>
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isPending && (
                        <>
                          <button
                            type="button"
                            onClick={async () => {
                              sound.playSuccessChime();
                              await DataStore.updateServiceBooking(b.id, {
                                status: 'Approved & Sent to Technician',
                                adminApprovedAt: new Date().toISOString(),
                              });
                              if (onToast) onToast(`✓ Access granted! ${b.technicianName} notified in Services Panel.`);
                            }}
                            className="px-4 py-2 rounded-xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white font-black flex items-center gap-1.5 shadow-sm cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Approve & Grant Access to Tech ✓</span>
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              sound.playClick();
                              await DataStore.updateServiceBooking(b.id, { status: 'Rejected' });
                              if (onToast) onToast(`Service request ${b.id} marked Rejected.`);
                            }}
                            className="px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 font-bold cursor-pointer"
                          >
                            Reject
                          </button>
                        </>
                      )}

                      {b.status === 'Approved & Sent to Technician' && (
                        <span className="px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 font-bold flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" /> Dispatched — Waiting Tech Start
                        </span>
                      )}

                      {b.status === 'In Progress' && (
                        <button
                          type="button"
                          onClick={async () => {
                            sound.playSuccessChime();
                            await DataStore.updateServiceBooking(b.id, { status: 'Completed' });
                            if (onToast) onToast(`✓ Service ${b.id} marked Completed!`);
                          }}
                          className="px-3.5 py-2 rounded-xl bg-[#36A84C] text-white font-black cursor-pointer"
                        >
                          Mark Completed ✓
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* SUBTAB 2: ADD & MANAGE TECHNICIANS ACROSS ALL 10 TRADES */}
      {subTab === 'technicians' && (
        <div className="space-y-4">
          {showAddForm && (
            <form
              onSubmit={handleAddTechnician}
              className="bg-white rounded-3xl p-5 border-2 border-[#36A84C] shadow-md space-y-4 text-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Add New Service Technician (කාර්මිකයෙක් ඇතුළත් කරන්න)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Adds technician directly to Customer Storefront & Services Panel (default login pass if blank: 1234)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Job Trade Selector */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">Select Service Job (රැකියා වර්ගය) *</label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {SERVICE_CATEGORIES.map((cat) => {
                    const active = techForm.serviceCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() =>
                          setTechForm((prev) => ({ ...prev, serviceCategory: cat.id, specialties: [] }))
                        }
                        className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                          active
                            ? 'bg-[#0284C7] text-white border-[#0284C7] font-black'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-sky-50'
                        }`}
                      >
                        <div className="text-base">{cat.emoji}</div>
                        <div className="text-[11px] truncate">{cat.sinhalaName}</div>
                        <div className={`text-[9px] truncate ${active ? 'text-sky-100' : 'text-slate-400'}`}>
                          {cat.name}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Photo + Core Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-start">
                <label className="p-3 rounded-2xl border-2 border-dashed border-[#0284C7] bg-sky-50/50 text-center cursor-pointer flex flex-col items-center justify-center h-32 overflow-hidden">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await compressImageToDataUrl(f, 520, 0.7);
                      setTechForm((prev) => ({ ...prev, photo: url }));
                    }}
                  />
                  {techForm.photo ? (
                    <img src={techForm.photo} alt="Preview" className="w-full h-full object-cover rounded-xl" />
                  ) : (
                    <>
                      <Camera className="w-6 h-6 text-[#0284C7]" />
                      <span className="font-bold text-[#0284C7] mt-1">Upload Photo *</span>
                    </>
                  )}
                </label>

                <div className="sm:col-span-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Kamal Bandara"
                      value={techForm.fullName}
                      onChange={(e) => setTechForm({ ...techForm, fullName: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Phone Number *</label>
                    <input
                      type="tel"
                      required
                      placeholder="e.g. 077 123 4567"
                      value={techForm.phone}
                      onChange={(e) => setTechForm({ ...techForm, phone: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Operating Area *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Maharagama / Colombo"
                      value={techForm.operatingArea}
                      onChange={(e) => setTechForm({ ...techForm, operatingArea: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Experience (Years)</label>
                    <input
                      type="number"
                      min="0"
                      value={techForm.experienceYears}
                      onChange={(e) => setTechForm({ ...techForm, experienceYears: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Visit Charge (Rs.)</label>
                    <input
                      type="number"
                      min="0"
                      step="100"
                      value={techForm.visitCharge}
                      onChange={(e) => setTechForm({ ...techForm, visitCharge: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Login Password (Optional)</label>
                    <input
                      type="text"
                      placeholder="Default: 1234"
                      value={techForm.password}
                      onChange={(e) => setTechForm({ ...techForm, password: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C]"
                    />
                  </div>
                </div>
              </div>

              {/* Job Specialties Checkboxes */}
              <div className="flex flex-wrap gap-1.5">
                {selectedTrade.specialties.map((sp) => {
                  const checked = techForm.specialties.includes(sp);
                  return (
                    <button
                      key={sp}
                      type="button"
                      onClick={() =>
                        setTechForm((prev) => ({
                          ...prev,
                          specialties: checked
                            ? prev.specialties.filter((x) => x !== sp)
                            : [...prev.specialties, sp],
                        }))
                      }
                      className={`px-2.5 py-1 rounded-xl font-bold text-[11px] border cursor-pointer flex items-center gap-1 ${
                        checked
                          ? 'bg-[#36A84C] text-white border-[#36A84C]'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {checked && <Check className="w-3 h-3" />}
                      <span>{sp}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white font-black cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Technician to Store'}
                </button>
              </div>
            </form>
          )}

          {/* Search + Filter Pills across the 10 Trades */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <input
              type="text"
              placeholder="Search technician by name, phone or area..."
              value={techSearch}
              onChange={(e) => setTechSearch(e.target.value)}
              className="w-full sm:w-72 px-3.5 py-2 rounded-xl border border-slate-200 bg-white outline-none focus:ring-2 focus:ring-[#0284C7]"
            />
            <span className="text-[11px] font-bold text-slate-500">
              Showing {filteredTechs.length} technicians
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            <button
              type="button"
              onClick={() => setTradeFilter('all')}
              className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap cursor-pointer ${
                tradeFilter === 'all' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              All Trades ({technicians.length})
            </button>
            {SERVICE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setTradeFilter(cat.id)}
                className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap cursor-pointer ${
                  tradeFilter === cat.id
                    ? 'bg-[#0284C7] text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-sky-50'
                }`}
              >
                {cat.emoji} {cat.name}
              </button>
            ))}
          </div>

          {/* Technicians Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
            {filteredTechs.map((tech) => {
              const cat = SERVICE_CATEGORIES.find((c) => c.id === tech.serviceCategory);
              const vStatus = tech.verificationStatus || 'Approved';
              return (
                <div key={tech.id} className="bg-white rounded-3xl p-4 border border-slate-200 space-y-2.5">
                  <div className="flex items-start gap-3">
                    <img
                      src={tech.photo || getTechnicianFallbackAvatar(tech.fullName, cat?.color || '#0284C7')}
                      alt={tech.fullName}
                      className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-black text-sm text-slate-900 truncate">{tech.fullName}</div>
                      <div className="text-[11px] font-bold text-[#0284C7] truncate">
                        {cat?.emoji} {cat?.sinhalaName}
                      </div>
                      <div className="font-mono font-bold text-slate-700 mt-0.5">📞 {tech.phone}</div>
                      <div className="text-[10px] text-slate-500 flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {tech.operatingArea || tech.city} • Rs. {tech.visitCharge}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                        vStatus === 'Suspended' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-[#15803D]'
                      }`}
                    >
                      {vStatus}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          const nextStatus = vStatus === 'Suspended' ? 'Approved' : 'Suspended';
                          await DataStore.updateTechnicianFields(tech.id, { verificationStatus: nextStatus });
                          if (onToast) onToast(`Technician ${tech.fullName} status set to ${nextStatus}`);
                        }}
                        className={`px-2.5 py-1 rounded-xl font-bold text-[11px] cursor-pointer ${
                          vStatus === 'Suspended'
                            ? 'bg-[#36A84C] text-white'
                            : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                        }`}
                      >
                        {vStatus === 'Suspended' ? (
                          <span className="flex items-center gap-1"><ShieldCheck className="w-3 h-3" /> Approve</span>
                        ) : (
                          'Suspend'
                        )}
                      </button>

                      {confirmDeleteTechId === tech.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={async () => {
                              sound.playClick();
                              await DataStore.deleteTechnician(tech.id);
                              setConfirmDeleteTechId(null);
                              if (onToast) onToast(`✓ Deleted "${tech.fullName}" from store & cloud!`);
                            }}
                            className="px-2.5 py-1 rounded-xl bg-red-600 hover:bg-red-700 text-white font-black text-[11px] cursor-pointer"
                          >
                            Confirm Delete ✓
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteTechId(null)}
                            className="px-2 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-[11px] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            setConfirmDeleteTechId(tech.id);
                          }}
                          className="px-2.5 py-1 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                          title="Delete Technician"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
