import React, { useState } from 'react';
import {
  Bike,
  MapPin,
  Phone,
  ExternalLink,
  CheckCircle2,
  Navigation,
  Check,
  FileText,
  User,
  LogOut,
  ShieldCheck,
  AlertTriangle,
  Power,
  Landmark,
  Store,
  CreditCard,
  Award,
} from 'lucide-react';
import { sound } from '../services/sound';
import { DataStore, DEFAULT_STORE_PICKUP } from '../services/dataStore';
import InteractiveMap from './InteractiveMap';
import DigitalInvoice from './DigitalInvoice';
import RiderAuthPortal from './RiderAuthPortal';

export default function DeliveryRiderDashboard({
  orders = [],
  currentRider,
  storePickup = DEFAULT_STORE_PICKUP,
  onRiderAuthSuccess,
  onRiderLogout,
  onUpdateOrderStatus,
  onBackToStore,
}) {
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState(null);
  const [activeTab, setActiveTab] = useState('available'); // 'available' | 'active' | 'history' | 'profile'

  // If no rider is logged in, display PickMe-Driver-style Rider Login & Registration Portal
  if (!currentRider) {
    return (
      <RiderAuthPortal
        onAuthSuccess={onRiderAuthSuccess}
        onBackToStore={onBackToStore}
      />
    );
  }

  const isSuspended = currentRider.verificationStatus === 'Suspended';
  const isOnline = Boolean(currentRider.isOnline) && !isSuspended;

  // Categorize orders cleanly for Rider dispatch
  const availableOrders = orders.filter(
    (o) => o.orderStatus === 'Pending' || o.orderStatus === 'Packing'
  );
  const activeDeliveries = orders.filter((o) => o.orderStatus === 'Out for Delivery');
  const deliveredOrders = orders.filter((o) => o.orderStatus === 'Delivered');

  const riderDeliveredCount = deliveredOrders.filter(
    (o) => !o.assignedRider?.username || o.assignedRider.username === currentRider.username
  ).length;
  const riderFeeEarned = deliveredOrders
    .filter((o) => !o.assignedRider?.username || o.assignedRider.username === currentRider.username)
    .reduce((sum, o) => sum + (Number(o.deliveryFee) || 250), 0);

  const displayedOrders =
    activeTab === 'available'
      ? availableOrders
      : activeTab === 'active'
      ? activeDeliveries
      : deliveredOrders;

  const handleToggleOnline = async () => {
    if (isSuspended) return;
    sound.playClick();
    const updated = await DataStore.updateRiderProfile({ isOnline: !currentRider.isOnline });
    if (updated && onRiderAuthSuccess) {
      onRiderAuthSuccess(updated);
    }
  };

  const pickupLat = storePickup?.lat || DEFAULT_STORE_PICKUP.lat;
  const pickupLng = storePickup?.lng || DEFAULT_STORE_PICKUP.lng;

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16">
      {/* Top PickMe-Style Rider Bar */}
      <div className="bg-gradient-to-r from-[#1E293B] via-[#1f422d] to-[#36A84C] text-white px-4 py-4 sticky top-14 z-30 shadow-md">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 overflow-hidden flex items-center justify-center shrink-0">
              {currentRider.profilePhoto ? (
                <img
                  src={currentRider.profilePhoto}
                  alt={currentRider.fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Bike className="w-6 h-6 text-white" />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-sm sm:text-base font-black tracking-tight truncate">
                  {currentRider.fullName}
                </h1>
                <span className="text-[10px] font-black bg-white/20 px-2 py-0.5 rounded-full">
                  {currentRider.riderCode || `@${currentRider.username}`}
                </span>
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${
                    isSuspended
                      ? 'bg-red-500 text-white'
                      : isOnline
                      ? 'bg-[#36A84C] text-white ring-1 ring-white/40'
                      : 'bg-slate-600 text-slate-200'
                  }`}
                >
                  {isSuspended ? 'Suspended' : isOnline ? '● Online' : '○ Offline'}
                </span>
              </div>
              <p className="text-[11px] text-emerald-100 font-medium truncate">
                {currentRider.vehicleType} • {currentRider.vehicleBrandModel} ({currentRider.vehiclePlateNumber || 'N/A'}) • Zone: {currentRider.operatingZone}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <button
              type="button"
              onClick={handleToggleOnline}
              disabled={isSuspended}
              className={`px-3 py-1.5 rounded-xl font-black text-xs flex items-center gap-1.5 shadow-sm transition cursor-pointer disabled:opacity-50 ${
                isOnline
                  ? 'bg-[#F69B19] hover:bg-[#e0890f] text-white'
                  : 'bg-white text-slate-800 hover:bg-emerald-50'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>{isOnline ? 'Go Offline' : 'Go Online'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                if (onRiderLogout) onRiderLogout();
              }}
              className="px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-red-500/80 text-white font-bold text-xs flex items-center gap-1 transition cursor-pointer"
              title="Sign Out Rider"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>

            <button
              type="button"
              onClick={onBackToStore}
              className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white font-bold text-xs transition cursor-pointer"
            >
              Storefront
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-5 space-y-5">
        {/* Suspended Warning Banner */}
        {isSuspended && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs font-bold flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
            <div>
              <p className="font-black text-sm">Rider Account Temporarily Suspended</p>
              <p className="font-medium mt-0.5">
                ඔබේ ගිණුම Admin විසින් තාවකාලිකව අත්හිටුවා ඇත. නැවත සක්‍රිය කිරීමට Go Mart Admin සම්බන්ධ කරගන්න.
              </p>
            </div>
          </div>
        )}

        {/* Driver Quick Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-2xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase">New / Ready Pickup</span>
            <div className="text-xl font-black text-[#F69B19] mt-0.5">{availableOrders.length}</div>
            <span className="text-[10px] text-slate-500 font-medium">Available to accept</span>
          </div>

          <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-2xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase">On the Road</span>
            <div className="text-xl font-black text-purple-600 mt-0.5">{activeDeliveries.length}</div>
            <span className="text-[10px] text-slate-500 font-medium">Active deliveries</span>
          </div>

          <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-2xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase">My Completed</span>
            <div className="text-xl font-black text-[#36A84C] mt-0.5">{riderDeliveredCount}</div>
            <span className="text-[10px] text-slate-500 font-medium">Delivered orders</span>
          </div>

          <div className="bg-emerald-50/70 p-3.5 rounded-2xl border border-emerald-200 shadow-2xs">
            <span className="text-[10px] font-bold text-emerald-800 uppercase">Est. Fee Earnings</span>
            <div className="text-xl font-black text-[#15803D] mt-0.5">
              Rs. {riderFeeEarned.toLocaleString()}
            </div>
            <span className="text-[10px] text-emerald-700 font-medium">Base delivery fees</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-200 pb-2">
          <button
            onClick={() => setActiveTab('available')}
            className={`px-3.5 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
              activeTab === 'available'
                ? 'bg-[#F69B19] text-white shadow-md shadow-[#F69B19]/25'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            New / Pickup Ready ({availableOrders.length})
          </button>

          <button
            onClick={() => setActiveTab('active')}
            className={`px-3.5 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
              activeTab === 'active'
                ? 'bg-purple-600 text-white shadow-md'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            Active Route ({activeDeliveries.length})
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`px-3.5 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
              activeTab === 'history'
                ? 'bg-[#36A84C] text-white shadow-md shadow-[#36A84C]/25'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            Delivered ({deliveredOrders.length})
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={`px-3.5 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
              activeTab === 'profile'
                ? 'bg-slate-900 text-white shadow-md'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            My Rider ID & Docs
          </button>
        </div>

        {/* TAB 4: RIDER PROFILE, VEHICLE, DOCUMENTS & BANK DETAILS */}
        {activeTab === 'profile' ? (
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-5 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3.5">
                <div className="w-16 h-16 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                  {currentRider.profilePhoto ? (
                    <img src={currentRider.profilePhoto} alt={currentRider.fullName} className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-8 h-8 text-slate-400" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-black text-slate-900">{currentRider.fullName}</h2>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-[#15803D] flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" /> {currentRider.verificationStatus || 'Approved'}
                    </span>
                  </div>
                  <p className="text-slate-500 font-semibold">
                    @{currentRider.username} • ID: {currentRider.riderCode || 'N/A'} • Zone: {currentRider.operatingZone}
                  </p>
                  <p className="text-slate-600 mt-0.5">
                    Phone: <strong>{currentRider.phone}</strong> • Emergency: {currentRider.emergencyContactPhone || 'N/A'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200 px-3 py-2 rounded-2xl">
                <Award className="w-4 h-4 text-[#F69B19]" />
                <span className="font-black text-amber-900">Rating: {currentRider.rating || '5.0'} ★</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                <div className="font-black text-slate-900 flex items-center gap-1.5 text-sm">
                  <CreditCard className="w-4 h-4 text-[#36A84C]" />
                  <span>Identity & License</span>
                </div>
                <p><strong>NIC Number:</strong> {currentRider.nicNumber}</p>
                <p><strong>Driving License:</strong> {currentRider.licenseNumber || 'N/A'}</p>
                {currentRider.licenseExpiry && <p><strong>Expiry:</strong> {currentRider.licenseExpiry}</p>}
                <p><strong>Address:</strong> {currentRider.address}, {currentRider.city}</p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                <div className="font-black text-slate-900 flex items-center gap-1.5 text-sm">
                  <Bike className="w-4 h-4 text-[#F69B19]" />
                  <span>Vehicle Details</span>
                </div>
                <p><strong>Type:</strong> {currentRider.vehicleType}</p>
                <p><strong>Model:</strong> {currentRider.vehicleBrandModel}</p>
                <p><strong>Plate Number:</strong> <span className="font-mono font-bold">{currentRider.vehiclePlateNumber}</span></p>
                {currentRider.vehicleColor && <p><strong>Color:</strong> {currentRider.vehicleColor}</p>}
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                <div className="font-black text-slate-900 flex items-center gap-1.5 text-sm">
                  <Landmark className="w-4 h-4 text-[#36A84C]" />
                  <span>Bank Payout Info</span>
                </div>
                <p><strong>Bank:</strong> {currentRider.bankName || 'N/A'}</p>
                <p><strong>Branch:</strong> {currentRider.bankBranch || 'N/A'}</p>
                <p><strong>Holder:</strong> {currentRider.accountHolderName || currentRider.fullName}</p>
                <p><strong>Account No:</strong> <span className="font-mono font-bold">{currentRider.accountNumber || 'N/A'}</span></p>
              </div>
            </div>

            {/* Uploaded Verification Photos Preview */}
            <div>
              <h3 className="font-black text-slate-900 text-sm mb-2.5">Submitted Verification Photos</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'NIC Front', img: currentRider.nicFrontPhoto },
                  { label: 'NIC Back', img: currentRider.nicBackPhoto },
                  { label: 'Driving License', img: currentRider.licensePhoto },
                  { label: 'Vehicle Photo', img: currentRider.vehiclePhoto },
                ].map((docItem) => (
                  <div key={docItem.label} className="rounded-2xl border border-slate-200 bg-slate-50 p-2 text-center">
                    {docItem.img ? (
                      <img
                        src={docItem.img}
                        alt={docItem.label}
                        className="w-full h-24 object-cover rounded-xl mb-1.5 bg-white"
                      />
                    ) : (
                      <div className="w-full h-24 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 text-[10px] mb-1.5">
                        Not Uploaded
                      </div>
                    )}
                    <span className="font-bold text-slate-700 text-[11px]">{docItem.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* DELIVERIES LIST */
          <div className="space-y-4">
            {displayedOrders.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 text-slate-400">
                <Bike className="w-12 h-12 mx-auto mb-2 opacity-40 text-[#36A84C]" />
                <p className="font-bold text-sm text-slate-700">No deliveries in this section right now</p>
                <p className="text-xs text-slate-400 mt-1">
                  New customer orders placed from the storefront appear here in real-time.
                </p>
              </div>
            ) : (
              displayedOrders.map((order) => {
                const pickupMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${pickupLat},${pickupLng}`;
                const dropMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${order.location.lat},${order.location.lng}`;
                const fullRouteMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${pickupLat},${pickupLng}&destination=${order.location.lat},${order.location.lng}`;
                const isCOD = order.paymentMethod?.toLowerCase().includes('cash');
                const canAcceptOrDeliver = isOnline && !isSuspended;

                return (
                  <div
                    key={order.id}
                    className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition space-y-4"
                  >
                    {/* Order Top Strip */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-2.5">
                        <span className="font-black text-slate-900 text-base">{order.id}</span>
                        <span
                          className={`text-xs font-black px-2.5 py-0.5 rounded-full ${
                            order.orderStatus === 'Out for Delivery'
                              ? 'bg-purple-100 text-purple-800 animate-pulse'
                              : order.orderStatus === 'Packing'
                              ? 'bg-blue-100 text-blue-800'
                              : order.orderStatus === 'Pending'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {order.orderStatus}
                        </span>
                        {order.assignedRider?.name && (
                          <span className="text-[11px] font-bold text-slate-500">
                            • Rider: {order.assignedRider.name}
                          </span>
                        )}
                      </div>

                      <div
                        className={`px-2.5 py-1 rounded-xl text-xs font-bold ${
                          isCOD ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-900'
                        }`}
                      >
                        {isCOD ? `Collect Cash: Rs. ${order.grandTotal.toLocaleString()}` : 'Pre-paid Online (Rs. 0)'}
                      </div>
                    </div>

                    {/* Customer Information & One-Touch Call */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Customer & Phone
                        </span>
                        <div className="font-black text-slate-900 text-sm flex items-center gap-1.5">
                          <User className="w-4 h-4 text-[#36A84C]" />
                          <span>{order.customer.name}</span>
                        </div>
                        <div className="pt-1 flex flex-wrap gap-2">
                          <a
                            href={`tel:${order.customer.phone}`}
                            onClick={() => sound.playClick()}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#36A84C] text-white font-black text-xs shadow-xs hover:bg-[#2e9241]"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>Call: {order.customer.phone}</span>
                          </a>
                          {order.customer.altPhone && (
                            <a
                              href={`tel:${order.customer.altPhone}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-300"
                            >
                              <Phone className="w-3 h-3" />
                              <span>Alt: {order.customer.altPhone}</span>
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Doorstep Delivery Address
                        </span>
                        <div className="font-bold text-slate-900">
                          {order.location.houseNo ? `${order.location.houseNo}, ` : ''}
                          {order.location.formattedAddress}
                        </div>
                        {order.location.landmark && (
                          <div className="text-slate-600">
                            <strong>Landmark:</strong> {order.location.landmark}
                          </div>
                        )}
                        {order.location.notes && (
                          <div className="text-amber-800 font-semibold bg-amber-50 p-1.5 rounded-lg border border-amber-200">
                            <strong>Instructions:</strong> "{order.location.notes}"
                          </div>
                        )}
                      </div>
                    </div>

                    {/* PickMe-Style Pickup Location -> Drop Location Card */}
                    <div className="p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-200/80 space-y-2.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-black text-slate-800 flex items-center gap-1.5">
                          <Navigation className="w-3.5 h-3.5 text-[#36A84C]" />
                          Pickup ➡️ Drop Delivery Route
                        </span>
                        <a
                          href={fullRouteMapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] flex items-center gap-1.5 transition"
                        >
                          <Navigation className="w-3 h-3 text-[#F69B19]" />
                          <span>Full Route (Pickup → Drop)</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {/* Pickup Box */}
                        <div className="bg-white p-2.5 rounded-xl border border-emerald-200 flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="inline-flex items-center gap-1 text-[10px] font-black text-[#15803D] uppercase">
                              <Store className="w-3 h-3" /> 1. Pickup Location
                            </span>
                            <p className="font-bold text-slate-900 truncate">{storePickup?.name || DEFAULT_STORE_PICKUP.name}</p>
                            <p className="text-[11px] text-slate-500 line-clamp-2">
                              {storePickup?.formattedAddress || DEFAULT_STORE_PICKUP.formattedAddress}
                            </p>
                          </div>
                          <a
                            href={pickupMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0 px-2.5 py-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-[#15803D] font-black text-[10px] flex items-center gap-1"
                          >
                            <MapPin className="w-3 h-3" />
                            <span>Pickup Map</span>
                          </a>
                        </div>

                        {/* Drop Box */}
                        <div className="bg-white p-2.5 rounded-xl border border-amber-200 flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="inline-flex items-center gap-1 text-[10px] font-black text-[#d97706] uppercase">
                              <MapPin className="w-3 h-3" /> 2. Customer Drop
                            </span>
                            <p className="font-bold text-slate-900 truncate">{order.customer.name}</p>
                            <p className="text-[11px] text-slate-500 line-clamp-2">
                              {order.location.formattedAddress}
                            </p>
                          </div>
                          <a
                            href={dropMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0 px-2.5 py-1.5 rounded-lg bg-[#F69B19] hover:bg-[#e0890f] text-white font-black text-[10px] flex items-center gap-1"
                          >
                            <Navigation className="w-3 h-3" />
                            <span>Drop Nav</span>
                          </a>
                        </div>
                      </div>
                    </div>

                    {/* Customer Drop Map Preview */}
                    <div className="h-40 rounded-2xl overflow-hidden border border-slate-200">
                      <InteractiveMap
                        coords={order.location}
                        interactive={false}
                        height="100%"
                        showDeliveryRadius={true}
                      />
                    </div>

                    {/* Rider Status Action Buttons */}
                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <button
                        onClick={() => setSelectedInvoiceOrder(order)}
                        className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#36A84C]" />
                        <span>View Bill ({order.items?.length || 0} items)</span>
                      </button>

                      <div className="flex items-center gap-2">
                        {(order.orderStatus === 'Pending' || order.orderStatus === 'Packing') && (
                          <button
                            disabled={!canAcceptOrDeliver}
                            onClick={() => {
                              sound.playSuccessChime();
                              onUpdateOrderStatus(
                                order.id,
                                'Out for Delivery',
                                `Accepted & picked up by ${currentRider.fullName} (${currentRider.vehicleType} • ${currentRider.vehiclePlateNumber})`,
                                {
                                  username: currentRider.username,
                                  name: currentRider.fullName,
                                  phone: currentRider.phone,
                                  vehicleType: currentRider.vehicleType,
                                  vehiclePlateNumber: currentRider.vehiclePlateNumber,
                                }
                              );
                            }}
                            className="px-4 py-2 rounded-xl bg-[#F69B19] hover:bg-[#e0890f] text-white font-black text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            title={!isOnline ? 'Switch to Online mode first to accept orders' : ''}
                          >
                            <Bike className="w-4 h-4" />
                            <span>
                              {isOnline ? 'Accept & Start Delivery' : 'Go Online to Accept'}
                            </span>
                          </button>
                        )}

                        {order.orderStatus === 'Out for Delivery' && (
                          <button
                            disabled={isSuspended}
                            onClick={() => {
                              sound.playSuccessChime();
                              onUpdateOrderStatus(
                                order.id,
                                'Delivered',
                                `Delivered to doorstep by ${currentRider.fullName} (@${currentRider.username})`,
                                {
                                  username: currentRider.username,
                                  name: currentRider.fullName,
                                  phone: currentRider.phone,
                                  vehicleType: currentRider.vehicleType,
                                  vehiclePlateNumber: currentRider.vehiclePlateNumber,
                                }
                              );
                            }}
                            className="px-4 py-2 rounded-xl bg-[#36A84C] hover:bg-[#2e9241] text-white font-black text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Confirm Order Delivered ✓</span>
                          </button>
                        )}

                        {order.orderStatus === 'Delivered' && (
                          <span className="text-xs font-black text-[#36A84C] flex items-center gap-1 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
                            <Check className="w-3.5 h-3.5" />
                            <span>Delivered to Customer Doorstep</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Bill View Modal */}
      {selectedInvoiceOrder && (
        <DigitalInvoice
          order={selectedInvoiceOrder}
          onClose={() => setSelectedInvoiceOrder(null)}
        />
      )}
    </div>
  );
}
