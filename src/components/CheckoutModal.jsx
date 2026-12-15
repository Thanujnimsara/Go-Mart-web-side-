import React, { useState, useEffect, useCallback } from 'react';
import { 
  X, 
  MapPin, 
  Phone, 
  User, 
  CreditCard, 
  Banknote, 
  Building2, 
  Upload, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldCheck, 
  Truck,
  ArrowRight,
  FileText,
  Navigation,
  Compass,
  Home,
  Search
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { sound } from '../services/sound';
import InteractiveMap from './InteractiveMap';
import {
  getLiveBrowserLocation,
  reverseGeocode,
  searchSriLankaPlaces,
  DEFAULT_SRI_LANKA_COORDS,
} from '../services/geocode';

export default function CheckoutModal({
  isOpen,
  onClose,
  cart = [],
  currentLocation,
  currentUser,
  onOrderSuccess,
  onOpenLocationModal,
  onOpenAuthModal,
}) {
  const [customerInfo, setCustomerInfo] = useState({
    username: currentUser?.username || '',
    name: currentUser?.name || '',
    phone: currentUser?.phone || '',
    altPhone: currentUser?.altPhone || '',
    email: currentUser?.email || '',
    houseNo: currentUser?.houseNo || currentLocation?.houseNo || '',
    streetAddress: currentUser?.streetAddress || '',
    city: currentUser?.city || currentLocation?.city || '',
    landmark: currentUser?.landmark || currentLocation?.landmark || '',
    deliveryNotes: currentUser?.deliveryNotes || currentLocation?.deliveryNotes || '',
  });

  const [deliveryMode, setDeliveryMode] = useState('current'); // 'current' | 'custom'
  const [liveCustomerLoc, setLiveCustomerLoc] = useState(null);
  const [liveGpsStatus, setLiveGpsStatus] = useState('idle'); // 'idle' | 'detecting' | 'ready' | 'error'

  const [customAddressLabel, setCustomAddressLabel] = useState('Home');
  const [customCoords, setCustomCoords] = useState(
    currentLocation?.coords || { lat: DEFAULT_SRI_LANKA_COORDS.lat, lng: DEFAULT_SRI_LANKA_COORDS.lng }
  );
  const [customPinMoved, setCustomPinMoved] = useState(false);
  const [customFormattedAddress, setCustomFormattedAddress] = useState('');
  const [customCity, setCustomCity] = useState('');
  const [placeQuery, setPlaceQuery] = useState('');
  const [placeResults, setPlaceResults] = useState([]);
  const [searchingPlace, setSearchingPlace] = useState(false);

  const detectFreshCustomerGPS = useCallback(async () => {
    setLiveGpsStatus('detecting');
    try {
      const pos = await getLiveBrowserLocation();
      const geo = await reverseGeocode(pos.lat, pos.lng);
      setLiveCustomerLoc({
        lat: pos.lat,
        lng: pos.lng,
        formattedAddress: geo.formattedAddress,
        city: geo.city || 'Colombo',
        detectedAt: new Date().toISOString(),
        source: 'device-gps',
      });
      setLiveGpsStatus('ready');
    } catch {
      if (currentLocation?.coords) {
        setLiveCustomerLoc({
          lat: currentLocation.coords.lat,
          lng: currentLocation.coords.lng,
          formattedAddress: currentLocation.formattedAddress || 'Pinned Customer Location',
          city: currentLocation.city || 'Colombo',
          detectedAt: new Date().toISOString(),
          source: 'initial-pin',
        });
        setLiveGpsStatus('ready');
      } else {
        setLiveGpsStatus('error');
      }
    }
  }, [currentLocation]);

  useEffect(() => {
    if (isOpen) {
      setCustomerInfo({
        username: currentUser?.username || '',
        name: currentUser?.name || '',
        phone: currentUser?.phone || '',
        altPhone: currentUser?.altPhone || '',
        email: currentUser?.email || '',
        houseNo: currentLocation?.houseNo || currentUser?.houseNo || '',
        streetAddress: currentUser?.streetAddress || '',
        city: currentLocation?.city || currentUser?.city || '',
        landmark: currentLocation?.landmark || currentUser?.landmark || '',
        deliveryNotes: currentLocation?.deliveryNotes || currentUser?.deliveryNotes || '',
      });
      if (currentLocation?.coords) {
        setCustomCoords(currentLocation.coords);
        setLiveCustomerLoc((prev) =>
          prev || {
            lat: currentLocation.coords.lat,
            lng: currentLocation.coords.lng,
            formattedAddress: currentLocation.formattedAddress || 'Pinned Location',
            city: currentLocation.city || 'Colombo',
            detectedAt: new Date().toISOString(),
            source: 'initial-pin',
          }
        );
      }
      detectFreshCustomerGPS();
    }
  }, [isOpen, currentUser, currentLocation, detectFreshCustomerGPS]);

  const [paymentMethod, setPaymentMethod] = useState('cod'); // 'cod' or 'bank'
  const [bankSlipUploaded, setBankSlipUploaded] = useState(false);
  const [slipFileName, setSlipFileName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (!isOpen) return null;

  const originalSubtotal = cart.reduce((sum, item) => sum + (item.originalPrice || item.price) * item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalDiscount = Math.max(0, originalSubtotal - subtotal);
  const deliveryFee = subtotal >= 3500 ? 0 : 250;
  const grandTotal = subtotal + deliveryFee;

  const currentBaseCoords = liveCustomerLoc?.lat
    ? { lat: liveCustomerLoc.lat, lng: liveCustomerLoc.lng }
    : currentLocation?.coords;
  const hasCurrentLocation = Boolean(currentBaseCoords);
  const hasLocation =
    deliveryMode === 'current'
      ? hasCurrentLocation
      : Boolean(customFormattedAddress.trim() || customPinMoved);

  const handleSearchCustomPlace = async (e) => {
    e?.preventDefault();
    if (!placeQuery.trim()) return;
    sound.playClick();
    setSearchingPlace(true);
    const hits = await searchSriLankaPlaces(placeQuery);
    setPlaceResults(hits);
    setSearchingPlace(false);
    if (hits.length === 1) {
      handleSelectCustomPlace(hits[0]);
    }
  };

  const handleSelectCustomPlace = (place) => {
    sound.playClick();
    setCustomCoords({ lat: place.lat, lng: place.lng });
    setCustomPinMoved(true);
    setCustomFormattedAddress(place.shortName || place.name);
    setCustomCity(place.city || customCity || 'Colombo');
    setPlaceResults([]);
  };

  const handleCustomMapCoordsChange = async (newCoords) => {
    setCustomCoords(newCoords);
    setCustomPinMoved(true);
    try {
      const geo = await reverseGeocode(newCoords.lat, newCoords.lng);
      setCustomFormattedAddress(geo.formattedAddress);
      setCustomCity(geo.city || 'Colombo');
    } catch (e) {}
  };

  const handlePlaceOrder = async () => {
    if (deliveryMode === 'current' && !hasCurrentLocation) {
      setErrorMessage('Cannot proceed: Live GPS coordinates are mandatory to ensure accurate delivery.');
      return;
    }

    if (deliveryMode === 'custom' && !customFormattedAddress.trim() && !customPinMoved) {
      setErrorMessage('Please search, pin on the map, or enter the delivery destination address (e.g., your Home address).');
      return;
    }

    if (!customerInfo.name.trim() || !customerInfo.phone.trim()) {
      setErrorMessage('Please provide your full name and contact phone number.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    let resolvedCustomCoords = customCoords;
    let resolvedCustomAddress = customFormattedAddress.trim();
    let resolvedCustomCity = customCity.trim();

    if (deliveryMode === 'custom' && !customPinMoved && (resolvedCustomAddress || placeQuery.trim())) {
      try {
        const hits = await searchSriLankaPlaces(resolvedCustomAddress || placeQuery.trim());
        if (hits.length > 0) {
          resolvedCustomCoords = { lat: hits[0].lat, lng: hits[0].lng };
          resolvedCustomAddress = resolvedCustomAddress || hits[0].shortName || hits[0].name;
          resolvedCustomCity = resolvedCustomCity || hits[0].city || 'Colombo';
        }
      } catch (e) {}
    }

    const activeCustomerLive = liveCustomerLoc
      ? liveCustomerLoc
      : currentLocation?.coords
      ? {
          lat: currentLocation.coords.lat,
          lng: currentLocation.coords.lng,
          formattedAddress: currentLocation.formattedAddress || 'Pinned Customer Location',
          city: currentLocation.city || 'Colombo',
          detectedAt: new Date().toISOString(),
          source: 'initial-pin',
        }
      : null;

    const finalDeliveryLocation =
      deliveryMode === 'custom'
        ? {
            lat: resolvedCustomCoords?.lat || DEFAULT_SRI_LANKA_COORDS.lat,
            lng: resolvedCustomCoords?.lng || DEFAULT_SRI_LANKA_COORDS.lng,
            formattedAddress:
              resolvedCustomAddress ||
              [customerInfo.houseNo, customerInfo.streetAddress, resolvedCustomCity].filter(Boolean).join(', ') ||
              'Custom Delivery Location',
            streetAddress: customerInfo.streetAddress,
            houseNo: customerInfo.houseNo,
            landmark: customerInfo.landmark,
            notes: customerInfo.deliveryNotes,
            city: resolvedCustomCity || customerInfo.city || 'Colombo',
            deliveryMode: 'custom',
            deliveryLabel: customAddressLabel || 'Custom Address',
          }
        : {
            lat: currentLocation?.coords?.lat || activeCustomerLive.lat,
            lng: currentLocation?.coords?.lng || activeCustomerLive.lng,
            formattedAddress:
              currentLocation?.formattedAddress ||
              activeCustomerLive?.formattedAddress ||
              [customerInfo.houseNo, customerInfo.streetAddress, customerInfo.city].filter(Boolean).join(', '),
            streetAddress: customerInfo.streetAddress,
            houseNo: customerInfo.houseNo,
            landmark: customerInfo.landmark,
            notes: customerInfo.deliveryNotes,
            city: customerInfo.city || currentLocation?.city || activeCustomerLive?.city || 'Colombo',
            deliveryMode: 'current',
            deliveryLabel: 'Current Location',
          };

    setTimeout(() => {
      try {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#36A84C', '#7DC242', '#F69B19', '#FFFFFF'],
        });
      } catch (e) {}

      const orderPayload = {
        customer: {
          username: customerInfo.username || currentUser?.username || '',
          name: customerInfo.name,
          phone: customerInfo.phone,
          altPhone: customerInfo.altPhone,
          email: customerInfo.email,
        },
        location: finalDeliveryLocation,
        customerLiveLocation: activeCustomerLive,
        hasDifferentDeliveryAddress: deliveryMode === 'custom',
        items: cart.map((item) => ({
          id: item.id,
          name: item.name,
          sinhalaName: item.sinhalaName || '',
          price: item.price,
          originalPrice: item.originalPrice || item.price,
          discountPercent: Number(item.discountPercent) || 0,
          unit: item.unit,
          quantity: item.quantity,
          image: item.image,
        })),
        subtotal: originalSubtotal,
        deliveryFee,
        discount: totalDiscount,
        grandTotal,
        paymentMethod: paymentMethod === 'cod' ? 'Cash on Delivery (COD)' : 'Bank Transfer / Card',
        paymentStatus: paymentMethod === 'cod' ? 'Pending (Pay on Delivery)' : bankSlipUploaded ? 'Slip Attached (Pending Review)' : 'Paid Online',
      };

      setIsSubmitting(false);
      onOrderSuccess(orderPayload);
    }, 600);
  };

  const handleSimulateSlipUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSlipFileName(file.name);
      setBankSlipUploaded(true);
      sound.playClick();
    } else {
      setSlipFileName('bank_deposit_slip.jpg');
      setBankSlipUploaded(true);
      sound.playClick();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100 flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-[#36A84C] to-[#7DC242] text-white p-4 sm:p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center font-bold text-white shadow-inner">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded-full">
                Final Step
              </span>
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">Express Checkout & Delivery</h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/20 text-white/80 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 text-slate-700">
          
          {/* Error Banner */}
          {errorMessage && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-3.5 flex gap-2.5 items-start text-xs text-red-800">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Checkout Notice</p>
                <p>{errorMessage}</p>
              </div>
            </div>
          )}

          {/* 1. Customer Current GPS & Delivery Destination Selector */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-3.5">
            {/* Customer's Current Location Banner (Shared with Admin & Rider) */}
            <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-black text-sky-900 flex items-center gap-1.5 uppercase tracking-wide">
                  <Compass className="w-3.5 h-3.5 text-sky-600 animate-pulse" />
                  Your Current Location (ඔබ දැනට සිටින ස්ථානය)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    detectFreshCustomerGPS();
                  }}
                  disabled={liveGpsStatus === 'detecting'}
                  className="text-[10px] font-bold px-2 py-1 rounded-lg bg-white border border-sky-200 text-sky-700 hover:bg-sky-100 cursor-pointer disabled:opacity-60"
                >
                  {liveGpsStatus === 'detecting' ? 'Detecting...' : 'Refresh Live GPS'}
                </button>
              </div>
              {liveCustomerLoc ? (
                <div className="text-xs text-slate-700 space-y-0.5">
                  <p className="font-bold text-slate-900">{liveCustomerLoc.formattedAddress}</p>
                  <p className="text-[10px] font-mono text-sky-800">
                    Live GPS: {liveCustomerLoc.lat.toFixed(5)}, {liveCustomerLoc.lng.toFixed(5)} • Shared with Go Mart so we know where you are ordering from.
                  </p>
                </div>
              ) : (
                <p className="text-[11px] text-amber-800">
                  {liveGpsStatus === 'detecting'
                    ? 'Acquiring your current GPS location...'
                    : 'Live GPS not detected yet. Click "Refresh Live GPS" or set pin below.'}
                </p>
              )}
            </div>

            {/* Delivery Destination Mode Choice */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#36A84C]" />
                  <h3 className="font-bold text-slate-900 text-sm">
                    Where Should We Deliver This Order? (භාරදිය යුතු ස්ථානය)
                  </h3>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setDeliveryMode('current');
                  }}
                  className={`p-3 rounded-xl border-2 text-left transition cursor-pointer flex items-start gap-2.5 ${
                    deliveryMode === 'current'
                      ? 'border-[#36A84C] bg-emerald-50/70 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <Navigation
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      deliveryMode === 'current' ? 'text-[#36A84C]' : 'text-slate-400'
                    }`}
                  />
                  <div>
                    <p className="font-black text-xs text-slate-900">Deliver Where I Am Now</p>
                    <p className="text-[10px] text-slate-500">මා දැනට සිටින ස්ථානයටම ගේන්න</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setDeliveryMode('custom');
                  }}
                  className={`p-3 rounded-xl border-2 text-left transition cursor-pointer flex items-start gap-2.5 ${
                    deliveryMode === 'custom'
                      ? 'border-[#F69B19] bg-amber-50/70 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <Home
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      deliveryMode === 'custom' ? 'text-[#F69B19]' : 'text-slate-400'
                    }`}
                  />
                  <div>
                    <p className="font-black text-xs text-slate-900">Send to Home / Other Location</p>
                    <p className="text-[10px] text-slate-500">ගෙදරට හෝ වෙනත් ස්ථානයකට යවන්න</p>
                  </div>
                </button>
              </div>
            </div>

            {/* Option A: Deliver to Current Location */}
            {deliveryMode === 'current' && (
              hasCurrentLocation ? (
                <div className="space-y-2">
                  <div className="bg-white p-3 rounded-xl border border-slate-200 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#36A84C] animate-ping" />
                        <span className="font-bold text-slate-900">
                          Drop Pin GPS: {currentBaseCoords.lat.toFixed(5)}, {currentBaseCoords.lng.toFixed(5)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={onOpenLocationModal}
                        className="text-xs text-[#36A84C] font-bold hover:underline cursor-pointer"
                      >
                        Adjust Pin
                      </button>
                    </div>
                    <p className="text-slate-600 font-medium">
                      {currentLocation?.formattedAddress || liveCustomerLoc?.formattedAddress}
                    </p>
                  </div>

                  <div className="h-32 rounded-xl overflow-hidden border border-slate-200">
                    <InteractiveMap
                      coords={currentBaseCoords}
                      interactive={false}
                      height="100%"
                      showDeliveryRadius={true}
                    />
                  </div>
                </div>
              ) : (
                <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-xs text-amber-900 flex items-center justify-between">
                  <span>Location not detected. Enable GPS or choose "Send to Home / Other Location".</span>
                  <button
                    type="button"
                    onClick={onOpenLocationModal}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 text-white font-bold text-xs cursor-pointer"
                  >
                    Enable GPS
                  </button>
                </div>
              )
            )}

            {/* Option B: Manual / Custom Delivery Location */}
            {deliveryMode === 'custom' && (
              <div className="bg-white rounded-2xl p-3.5 border-2 border-[#F69B19]/40 space-y-3 animate-in fade-in">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xs font-black text-[#d97706] flex items-center gap-1.5">
                    <Home className="w-3.5 h-3.5" />
                    Manual Delivery Destination (යැවිය යුතු ස්ථානය)
                  </span>
                  <div className="flex items-center gap-1">
                    {['Home', 'Family', 'Office', 'Other'].map((lbl) => (
                      <button
                        key={lbl}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setCustomAddressLabel(lbl);
                        }}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition cursor-pointer ${
                          customAddressLabel === lbl
                            ? 'bg-[#F69B19] text-white border-[#F69B19]'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Search Town/Road in Sri Lanka */}
                <div className="space-y-1.5">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                      <input
                        type="text"
                        value={placeQuery}
                        onChange={(e) => setPlaceQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSearchCustomPlace(e);
                        }}
                        placeholder="Search Home town, road, or landmark (e.g., Nugegoda, Kadawatha)..."
                        className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs focus:ring-2 focus:ring-[#F69B19] outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleSearchCustomPlace}
                      disabled={searchingPlace}
                      className="px-3.5 py-2 rounded-xl bg-[#F69B19] hover:bg-[#e0890f] text-white font-bold text-xs shrink-0 transition cursor-pointer disabled:opacity-60"
                    >
                      {searchingPlace ? 'Finding...' : 'Find'}
                    </button>
                  </div>

                  {placeResults.length > 0 && (
                    <div className="bg-white border border-slate-200 rounded-xl shadow-md divide-y divide-slate-100 max-h-36 overflow-y-auto">
                      {placeResults.map((place) => (
                        <button
                          type="button"
                          key={place.id}
                          onClick={() => handleSelectCustomPlace(place)}
                          className="w-full px-3 py-2 text-left text-xs hover:bg-amber-50 flex items-start gap-2 cursor-pointer"
                        >
                          <MapPin className="w-3.5 h-3.5 text-[#F69B19] shrink-0 mt-0.5" />
                          <span className="text-slate-700 font-medium line-clamp-2">{place.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Interactive Map to Tap Delivery Pin */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-bold text-slate-700">Tap map to set exact delivery drop pin</span>
                    {customPinMoved && customCoords && (
                      <span className="font-mono text-[#36A84C] font-bold">
                        Pin: {customCoords.lat.toFixed(4)}, {customCoords.lng.toFixed(4)}
                      </span>
                    )}
                  </div>
                  <div className="h-44 rounded-xl overflow-hidden border border-slate-200">
                    <InteractiveMap
                      coords={customCoords}
                      onCoordsChange={handleCustomMapCoordsChange}
                      interactive={true}
                      height="100%"
                    />
                  </div>
                </div>

                {/* Editable Manual Address & City */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Delivery Street / Full Address (ලිපිනය) *
                    </label>
                    <input
                      type="text"
                      value={customFormattedAddress}
                      onChange={(e) => setCustomFormattedAddress(e.target.value)}
                      placeholder="e.g., No. 45, Temple Road, Maharagama"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs focus:ring-2 focus:ring-[#F69B19] outline-none font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      City / Town (නගරය)
                    </label>
                    <input
                      type="text"
                      value={customCity}
                      onChange={(e) => setCustomCity(e.target.value)}
                      placeholder="e.g., Maharagama"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs focus:ring-2 focus:ring-[#F69B19] outline-none font-medium"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Manual details: House, Landmark */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  House / Apartment / Floor No.
                </label>
                <input
                  type="text"
                  value={customerInfo.houseNo}
                  onChange={(e) => setCustomerInfo({ ...customerInfo, houseNo: e.target.value })}
                  placeholder="e.g., No. 12/B, 3rd Floor"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:ring-2 focus:ring-[#36A84C] outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Prominent Landmark
                </label>
                <input
                  type="text"
                  value={customerInfo.landmark}
                  onChange={(e) => setCustomerInfo({ ...customerInfo, landmark: e.target.value })}
                  placeholder="e.g., Opposite Temple / Near Keells"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:ring-2 focus:ring-[#36A84C] outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Rider Delivery Instructions
              </label>
              <input
                type="text"
                value={customerInfo.deliveryNotes}
                onChange={(e) => setCustomerInfo({ ...customerInfo, deliveryNotes: e.target.value })}
                placeholder="e.g., Ring bell twice, gate is unlocked, call upon reaching"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:ring-2 focus:ring-[#36A84C] outline-none"
              />
            </div>
          </div>

          {/* 2. Customer Contact Details */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <User className="w-4 h-4 text-[#36A84C]" />
                Customer Details & Direct Rider Contact
              </h3>
              {currentUser ? (
                <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                  @{currentUser.username}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAuthModal && onOpenAuthModal();
                  }}
                  className="text-[11px] font-bold text-[#F69B19] hover:underline cursor-pointer"
                >
                  Login / Register Account
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={customerInfo.name}
                  onChange={(e) => setCustomerInfo({ ...customerInfo, name: e.target.value })}
                  required
                  placeholder="e.g., Kamal Bandara"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:ring-2 focus:ring-[#36A84C] outline-none font-medium"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Phone Number (For Rider Call) *
                </label>
                <input
                  type="tel"
                  value={customerInfo.phone}
                  onChange={(e) => setCustomerInfo({ ...customerInfo, phone: e.target.value })}
                  required
                  placeholder="e.g., +94 77 123 4567"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:ring-2 focus:ring-[#36A84C] outline-none font-medium"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  WhatsApp / Backup Phone
                </label>
                <input
                  type="tel"
                  value={customerInfo.altPhone}
                  onChange={(e) => setCustomerInfo({ ...customerInfo, altPhone: e.target.value })}
                  placeholder="Optional backup number"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:ring-2 focus:ring-[#36A84C] outline-none font-medium"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Street / Village & City
                </label>
                <input
                  type="text"
                  value={customerInfo.streetAddress}
                  onChange={(e) => setCustomerInfo({ ...customerInfo, streetAddress: e.target.value })}
                  placeholder="Street / Road / City"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:ring-2 focus:ring-[#36A84C] outline-none font-medium"
                />
              </div>
            </div>
          </div>

          {/* 3. Payment Method Choice */}
          <div className="space-y-3">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#F69B19]" />
              Payment Method
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* COD Option */}
              <label
                onClick={() => {
                  sound.playClick();
                  setPaymentMethod('cod');
                }}
                className={`relative p-3.5 rounded-2xl border-2 flex items-start gap-3 cursor-pointer transition ${
                  paymentMethod === 'cod'
                    ? 'border-[#36A84C] bg-emerald-50/40 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  className="mt-1 text-[#36A84C] focus:ring-[#36A84C]"
                />
                <div>
                  <div className="flex items-center gap-1.5 font-bold text-slate-900 text-xs sm:text-sm">
                    <Banknote className="w-4 h-4 text-[#36A84C]" />
                    <span>Cash on Delivery (COD)</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Pay with cash or LankaQR directly to the rider at your doorstep.
                  </p>
                </div>
              </label>

              {/* Bank Transfer / Card Option */}
              <label
                onClick={() => {
                  sound.playClick();
                  setPaymentMethod('bank');
                }}
                className={`relative p-3.5 rounded-2xl border-2 flex items-start gap-3 cursor-pointer transition ${
                  paymentMethod === 'bank'
                    ? 'border-[#F69B19] bg-amber-50/40 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'bank'}
                  onChange={() => setPaymentMethod('bank')}
                  className="mt-1 text-[#F69B19] focus:ring-[#F69B19]"
                />
                <div>
                  <div className="flex items-center gap-1.5 font-bold text-slate-900 text-xs sm:text-sm">
                    <Building2 className="w-4 h-4 text-[#F69B19]" />
                    <span>Bank Transfer / Card</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Online transfer via Commercial/Sampath Bank or instant card gateway.
                  </p>
                </div>
              </label>
            </div>

            {/* Bank Transfer Details Accordion */}
            {paymentMethod === 'bank' && (
              <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 text-xs space-y-3 animate-in fade-in">
                <div className="font-bold text-amber-950 flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-amber-700" />
                  <span>Go Mart Official Bank Account for Direct Deposit:</span>
                </div>
                <div className="bg-white p-3 rounded-xl border border-amber-200/80 space-y-1 font-mono text-[11px] text-slate-800">
                  <div><strong>Bank:</strong> Commercial Bank of Ceylon PLC</div>
                  <div><strong>Account Name:</strong> Go Mart (Pvt) Ltd</div>
                  <div><strong>Account No:</strong> 1000 4892 7819</div>
                  <div><strong>Branch:</strong> Colombo 03 (Kollupitiya)</div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold text-amber-950">
                    Upload Bank Transfer Slip / Proof (Optional)
                  </label>
                  <div className="flex items-center gap-2">
                    <label className="px-3 py-2 rounded-xl bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 font-semibold text-xs flex items-center gap-1.5 cursor-pointer shadow-2xs">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{bankSlipUploaded ? 'Slip Attached' : 'Choose Receipt Image'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleSimulateSlipUpload}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => handleSimulateSlipUpload({})}
                      className="text-[11px] text-amber-800 underline hover:text-amber-950"
                    >
                      Attach Sample Slip
                    </button>
                  </div>
                  {bankSlipUploaded && (
                    <div className="flex items-center gap-1.5 text-[11px] text-[#36A84C] font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{slipFileName || 'bank_transfer_receipt.jpg'} attached successfully!</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 4. Itemized Summary & Grand Total */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2">
            <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">
              Order Summary ({cart.length} items)
            </h4>
            <div className="space-y-1 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Items Subtotal</span>
                <span>Rs. {originalSubtotal.toLocaleString()}</span>
              </div>
              {totalDiscount > 0 && (
                <div className="flex justify-between text-[#36A84C] font-bold">
                  <span>Discount Applied</span>
                  <span>- Rs. {totalDiscount.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Delivery Fee</span>
                <span>{deliveryFee === 0 ? 'FREE (Orders over Rs. 3,500)' : `Rs. ${deliveryFee}`}</span>
              </div>
              <div className="flex justify-between font-black text-sm text-slate-900 pt-2 border-t border-slate-200">
                <span>Total Amount Payable</span>
                <span className="text-[#36A84C] text-base">Rs. {grandTotal.toLocaleString()}</span>
              </div>
            </div>
          </div>

        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
          <button
            onClick={onClose}
            className="px-4 py-3 rounded-2xl border border-slate-200 text-slate-600 font-semibold text-sm hover:bg-slate-100 transition"
          >
            Back
          </button>

          <button
            onClick={handlePlaceOrder}
            disabled={!hasLocation || isSubmitting}
            className={`flex-1 py-3.5 px-4 rounded-2xl font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg transition duration-150 cursor-pointer ${
              hasLocation && !isSubmitting
                ? 'bg-[#F69B19] hover:bg-[#e0890f] active:scale-[0.99] text-white shadow-[#F69B19]/30'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
            }`}
          >
            {isSubmitting ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Confirming Order...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5" />
                <span>Place Order • Rs. {grandTotal.toLocaleString()}</span>
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}
