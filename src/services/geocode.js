// Geolocation and Reverse Geocoding service with Sri Lankan fallbacks

export async function getLiveBrowserLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
      },
      (error) => {
        let msg = 'Unable to retrieve location';
        if (error.code === 1) msg = 'Location access was denied';
        else if (error.code === 2) msg = 'Location unavailable';
        else if (error.code === 3) msg = 'Location request timed out';
        reject(new Error(msg));
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 10000,
      }
    );
  });
}

// Reverse geocode lat, lng to human readable Sri Lankan street address
export async function reverseGeocode(lat, lng) {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
      {
        headers: {
          'Accept-Language': 'en,si',
        },
        signal: controller.signal,
      }
    );
    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      if (data && data.display_name) {
        const addr = data.address || {};
        const road = addr.road || addr.pedestrian || addr.street || '';
        const suburb = addr.suburb || addr.neighbourhood || addr.quarter || addr.city_district || '';
        const city = addr.city || addr.town || addr.village || addr.municipality || 'Western Province';
        const postalCode = addr.postcode || '';

        const shortAddress = [road, suburb, city].filter(Boolean).join(', ');
        return {
          formattedAddress: shortAddress || data.display_name.split(',').slice(0, 3).join(','),
          fullAddress: data.display_name,
          city: city,
          postcode: postalCode,
        };
      }
    }
  } catch (err) {
    console.warn('Online reverse geocoding fallback triggered:', err);
  }

  // Graceful Sri Lanka localized fallback based on approximate coordinates
  let cityEstimate = 'Colombo 03 (Kollupitiya)';
  if (lat > 7.2 && lat < 7.4 && lng > 80.5 && lng < 80.7) {
    cityEstimate = 'Kandy City Center, Central Province';
  } else if (lat > 6.0 && lat < 6.1 && lng > 80.1 && lng < 80.3) {
    cityEstimate = 'Galle Fort, Southern Province';
  } else if (lat > 7.0 && lat < 7.2 && lng > 79.9 && lng < 80.1) {
    cityEstimate = 'Gampaha, Western Province';
  } else if (lat > 6.8 && lat < 6.9 && lng > 79.8 && lng < 80.0) {
    cityEstimate = 'Dehiwala - Mount Lavinia, Colombo';
  } else if (lat > 6.9 && lat < 7.0) {
    cityEstimate = 'Galle Road, Colombo 03';
  }

  return {
    formattedAddress: `${cityEstimate} (GPS: ${lat.toFixed(4)}, ${lng.toFixed(4)})`,
    fullAddress: `${cityEstimate}, Sri Lanka`,
    city: cityEstimate.split(',')[0],
    postcode: '00300',
  };
}

// Search towns, roads, and landmarks across Sri Lanka
export async function searchSriLankaPlaces(queryText) {
  const q = String(queryText || '').trim();
  if (q.length < 2) return [];
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=lk&limit=5&addressdetails=1&q=${encodeURIComponent(q)}`,
      {
        headers: { 'Accept-Language': 'en,si' },
        signal: controller.signal,
      }
    );
    clearTimeout(timeoutId);
    if (!res.ok) return [];
    const data = await res.json();
    return (Array.isArray(data) ? data : []).map((item) => ({
      id: item.place_id,
      name: item.display_name,
      shortName: item.display_name.split(',').slice(0, 3).join(', '),
      lat: parseFloat(item.lat),
      lng: parseFloat(item.lon),
      city:
        item.address?.city ||
        item.address?.town ||
        item.address?.village ||
        item.address?.suburb ||
        '',
    }));
  } catch (err) {
    console.warn('Place search failed:', err);
    return [];
  }
}

// Default Sri Lanka coordinates (Colombo center)
export const DEFAULT_SRI_LANKA_COORDS = {
  lat: 6.9271,
  lng: 79.8612,
  address: 'Galle Road, Colombo 03, Sri Lanka',
  city: 'Colombo',
};
