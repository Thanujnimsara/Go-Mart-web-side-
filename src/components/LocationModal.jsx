import React, { useState, useEffect } from 'react';
import { MapPin, Navigation, CheckCircle2, AlertTriangle, ShieldCheck, Home, Compass, X, Search } from 'lucide-react';
import InteractiveMap from './InteractiveMap';
import { getLiveBrowserLocation, reverseGeocode, searchSriLankaPlaces, DEFAULT_SRI_LANKA_COORDS } from '../services/geocode';
import { sound } from '../services/sound';

export default function LocationModal({
  isOpen,
  onClose,
  currentLocation,
  onSaveLocation,
  isBlockingMode = false,
}) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [coords, setCoords] = useState(
    currentLocation?.coords || { lat: DEFAULT_SRI_LANKA_COORDS.lat, lng: DEFAULT_SRI_LANKA_COORDS.lng }
  );
  const [addressDetails, setAddressDetails] = useState({
    formattedAddress: currentLocation?.formattedAddress || '',
    houseNo: currentLocation?.houseNo || '',
    landmark: currentLocation?.landmark || '',
    deliveryNotes: currentLocation?.deliveryNotes || '',
    city: currentLocation?.city || 'Colombo',
  });
  const [hasDetectedGPS, setHasDetectedGPS] = useState(Boolean(currentLocation?.coords));
  const [placeQuery, setPlaceQuery] = useState('');
  const [placeResults, setPlaceResults] = useState([]);
  const [searchingPlace, setSearchingPlace] = useState(false);

  useEffect(() => {
    if (currentLocation) {
      if (currentLocation.coords) {
        setCoords(currentLocation.coords);
        setHasDetectedGPS(true);
      }
      setAddressDetails((prev) => ({
        formattedAddress: currentLocation.formattedAddress || prev.formattedAddress || '',
        houseNo: currentLocation.houseNo || prev.houseNo || '',
        landmark: currentLocation.landmark || prev.landmark || '',
        deliveryNotes: currentLocation.deliveryNotes || prev.deliveryNotes || '',
        city: currentLocation.city || prev.city || 'Colombo',
      }));
    }
  }, [currentLocation]);

  if (!isOpen) return null;

  const handleRequestLiveGPS = async () => {
    setLoading(true);
    setErrorMsg('');
    sound.playClick();

    try {
      const position = await getLiveBrowserLocation();
      const detectedCoords = { lat: position.lat, lng: position.lng };
      setCoords(detectedCoords);
      setHasDetectedGPS(true);

      // Reverse geocode detected coordinates
      const geoResult = await reverseGeocode(detectedCoords.lat, detectedCoords.lng);
      setAddressDetails((prev) => ({
        ...prev,
        formattedAddress: geoResult.formattedAddress,
        city: geoResult.city || prev.city,
      }));
    } catch (err) {
      console.warn('GPS Request failed:', err);
      setErrorMsg(
        err.message.includes('denied')
          ? 'Location permission was denied. Please allow location access in your browser or select your pin on the map below.'
          : 'Could not fetch live GPS automatically. You can adjust the pin directly on the map.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleMapCoordsChange = async (newCoords) => {
    setCoords(newCoords);
    setHasDetectedGPS(true);
    try {
      const geoResult = await reverseGeocode(newCoords.lat, newCoords.lng);
      setAddressDetails((prev) => ({
        ...prev,
        formattedAddress: geoResult.formattedAddress,
        city: geoResult.city || prev.city,
      }));
    } catch (e) {}
  };

  const handleSearchPlace = async (e) => {
    e.preventDefault();
    if (!placeQuery.trim()) return;
    sound.playClick();
    setSearchingPlace(true);
    const hits = await searchSriLankaPlaces(placeQuery);
    setPlaceResults(hits);
    setSearchingPlace(false);
    if (hits.length === 1) {
      handleSelectSearchPlace(hits[0]);
    }
  };

  const handleSelectSearchPlace = (place) => {
    sound.playClick();
    const newCoords = { lat: place.lat, lng: place.lng };
    setCoords(newCoords);
    setHasDetectedGPS(true);
    setAddressDetails((prev) => ({
      ...prev,
      formattedAddress: place.shortName || place.name,
      city: place.city || prev.city,
    }));
    setPlaceResults([]);
  };

  const handleConfirm = () => {
    if (!hasDetectedGPS && !coords) {
      setErrorMsg('Please allow location or pick your location on the map to continue.');
      return;
    }
    sound.playSuccessChime();
    onSaveLocation({
      status: 'granted',
      coords: coords,
      formattedAddress: addressDetails.formattedAddress || `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`,
      houseNo: addressDetails.houseNo,
      landmark: addressDetails.landmark,
      deliveryNotes: addressDetails.deliveryNotes,
      city: addressDetails.city || 'Colombo',
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100 flex flex-col max-h-[92vh]">
        
        {/* Header with Go Mart branding */}
        <div className="bg-gradient-to-r from-[#36A84C] to-[#7DC242] text-white p-5 pb-4 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-inner text-white">
              <Navigation className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <span className="inline-block text-[10px] font-bold uppercase tracking-wider bg-white/25 px-2 py-0.5 rounded-full mb-0.5">
                Accurate Home Delivery
              </span>
              <h2 className="text-xl font-extrabold tracking-tight">Allow Live Delivery Location</h2>
            </div>
          </div>
          {!isBlockingMode && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-white/20 text-white/80 hover:text-white transition"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-4 text-slate-700">
          
          {/* Main Question / Prompt Card */}
          <div className="bg-[#EBF7EE] border border-[#36A84C]/30 rounded-2xl p-4 flex gap-3.5 items-start">
            <div className="p-2 rounded-xl bg-[#36A84C] text-white shrink-0 mt-0.5">
              <MapPin className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <p className="font-bold text-[#1E293B] text-[15px] leading-snug">
                "Allow Go Mart to access your live location for accurate home delivery?"
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                Go Mart riders use precise doorstep GPS coordinates to deliver fresh groceries rapidly without calling for directions.
              </p>
            </div>
          </div>

          {/* Error / Warning Alert */}
          {errorMsg && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 flex gap-2.5 items-start text-xs text-amber-800">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Location Notice</p>
                <p>{errorMsg}</p>
              </div>
            </div>
          )}

          {/* Action Trigger Button */}
          <button
            onClick={handleRequestLiveGPS}
            disabled={loading}
            className="w-full py-3.5 px-4 rounded-2xl bg-[#36A84C] hover:bg-[#2d8d3f] active:scale-[0.99] text-white font-bold flex items-center justify-center gap-2 shadow-lg shadow-[#36A84C]/25 transition duration-150 disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Acquiring exact GPS coordinates...</span>
              </>
            ) : (
              <>
                <Compass className="w-5 h-5" />
                <span>{hasDetectedGPS ? 'Update Live GPS from Device' : 'Detect My Live Location (GPS)'}</span>
              </>
            )}
          </button>

          {/* Search Town / Road in Sri Lanka */}
          <div className="space-y-1.5">
            <form onSubmit={handleSearchPlace} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={placeQuery}
                  onChange={(e) => setPlaceQuery(e.target.value)}
                  placeholder="Search town, road or landmark (e.g., Maharagama, Kandy)..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs focus:ring-2 focus:ring-[#36A84C] outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={searchingPlace}
                className="px-3.5 py-2 rounded-xl bg-[#F69B19] hover:bg-[#e0890f] text-white font-bold text-xs shrink-0 transition cursor-pointer disabled:opacity-60"
              >
                {searchingPlace ? 'Searching...' : 'Find'}
              </button>
            </form>

            {placeResults.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-xl shadow-md divide-y divide-slate-100 max-h-36 overflow-y-auto">
                {placeResults.map((place) => (
                  <button
                    type="button"
                    key={place.id}
                    onClick={() => handleSelectSearchPlace(place)}
                    className="w-full px-3 py-2 text-left text-xs hover:bg-emerald-50 flex items-start gap-2 cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#36A84C] shrink-0 mt-0.5" />
                    <span className="text-slate-700 font-medium line-clamp-2">{place.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Interactive Map with pin drop */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#36A84C]" />
                Confirm Doorstep Pin on Map
              </span>
              <span className="text-[11px] text-slate-500">Switch Satellite/Street • Tap map to pin</span>
            </div>
            <InteractiveMap
              coords={coords}
              onCoordsChange={handleMapCoordsChange}
              interactive={true}
              height="250px"
            />
          </div>

          {/* Address Details Fields */}
          <div className="space-y-3 pt-1">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Detected Street / Area
              </label>
              <input
                type="text"
                value={addressDetails.formattedAddress}
                onChange={(e) =>
                  setAddressDetails({ ...addressDetails, formattedAddress: e.target.value })
                }
                placeholder="e.g., Galle Road, Colombo 03"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#36A84C] bg-slate-50/50"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  House / Apt / Unit No.
                </label>
                <input
                  type="text"
                  value={addressDetails.houseNo}
                  onChange={(e) =>
                    setAddressDetails({ ...addressDetails, houseNo: e.target.value })
                  }
                  placeholder="e.g., No. 24/B"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#36A84C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Landmark (ස්ථානය)
                </label>
                <input
                  type="text"
                  value={addressDetails.landmark}
                  onChange={(e) =>
                    setAddressDetails({ ...addressDetails, landmark: e.target.value })
                  }
                  placeholder="e.g., Near Keells Super / Temple"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#36A84C]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Rider Delivery Notes (Optional)
              </label>
              <input
                type="text"
                value={addressDetails.deliveryNotes}
                onChange={(e) =>
                  setAddressDetails({ ...addressDetails, deliveryNotes: e.target.value })
                }
                placeholder="e.g., Blue gate, call upon arrival, leave at doorstep"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#36A84C]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <ShieldCheck className="w-4 h-4 text-[#36A84C] shrink-0" />
            <span>Your GPS coordinates are securely shared only with your assigned Go Mart delivery rider.</span>
          </div>
        </div>

        {/* Footer Confirmation */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center gap-3">
          {!isBlockingMode && (
            <button
              onClick={onClose}
              className="py-3 px-4 rounded-xl border border-slate-200 text-slate-600 font-semibold text-sm hover:bg-slate-100 transition"
            >
              Cancel
            </button>
          )}
          <button
            onClick={handleConfirm}
            className="flex-1 py-3 px-4 rounded-xl bg-[#F69B19] hover:bg-[#e0890f] active:scale-[0.99] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-[#F69B19]/25 transition cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Confirm Delivery Location & Start Shopping</span>
          </button>
        </div>

      </div>
    </div>
  );
}
