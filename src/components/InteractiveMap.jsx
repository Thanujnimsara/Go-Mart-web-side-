import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

export default function InteractiveMap({
  coords,
  onCoordsChange,
  interactive = true,
  height = '240px',
  showDeliveryRadius = true,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const circleRef = useRef(null);

  const defaultLat = coords?.lat || 6.9271;
  const defaultLng = coords?.lng || 79.8612;

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Check if map already initialized
    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [defaultLat, defaultLng],
        zoom: 16,
        zoomControl: interactive,
        attributionControl: false,
        dragging: interactive,
        touchZoom: interactive,
        scrollWheelZoom: interactive ? 'center' : false,
      });

      // CartoDB Voyager / OpenStreetMap crisp tiles
      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        maxZoom: 19,
        subdomains: 'abcd',
      }).addTo(map);

      // Custom delivery pin icon with Go Mart brand colors
      const customPinIcon = L.divIcon({
        className: 'custom-gomart-pin',
        html: `
          <div style="position: relative; display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; transform: translate(-50%, -100%);">
            <div style="position: absolute; width: 42px; height: 42px; background: rgba(54, 168, 76, 0.25); border-radius: 50%; animation: pulse 2s infinite;"></div>
            <div style="width: 36px; height: 36px; background: #36A84C; border: 3px solid #FFFFFF; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); box-shadow: 0 4px 10px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center;">
              <div style="transform: rotate(45deg); font-size: 16px;">📍</div>
            </div>
          </div>
        `,
        iconSize: [44, 44],
        iconAnchor: [22, 44],
      });

      const marker = L.marker([defaultLat, defaultLng], {
        draggable: interactive,
        icon: customPinIcon,
      }).addTo(map);

      if (interactive) {
        marker.bindPopup(`
          <div style="font-family: inherit; font-size: 13px; font-weight: 600; color: #1E293B;">
            🚚 Drag to fine-tune your exact doorstep
          </div>
        `).openPopup();

        marker.on('dragend', (e) => {
          const newPos = e.target.getLatLng();
          if (onCoordsChange) {
            onCoordsChange({ lat: newPos.lat, lng: newPos.lng });
          }
          if (circleRef.current) {
            circleRef.current.setLatLng(newPos);
          }
        });

        map.on('click', (e) => {
          marker.setLatLng(e.latlng);
          if (circleRef.current) {
            circleRef.current.setLatLng(e.latlng);
          }
          if (onCoordsChange) {
            onCoordsChange({ lat: e.latlng.lat, lng: e.latlng.lng });
          }
        });
      }

      if (showDeliveryRadius) {
        const circle = L.circle([defaultLat, defaultLng], {
          color: '#7DC242',
          fillColor: '#7DC242',
          fillOpacity: 0.12,
          radius: 120, // 120 meter delivery accuracy perimeter
          weight: 2,
        }).addTo(map);
        circleRef.current = circle;
      }

      mapInstanceRef.current = map;
      markerRef.current = marker;
    } else {
      // Update existing map
      const map = mapInstanceRef.current;
      const currentCenter = map.getCenter();
      if (Math.abs(currentCenter.lat - defaultLat) > 0.0001 || Math.abs(currentCenter.lng - defaultLng) > 0.0001) {
        map.setView([defaultLat, defaultLng], 16);
      }
      if (markerRef.current) {
        markerRef.current.setLatLng([defaultLat, defaultLng]);
      }
      if (circleRef.current) {
        circleRef.current.setLatLng([defaultLat, defaultLng]);
      }
    }

    // Leaflet needs invalidateSize after container renders
    const timer = setTimeout(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [coords?.lat, coords?.lng, interactive, showDeliveryRadius]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-slate-200 shadow-sm" style={{ height }}>
      <div ref={mapContainerRef} className="w-full h-full" />
      {interactive && (
        <div className="absolute bottom-2 left-2 right-2 bg-white/95 backdrop-blur-sm px-3 py-1.5 rounded-xl shadow-md border border-slate-200/80 text-[11px] text-slate-700 flex items-center justify-between z-[400]">
          <span className="flex items-center gap-1.5 font-medium">
            <span className="inline-block w-2 h-2 rounded-full bg-[#36A84C] animate-ping" />
            Live Pin: {coords?.lat ? `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}` : 'Detecting...'}
          </span>
          <span className="text-[#36A84C] font-semibold">Tap map to re-pin</span>
        </div>
      )}
    </div>
  );
}
