import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix default marker icon in Vite/Webpack
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const OfficeLocationMap = ({ lat, lng, radius = 200, onChange }) => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const circleRef = useRef(null);

  const numLat = Number(lat) || -7.9666204;
  const numLng = Number(lng) || 112.6326321;
  const numRadius = Math.max(10, Number(radius) || 200);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current).setView([numLat, numLng], 16);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const marker = L.marker([numLat, numLng], { draggable: true }).addTo(map);
    const circle = L.circle([numLat, numLng], {
      radius: numRadius,
      color: '#7c3aed',
      fillColor: '#7c3aed',
      fillOpacity: 0.18,
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      onChange?.(Number(pos.lat.toFixed(7)), Number(pos.lng.toFixed(7)));
    });

    map.on('click', (e) => {
      onChange?.(Number(e.latlng.lat.toFixed(7)), Number(e.latlng.lng.toFixed(7)));
    });

    mapRef.current = map;
    markerRef.current = marker;
    circleRef.current = circle;

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mapRef.current || !markerRef.current || !circleRef.current) return;
    markerRef.current.setLatLng([numLat, numLng]);
    circleRef.current.setLatLng([numLat, numLng]);
    circleRef.current.setRadius(numRadius);
    mapRef.current.panTo([numLat, numLng]);
  }, [numLat, numLng, numRadius]);

  return (
    <div className="space-y-2">
      <div
        ref={containerRef}
        className="w-full h-72 rounded-xl border border-gray-300 z-0"
      />
      <p className="text-xs text-gray-500">
        Klik pada peta atau geser (drag) pin untuk menyesuaikan titik lokasi kantor secara presisi.
      </p>
    </div>
  );
};

export default OfficeLocationMap;
