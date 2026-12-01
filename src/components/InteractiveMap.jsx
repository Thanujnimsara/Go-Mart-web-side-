import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Layers, ExternalLink } from 'lucide-react';

export default function InteractiveMap({
  coords,
  onCoordsChange,
  interactive = true,
  height = '240px',
  showDeliveryRadius = true,
  defaultLayer = 'satellite',
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const circleRef = useRef(null);
  const layerGroupRef = useRef(null);
  const [mapStyle, setMapStyle] = useState(defaultLayer); // 'satellite' | 'street'

  const defaultLat = coords?.lat || 6.9271;
  const defaultLng = coords?.lng || 79.8612;

  // Apply chosen base tile layer cleanly
  const applyTileLayers = (map, style) => {
    if (!map) return;
    if (layerGroupRef.current) {
      map.removeLayer(layerGroupRef.current);
      layerGroupRef.current = null;
    }

    const group = L.layerGroup();

    if (style === 'satellite') {
      // Crisp high-res aerial satellite imagery + Sri Lankan roads & place labels
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 19 }
      ).addTo(group);
      L.tileLayer(
        'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 19 }
      ).addTo(group);
      L.tileLayer(
        'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 19 }
      ).addTo(group);
    } else {
      // Crisp OpenStreetMap street view showing roads, lanes, shops, and landmarks
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
      }).addTo(group);
    }

    group.addTo(map);
    layerGroupRef.current = group;
  };

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [defaultLat, defaultLng],
        zoom: 17,
        zoomControl: interactive,
        attributionControl: false,
        dragging: interactive,
        touchZoom: interactive,
        scrollWheelZoom: interactive ? 'center' : false,
      });

      applyTileLayers(map, mapStyle);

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
          <div style="font-family: inherit; font-size: 12px; font-weight: 700; color: #1E293B;">
            📍 Drag pin or tap your house on map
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
          fillOpacity: 0.14,
          radius: 90,
          weight: 2,
        }).addTo(map);
        circleRef.current = circle;
      }

      mapInstanceRef.current = map;
      markerRef.current = marker;
    } else {
      const map = mapInstanceRef.current;
      const currentCenter = map.getCenter();
      if (Math.abs(currentCenter.lat - defaultLat) > 0.0001 || Math.abs(currentCenter.lng - defaultLng) > 0.0001) {
        map.setView([defaultLat, defaultLng], 17);
      }
      if (markerRef.current) {
        markerRef.current.setLatLng([defaultLat, defaultLng]);
      }
      if (circleRef.current) {
        circleRef.current.setLatLng([defaultLat, defaultLng]);
      }
    }

    const timer = setTimeout(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [coords?.lat, coords?.lng, interactive, showDeliveryRadius]);

  // Switch between Satellite & Street view dynamically
  useEffect(() => {
    if (mapInstanceRef.current) {
      applyTileLayers(mapInstanceRef.current, mapStyle);
    }
  }, [mapStyle]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  const googleMapsLink = `https://www.google.com/maps?q=${defaultLat},${defaultLng}`;

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100" style={{ height }}>
      <div ref={mapContainerRef} className="w-full h-full" />

      {/* Top-Right Map View Switcher (Satellite / Street) & Google Maps Link */}
      <div className="absolute top-2 right-2 z-[400] flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setMapStyle((s) => (s === 'satellite' ? 'street' : 'satellite'))}
          className="bg-white/95 hover:bg-white backdrop-blur-sm px-2.5 py-1.5 rounded-xl shadow-md border border-slate-200 text-[11px] font-bold text-slate-800 flex items-center gap-1.5 transition cursor-pointer"
          title="Switch between Satellite & Street view"
        >
          <Layers className="w-3.5 h-3.5 text-[#36A84C]" />
          <span>{mapStyle === 'satellite' ? '🛰️ Satellite' : '🗺️ Street'}</span>
        </button>

        <a
          href={googleMapsLink}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-white/95 hover:bg-white backdrop-blur-sm px-2.5 py-1.5 rounded-xl shadow-md border border-slate-200 text-[11px] font-bold text-[#F69B19] flex items-center gap-1 transition"
          title="Open this pin in Google Maps"
        >
          <span>Google Maps</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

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
