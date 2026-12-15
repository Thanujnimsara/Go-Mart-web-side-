import React, { useState, useEffect, useMemo } from 'react';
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
  Volume2,
  VolumeX,
  BellRing,
  ShoppingBag,
  X,
  Clock,
  Compass,
  Home,
} from 'lucide-react';
import { sound } from '../services/sound';
import { DataStore, DEFAULT_STORE_PICKUP } from '../services/dataStore';
import InteractiveMap from './InteractiveMap';
import DigitalInvoice from './DigitalInvoice';
import RiderAuthPortal from './RiderAuthPortal';

// Haversine road estimate (km) between Pickup Shop and Customer Drop
function calcDistanceKm(lat1, lng1, lat2, lng2) {
  if (!lat1 || !lng1 || !lat2 || !lng2) return null;
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return (R * c).toFixed(1);
}

const UBER_STAGES = [
  { key: 'accepted_to_pickup', step: 1, label: 'Head to Shop', sinhala: 'කඩේට යන්න' },
  { key: 'arrived_at_shop', step: 2, label: 'At Shop / Pick Up', sinhala: 'භාණ්ඩ ගන්න' },
  { key: 'picked_up', step: 3, label: 'To Customer', sinhala: 'ගෙනයමින්' },
  { key: 'arrived_at_customer', step: 4, label: 'Handover & Done', sinhala: 'භාරදෙන්න' },
];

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
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [autoOpenMaps, setAutoOpenMaps] = useState(true);
  const [navAlertBanner, setNavAlertBanner] = useState(null);
  const [snoozedPingIds, setSnoozedPingIds] = useState([]);
  const [checkedOrderItems, setCheckedOrderItems] = useState({});
  const [handoverNotesMap, setHandoverNotesMap] = useState({});
  const [pingState, setPingState] = useState({ orderId: null, sec: 30 });

  // PickMe Driver Login & 4-Step KYC Registration stays untouched when not logged in
  const isSuspended = currentRider?.verificationStatus === 'Suspended';
  const isOnline = Boolean(currentRider?.isOnline) && !isSuspended;

  // Unaccepted incoming orders available for Uber-style live ping
  const availableOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          (o.orderStatus === 'Pending' || o.orderStatus === 'Packing') &&
          !o.assignedRider?.username
      ),
    [orders]
  );

  // Orders accepted by rider or currently in delivery
  const activeDeliveries = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.orderStatus === 'Out for Delivery' ||
          (o.orderStatus === 'Packing' && Boolean(o.assignedRider?.username))
      ),
    [orders]
  );

  const deliveredOrders = useMemo(
    () => orders.filter((o) => o.orderStatus === 'Delivered'),
    [orders]
  );

  // Top incoming order to display in Uber Eats Ping Overlay
  const incomingPingOrder = useMemo(() => {
    if (!currentRider || !isOnline || isSuspended) return null;
    return availableOrders.find(
      (o) =>
        !snoozedPingIds.includes(o.id) &&
        !(o.declinedByRiders || []).includes(currentRider.username)
    ) || null;
  }, [currentRider, isOnline, isSuspended, availableOrders, snoozedPingIds]);

  const incomingPingId = incomingPingOrder?.id || null;
  const pingCountdown = pingState.orderId === incomingPingId ? pingState.sec : 30;

  // Play Uber Eats repeating radar ping whenever a new incoming order is waiting
  useEffect(() => {
    if (incomingPingId && soundEnabled && isOnline && !isSuspended) {
      sound.startUberOrderRing(2400);
    } else {
      sound.stopUberOrderRing();
    }
    return () => {
      sound.stopUberOrderRing();
    };
  }, [incomingPingId, soundEnabled, isOnline, isSuspended]);

  // Visual 30s countdown bar inside Uber incoming ping popup
  useEffect(() => {
    if (!incomingPingId) return;
    const t = setInterval(() => {
      setPingState((prev) => {
        const cur = prev.orderId === incomingPingId ? prev.sec : 30;
        return { orderId: incomingPingId, sec: cur <= 1 ? 30 : cur - 1 };
      });
    }, 1000);
    return () => clearInterval(t);
  }, [incomingPingId]);

  if (!currentRider) {
    return (
      <RiderAuthPortal
        onAuthSuccess={onRiderAuthSuccess}
        onBackToStore={onBackToStore}
      />
    );
  }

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

  const getOrderPickup = (order) => ({
    name: order?.pickupLocation?.name || storePickup?.name || DEFAULT_STORE_PICKUP.name,
    formattedAddress:
      order?.pickupLocation?.formattedAddress ||
      storePickup?.formattedAddress ||
      DEFAULT_STORE_PICKUP.formattedAddress,
    lat: order?.pickupLocation?.lat || storePickup?.lat || DEFAULT_STORE_PICKUP.lat,
    lng: order?.pickupLocation?.lng || storePickup?.lng || DEFAULT_STORE_PICKUP.lng,
    phone: order?.pickupLocation?.phone || storePickup?.phone || DEFAULT_STORE_PICKUP.phone,
  });

  const getEffectiveStage = (order) => {
    if (order.orderStatus === 'Delivered') return 'completed';
    if (order.deliveryStage && order.deliveryStage !== 'new_ping') return order.deliveryStage;
    if (order.orderStatus === 'Out for Delivery') return 'picked_up';
    if (order.orderStatus === 'Packing' && order.assignedRider?.username) return 'accepted_to_pickup';
    return 'new_ping';
  };

  const riderSummary = {
    username: currentRider.username,
    name: currentRider.fullName,
    phone: currentRider.phone,
    vehicleType: currentRider.vehicleType,
    vehiclePlateNumber: currentRider.vehiclePlateNumber,
  };

  const launchGoogleMapsNavigation = (lat, lng, label) => {
    if (lat == null || lng == null || Number.isNaN(Number(lat)) || Number.isNaN(Number(lng))) return;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${Number(lat)},${Number(lng)}&travelmode=driving`;
    if (!autoOpenMaps) {
      setNavAlertBanner({ label, url, manualOnly: true });
      return;
    }
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    setNavAlertBanner({ label, url, blocked: !win });
  };

  const handleAcceptOrder = (order) => {
    const pickup = getOrderPickup(order);
    sound.stopUberOrderRing();
    sound.playSuccessChime();
    onUpdateOrderStatus(
      order.id,
      'Packing',
      `Accepted by ${currentRider.fullName} — heading to ${pickup.name}`,
      riderSummary,
      { deliveryStage: 'accepted_to_pickup' }
    );
    setActiveTab('active');
    launchGoogleMapsNavigation(pickup.lat, pickup.lng, `Route to Shop: ${pickup.name}`);
  };

  const handleDeclineOrder = (order) => {
    sound.stopUberOrderRing();
    sound.playClick();
    setSnoozedPingIds((prev) => [...prev, order.id]);
    const existingDeclined = Array.isArray(order.declinedByRiders) ? order.declinedByRiders : [];
    if (!existingDeclined.includes(currentRider.username)) {
      DataStore.updateOrderFields(order.id, {
        declinedByRiders: [...existingDeclined, currentRider.username],
      });
    }
  };

  const handleAdvanceUberStage = (order, nextStage) => {
    const pickup = getOrderPickup(order);
    if (nextStage === 'arrived_at_shop') {
      sound.playClick();
      onUpdateOrderStatus(
        order.id,
        'Packing',
        `${currentRider.fullName} arrived at ${pickup.name}`,
        riderSummary,
        { deliveryStage: 'arrived_at_shop' }
      );
    } else if (nextStage === 'picked_up') {
      sound.playSuccessChime();
      onUpdateOrderStatus(
        order.id,
        'Out for Delivery',
        `Picked up from ${pickup.name} by ${currentRider.fullName} (${currentRider.vehiclePlateNumber})`,
        riderSummary,
        { deliveryStage: 'picked_up' }
      );
      launchGoogleMapsNavigation(
        order.location?.lat,
        order.location?.lng,
        `Route to Customer: ${order.location?.deliveryLabel || order.customer?.name || order.id} (${order.location?.formattedAddress || ''})`
      );
    } else if (nextStage === 'arrived_at_customer') {
      sound.playClick();
      onUpdateOrderStatus(
        order.id,
        'Out for Delivery',
        `${currentRider.fullName} arrived at customer doorstep`,
        riderSummary,
        { deliveryStage: 'arrived_at_customer' }
      );
    } else if (nextStage === 'completed') {
      sound.playSuccessChime();
      const note = handoverNotesMap[order.id] || 'Handed directly to customer';
      onUpdateOrderStatus(
        order.id,
        'Delivered',
        `Delivered by ${currentRider.fullName} (${note})`,
        riderSummary,
        { deliveryStage: 'completed', handoverNote: note }
      );
      setActiveTab('history');
    }
  };

  const toggleItemChecked = (orderId, idx) => {
    sound.playClick();
    setCheckedOrderItems((prev) => {
      const orderMap = prev[orderId] || {};
      return {
        ...prev,
        [orderId]: {
          ...orderMap,
          [idx]: !orderMap[idx],
        },
      };
    });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16">
      {/* Top PickMe + Uber Partner Rider Bar */}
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

          <div className="flex items-center gap-2 self-end sm:self-center flex-wrap">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setAutoOpenMaps((prev) => !prev);
              }}
              className={`px-2.5 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1 transition cursor-pointer ${
                autoOpenMaps ? 'bg-sky-500 text-white hover:bg-sky-600' : 'bg-white/15 text-slate-200 hover:bg-white/25'
              }`}
              title="Automatically open Google Maps Directions on Accept Order & Picked Up"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{autoOpenMaps ? 'Auto-Maps ON' : 'Auto-Maps OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) sound.playUberDriverPing();
                else sound.stopUberOrderRing();
              }}
              className={`px-2.5 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1 transition cursor-pointer ${
                soundEnabled ? 'bg-white/20 text-white hover:bg-white/30' : 'bg-red-500/80 text-white'
              }`}
              title="Toggle Uber-style Order Alert Sound"
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{soundEnabled ? 'Ping ON' : 'Muted'}</span>
            </button>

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
                sound.stopUberOrderRing();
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

      {/* UBER EATS / UBER DRIVER LIVE INCOMING ORDER PING MODAL */}
      {incomingPingOrder && (() => {
        const pickup = getOrderPickup(incomingPingOrder);
        const distKm = calcDistanceKm(
          pickup.lat,
          pickup.lng,
          incomingPingOrder.location?.lat,
          incomingPingOrder.location?.lng
        );
        const isCOD = incomingPingOrder.paymentMethod?.toLowerCase().includes('cash');

        return (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in">
            <div className="w-full max-w-md bg-slate-900 text-white rounded-3xl shadow-2xl border border-emerald-500/40 overflow-hidden">
              {/* Top Pulsing Uber Ping Strip */}
              <div className="bg-gradient-to-r from-[#36A84C] to-[#15803D] px-5 py-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center animate-bounce">
                    <BellRing className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-wider text-emerald-100">
                      Uber-Style Delivery Request
                    </div>
                    <h2 className="text-base font-black leading-tight">
                      New Order • {incomingPingOrder.id}
                    </h2>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-slate-950/40 font-mono font-black text-xs flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[#F69B19]" /> {pingCountdown}s
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSoundEnabled(false);
                      sound.stopUberOrderRing();
                    }}
                    className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                    title="Mute Alert Sound"
                  >
                    {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Countdown Bar */}
              <div className="h-1.5 w-full bg-slate-800">
                <div
                  className="h-full bg-[#F69B19] transition-all duration-1000"
                  style={{ width: `${(pingCountdown / 30) * 100}%` }}
                />
              </div>

              <div className="p-5 space-y-4">
                {/* Payout & Trip Summary Badges */}
                <div className="flex items-center justify-between gap-2 bg-slate-800/80 p-3.5 rounded-2xl border border-slate-700">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Delivery Fee</span>
                    <div className="text-2xl font-black text-[#7DC242]">
                      Rs. {(Number(incomingPingOrder.deliveryFee) || 250).toLocaleString()}
                    </div>
                    <span className="text-[11px] text-slate-300">
                      {incomingPingOrder.items?.length || 0} grocery items • Total Rs. {incomingPingOrder.grandTotal?.toLocaleString()}
                    </span>
                  </div>

                  <div className="text-right space-y-1">
                    {distKm && (
                      <div className="inline-block px-2.5 py-1 rounded-xl bg-slate-700 text-white font-black text-xs">
                        {distKm} km route
                      </div>
                    )}
                    <div
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        isCOD ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {isCOD ? 'Cash on Delivery' : 'Pre-paid Online'}
                    </div>
                  </div>
                </div>

                {/* Pickup Shop -> Customer Drop Route */}
                <div className="bg-slate-800/60 p-4 rounded-2xl border border-slate-700 space-y-3">
                  {/* Pickup Shop */}
                  <div className="flex items-start gap-3">
                    <div className="flex flex-col items-center pt-1">
                      <span className="w-3.5 h-3.5 rounded-full bg-[#36A84C] ring-4 ring-[#36A84C]/30" />
                      <span className="w-0.5 h-8 bg-slate-600 my-1" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] font-black text-[#7DC242] uppercase tracking-wider">
                        1. PICKUP SHOP (භාණ්ඩ ලබාගන්නා ස්ථානය)
                      </span>
                      <p className="font-black text-white text-sm truncate">{pickup.name}</p>
                      <p className="text-xs text-slate-300 line-clamp-2">{pickup.formattedAddress}</p>
                    </div>
                  </div>

                  {/* Customer Drop */}
                  <div className="flex items-start gap-3">
                    <div className="pt-1">
                      <span className="w-3.5 h-3.5 rounded-full bg-[#F69B19] ring-4 ring-[#F69B19]/30 block" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <span className="text-[10px] font-black text-[#F69B19] uppercase tracking-wider">
                        2. DROP-OFF CUSTOMER ({incomingPingOrder.location?.deliveryLabel || 'භාරදෙන ස්ථානය'})
                      </span>
                      <p className="font-black text-white text-sm truncate">
                        {incomingPingOrder.customer?.name} ({incomingPingOrder.location?.city || 'Colombo'})
                      </p>
                      <p className="text-xs text-slate-300 line-clamp-2">
                        {incomingPingOrder.location?.formattedAddress}
                      </p>
                      {incomingPingOrder.customerLiveLocation?.lat && (
                        <p className="text-[11px] text-sky-300 font-semibold line-clamp-2 pt-0.5">
                          📱 Customer Live GPS: {incomingPingOrder.customerLiveLocation.formattedAddress}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Accept / Decline Buttons */}
                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleDeclineOrder(incomingPingOrder)}
                    className="col-span-1 py-3.5 px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs flex items-center justify-center gap-1 border border-slate-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    <span>Skip</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAcceptOrder(incomingPingOrder)}
                    className="col-span-2 py-3.5 px-4 rounded-2xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white font-black text-sm shadow-lg shadow-[#36A84C]/30 flex items-center justify-center gap-2 cursor-pointer animate-pulse"
                  >
                    <Bike className="w-5 h-5" />
                    <span>ACCEPT ORDER (භාරගන්න)</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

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
            <span className="text-[10px] font-bold text-slate-400 uppercase">New Requests</span>
            <div className="text-xl font-black text-[#F69B19] mt-0.5">{availableOrders.length}</div>
            <span className="text-[10px] text-slate-500 font-medium">Available to accept</span>
          </div>

          <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-2xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Active Trips</span>
            <div className="text-xl font-black text-purple-600 mt-0.5">{activeDeliveries.length}</div>
            <span className="text-[10px] text-slate-500 font-medium">Pickup / On Road</span>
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

        {/* Active Google Maps Navigation Prompt Banner */}
        {navAlertBanner && (
          <div className="p-3.5 rounded-2xl bg-sky-950 text-white border border-sky-700 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
            <div className="flex items-start gap-2.5 min-w-0">
              <Navigation className="w-4 h-4 text-sky-400 shrink-0 mt-0.5 animate-pulse" />
              <div className="min-w-0">
                <div className="font-black text-sky-200">
                  {navAlertBanner.blocked
                    ? 'Popup blocked by browser — tap Open Google Maps below:'
                    : navAlertBanner.manualOnly
                    ? 'Navigation Ready (Auto-Maps OFF):'
                    : 'Google Maps Directions Opened:'}
                </div>
                <div className="text-white font-semibold truncate">{navAlertBanner.label}</div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              <a
                href={navAlertBanner.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white font-black flex items-center gap-1.5 shadow-sm"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Open Google Maps</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <button
                type="button"
                onClick={() => setNavAlertBanner(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 cursor-pointer"
                aria-label="Dismiss navigation alert"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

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
            Incoming Requests ({availableOrders.length})
          </button>

          <button
            onClick={() => setActiveTab('active')}
            className={`px-3.5 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
              activeTab === 'active'
                ? 'bg-purple-600 text-white shadow-md'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            Active Trip ({activeDeliveries.length})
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

        {/* TAB 4: PICKME-STYLE RIDER PROFILE, VEHICLE, DOCUMENTS & BANK DETAILS */}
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
          /* DELIVERIES LIST WITH FULL UBER EATS STAGE LIFECYCLE */
          <div className="space-y-4">
            {displayedOrders.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 text-slate-400">
                <Bike className="w-12 h-12 mx-auto mb-2 opacity-40 text-[#36A84C]" />
                <p className="font-bold text-sm text-slate-700">No deliveries in this section right now</p>
                <p className="text-xs text-slate-400 mt-1">
                  New customer orders from shops appear here in real-time with Uber-style alert ping.
                </p>
              </div>
            ) : (
              displayedOrders.map((order) => {
                const pickup = getOrderPickup(order);
                const stage = getEffectiveStage(order);
                const distKm = calcDistanceKm(pickup.lat, pickup.lng, order.location?.lat, order.location?.lng);
                const pickupMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${pickup.lat},${pickup.lng}&travelmode=driving`;
                const dropMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${order.location.lat},${order.location.lng}&travelmode=driving`;
                const fullRouteMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${pickup.lat},${pickup.lng}&destination=${order.location.lat},${order.location.lng}&travelmode=driving`;
                const isCOD = order.paymentMethod?.toLowerCase().includes('cash');
                const canAct = isOnline && !isSuspended;
                const currentStageObj = UBER_STAGES.find((s) => s.key === stage);
                const activeStepNum = stage === 'completed' ? 5 : currentStageObj?.step || 0;

                return (
                  <div
                    key={order.id}
                    className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition space-y-4"
                  >
                    {/* Order Top Strip */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-black text-slate-900 text-base">{order.id}</span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-black px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#15803D]">
                          <Store className="w-3 h-3" /> {pickup.name}
                        </span>
                        {distKm && (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            {distKm} km
                          </span>
                        )}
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
                      </div>

                      <div
                        className={`px-2.5 py-1 rounded-xl text-xs font-bold ${
                          isCOD ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-900'
                        }`}
                      >
                        {isCOD ? `Collect Cash: Rs. ${order.grandTotal.toLocaleString()}` : 'Pre-paid Online (Rs. 0)'}
                      </div>
                    </div>

                    {/* Uber Eats 4-Stage Trip Progress Stepper (shown once accepted) */}
                    {activeStepNum >= 1 && activeStepNum <= 4 && (
                      <div className="bg-slate-900 text-white p-3.5 rounded-2xl space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="text-[#7DC242]">ACTIVE TRIP PROGRESS (Uber Eats Flow)</span>
                          <span className="text-amber-300">Step {activeStepNum} of 4</span>
                        </div>
                        <div className="grid grid-cols-4 gap-1.5">
                          {UBER_STAGES.map((st) => {
                            const done = activeStepNum > st.step;
                            const curr = activeStepNum === st.step;
                            return (
                              <div
                                key={st.key}
                                className={`p-2 rounded-xl text-center border text-[10px] ${
                                  curr
                                    ? 'bg-[#36A84C] border-[#7DC242] text-white font-black'
                                    : done
                                    ? 'bg-emerald-950/60 border-emerald-700 text-emerald-300 font-bold'
                                    : 'bg-slate-800 border-slate-700 text-slate-400'
                                }`}
                              >
                                <div>{done ? '✓ ' : `${st.step}. `}{st.label}</div>
                                <div className="text-[9px] opacity-80">{st.sinhala}</div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Pickup Shop -> Customer Drop Route Card */}
                    <div className="p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-200/80 space-y-2.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-black text-slate-800 flex items-center gap-1.5">
                          <Navigation className="w-3.5 h-3.5 text-[#36A84C]" />
                          Pickup Shop ➡️ Drop-off Location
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
                        <div className="bg-white p-3 rounded-xl border border-emerald-200 flex items-start justify-between gap-2">
                          <div className="min-w-0 space-y-0.5">
                            <span className="inline-flex items-center gap-1 text-[10px] font-black text-[#15803D] uppercase">
                              <Store className="w-3 h-3" /> 1. Pickup Shop
                            </span>
                            <p className="font-black text-slate-900 truncate">{pickup.name}</p>
                            <p className="text-[11px] text-slate-500 line-clamp-2">{pickup.formattedAddress}</p>
                            {pickup.phone && (
                              <a
                                href={`tel:${pickup.phone}`}
                                className="inline-flex items-center gap-1 text-[10px] font-bold text-[#15803D] hover:underline pt-0.5"
                              >
                                <Phone className="w-2.5 h-2.5" /> Call Shop: {pickup.phone}
                              </a>
                            )}
                          </div>
                          <a
                            href={pickupMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0 px-2.5 py-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-[#15803D] font-black text-[10px] flex items-center gap-1"
                          >
                            <MapPin className="w-3 h-3" />
                            <span>Shop Map</span>
                          </a>
                        </div>

                        {/* Drop Box */}
                        <div className="bg-white p-3 rounded-xl border border-amber-200 flex items-start justify-between gap-2">
                          <div className="min-w-0 space-y-0.5">
                            <span className="inline-flex items-center gap-1 text-[10px] font-black text-[#d97706] uppercase">
                              <Home className="w-3 h-3" /> 2. Drop To ({order.location?.deliveryLabel || 'Delivery Pin'})
                            </span>
                            <p className="font-black text-slate-900 truncate">{order.customer.name}</p>
                            <p className="text-[11px] text-slate-500 line-clamp-2">
                              {order.location.houseNo ? `${order.location.houseNo}, ` : ''}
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

                    {/* Customer Contact, Current Live Location & Doorstep Instructions */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                      <div className="space-y-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Customer & One-Touch Call
                        </span>
                        <div className="font-black text-slate-900 text-sm flex items-center gap-1.5">
                          <User className="w-4 h-4 text-[#36A84C]" />
                          <span>{order.customer.name}</span>
                        </div>
                        <div className="pt-0.5 flex flex-wrap gap-2">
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
                        {order.customerLiveLocation?.lat && (
                          <div className="mt-1 bg-sky-50 border border-sky-200 rounded-xl p-2 space-y-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-black text-sky-900 uppercase flex items-center gap-1">
                                <Compass className="w-3 h-3 text-sky-600" />
                                Customer Current GPS
                              </span>
                              <a
                                href={`https://www.google.com/maps?q=${order.customerLiveLocation.lat},${order.customerLiveLocation.lng}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-700 hover:underline"
                              >
                                <span>Map</span>
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            </div>
                            <p className="text-[11px] font-semibold text-sky-950 line-clamp-2">
                              {order.customerLiveLocation.formattedAddress}
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Landmark & Instructions
                        </span>
                        {order.location.landmark && (
                          <div className="text-slate-700">
                            <strong>Landmark:</strong> {order.location.landmark}
                          </div>
                        )}
                        {order.location.notes && (
                          <div className="text-amber-800 font-semibold bg-amber-50 p-1.5 rounded-lg border border-amber-200">
                            <strong>Notes:</strong> "{order.location.notes}"
                          </div>
                        )}
                      </div>
                    </div>

                    {/* STAGE 2: UBER EATS COUNTER PICKUP VERIFICATION CHECKLIST */}
                    {(stage === 'accepted_to_pickup' || stage === 'arrived_at_shop') && (
                      <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-black text-blue-950 flex items-center gap-1.5">
                            <ShoppingBag className="w-4 h-4 text-blue-600" />
                            Shop Pickup Order Checklist ({order.items?.length || 0} items) — Show ID: {order.id}
                          </span>
                          <span className="text-[10px] font-bold text-blue-700">Tap items to verify</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {order.items?.map((item, idx) => {
                            const isChecked = Boolean(checkedOrderItems[order.id]?.[idx]);
                            return (
                              <button
                                key={`${item.id}-${idx}`}
                                type="button"
                                onClick={() => toggleItemChecked(order.id, idx)}
                                className={`p-2 rounded-xl border text-left flex items-center gap-2 transition cursor-pointer ${
                                  isChecked
                                    ? 'bg-emerald-50 border-[#36A84C] text-[#15803D] line-through'
                                    : 'bg-white border-blue-100 text-slate-800 hover:bg-blue-50'
                                }`}
                              >
                                <span
                                  className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                                    isChecked ? 'bg-[#36A84C] border-[#36A84C] text-white' : 'border-slate-300'
                                  }`}
                                >
                                  {isChecked && <Check className="w-3 h-3" />}
                                </span>
                                <span className="font-bold truncate">
                                  {item.quantity}x {item.name}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* STAGE 4: HANDOVER NOTE BEFORE FINAL COMPLETION */}
                    {stage === 'arrived_at_customer' && (
                      <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 space-y-2 text-xs">
                        <div className="font-black text-amber-950 flex items-center justify-between flex-wrap gap-2">
                          <span>Doorstep Handover Confirmation (භාරදීම තහවුරු කරන්න)</span>
                          <span className="px-2.5 py-0.5 rounded-full bg-white border border-amber-300 text-amber-900">
                            {isCOD ? `Collect Cash: Rs. ${order.grandTotal.toLocaleString()}` : 'Pre-paid: Collect Rs. 0'}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            'Handed directly to customer',
                            'Left at gate / security',
                            'Handed to family member',
                          ].map((preset) => {
                            const selected = (handoverNotesMap[order.id] || 'Handed directly to customer') === preset;
                            return (
                              <button
                                key={preset}
                                type="button"
                                onClick={() =>
                                  setHandoverNotesMap((prev) => ({ ...prev, [order.id]: preset }))
                                }
                                className={`px-2.5 py-1 rounded-xl font-bold text-[11px] border cursor-pointer transition ${
                                  selected
                                    ? 'bg-[#36A84C] text-white border-[#36A84C]'
                                    : 'bg-white text-slate-700 border-amber-200 hover:bg-amber-100'
                                }`}
                              >
                                {preset}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Customer Drop Map Preview */}
                    <div className="h-40 rounded-2xl overflow-hidden border border-slate-200">
                      <InteractiveMap
                        coords={order.location}
                        interactive={false}
                        height="100%"
                        showDeliveryRadius={true}
                      />
                    </div>

                    {/* Uber Eats Step-by-Step Rider Action Footer */}
                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <button
                        onClick={() => setSelectedInvoiceOrder(order)}
                        className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#36A84C]" />
                        <span>View Bill ({order.items?.length || 0} items)</span>
                      </button>

                      <div className="flex items-center gap-2 flex-wrap">
                        {stage === 'new_ping' && (
                          <button
                            disabled={!canAct}
                            onClick={() => handleAcceptOrder(order)}
                            className="px-4 py-2.5 rounded-xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white font-black text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer disabled:opacity-50"
                          >
                            <Bike className="w-4 h-4" />
                            <span>{isOnline ? 'Accept Order (භාරගන්න)' : 'Go Online to Accept'}</span>
                          </button>
                        )}

                        {stage === 'accepted_to_pickup' && (
                          <button
                            disabled={!canAct}
                            onClick={() => handleAdvanceUberStage(order, 'arrived_at_shop')}
                            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer disabled:opacity-50"
                          >
                            <Store className="w-4 h-4" />
                            <span>1. Arrived at Shop (කඩේට ආවා)</span>
                          </button>
                        )}

                        {stage === 'arrived_at_shop' && (
                          <button
                            disabled={!canAct}
                            onClick={() => handleAdvanceUberStage(order, 'picked_up')}
                            className="px-4 py-2.5 rounded-xl bg-[#F69B19] hover:bg-[#e0890f] text-white font-black text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer disabled:opacity-50"
                          >
                            <ShoppingBag className="w-4 h-4" />
                            <span>2. Picked Up & Start Delivery</span>
                          </button>
                        )}

                        {stage === 'picked_up' && (
                          <button
                            disabled={!canAct}
                            onClick={() => handleAdvanceUberStage(order, 'arrived_at_customer')}
                            className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-black text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer disabled:opacity-50"
                          >
                            <MapPin className="w-4 h-4" />
                            <span>3. Arrived at Customer (ළඟට ආවා)</span>
                          </button>
                        )}

                        {stage === 'arrived_at_customer' && (
                          <button
                            disabled={isSuspended}
                            onClick={() => handleAdvanceUberStage(order, 'completed')}
                            className="px-5 py-2.5 rounded-xl bg-[#36A84C] hover:bg-[#2e9241] text-white font-black text-xs flex items-center gap-1.5 shadow-lg transition cursor-pointer disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>4. Complete Delivery ✓ (අවසන් කරන්න)</span>
                          </button>
                        )}

                        {stage === 'completed' && (
                          <span className="text-xs font-black text-[#36A84C] flex items-center gap-1 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
                            <Check className="w-3.5 h-3.5" />
                            <span>Delivery Completed ✓</span>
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
