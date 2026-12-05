import { CivicComplaint } from '../types/civic';

export interface CivicMapMarker {
  id: string;
  latitude: number;
  longitude: number;
  category: string;
  status: string;
  severity: string;
  description: string;
  address?: string;
}

export function complaintsToMarkers(complaints: CivicComplaint[]): CivicMapMarker[] {
  return complaints
    .filter((c) => typeof c.latitude === 'number' && typeof c.longitude === 'number')
    .map((c) => ({
      id: c.complaintId,
      latitude: c.latitude,
      longitude: c.longitude,
      category: c.category,
      status: c.status,
      severity: c.severity,
      description: c.description,
      address: c.address,
    }));
}

export function buildLeafletMapHtml({
  centerLat,
  centerLng,
  zoom = 13,
  markers,
  pickerMode = false,
  selectedLat,
  selectedLng,
  darkMode = false,
}: {
  centerLat: number;
  centerLng: number;
  zoom?: number;
  markers: CivicMapMarker[];
  pickerMode?: boolean;
  selectedLat?: number;
  selectedLng?: number;
  darkMode?: boolean;
}): string {
  const safeMarkersJson = JSON.stringify(markers).replace(/</g, '\\u003c');
  const pinLat = typeof selectedLat === 'number' ? selectedLat : centerLat;
  const pinLng = typeof selectedLng === 'number' ? selectedLng : centerLng;

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: ${darkMode ? '#131E1A' : '#EFECE4'}; font-family: -apple-system, BlinkMacSystemFont, sans-serif; }
    .leaflet-popup-content { margin: 10px 12px; font-size: 13px; line-height: 1.4; color: #15221C; }
    .ch-pop-id { font-weight: 700; color: #165B43; margin-bottom: 2px; }
    .ch-pop-meta { color: #44514B; font-size: 12px; margin-bottom: 4px; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    (function() {
      var map = L.map('map', { zoomControl: true }).setView([${centerLat}, ${centerLng}], ${zoom});
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap'
      }).addTo(map);

      function post(payload) {
        var msg = JSON.stringify(payload);
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(msg);
        } else if (window.parent && window.parent !== window) {
          window.parent.postMessage(msg, '*');
        }
      }

      var markersData = ${safeMarkersJson};
      markersData.forEach(function(item) {
        var color = item.status === 'Resolved' ? '#165B43' : (item.severity === 'Critical' ? '#B42318' : (item.severity === 'High' ? '#C24D17' : '#1B365D'));
        var circle = L.circleMarker([item.latitude, item.longitude], {
          radius: 8,
          fillColor: color,
          color: '#FFFFFF',
          weight: 2,
          opacity: 1,
          fillOpacity: 0.92
        }).addTo(map);

        var safeDesc = String(item.description || '').slice(0, 90);
        circle.bindPopup(
          '<div class="ch-pop-id">' + item.id + '</div>' +
          '<div class="ch-pop-meta">' + item.category + ' · ' + item.status + '</div>' +
          '<div>' + safeDesc + '</div>'
        );
        circle.on('click', function() {
          post({ type: 'marker_select', complaintId: item.id, latitude: item.latitude, longitude: item.longitude });
        });
      });

      var isPicker = ${pickerMode ? 'true' : 'false'};
      if (isPicker) {
        var pickerPin = L.marker([${pinLat}, ${pinLng}], { draggable: true }).addTo(map);
        pickerPin.on('dragend', function() {
          var pos = pickerPin.getLatLng();
          post({ type: 'location_pick', latitude: Number(pos.lat.toFixed(6)), longitude: Number(pos.lng.toFixed(6)) });
        });
        map.on('click', function(ev) {
          pickerPin.setLatLng(ev.latlng);
          post({ type: 'location_pick', latitude: Number(ev.latlng.lat.toFixed(6)), longitude: Number(ev.latlng.lng.toFixed(6)) });
        });
      }
    })();
  </script>
</body>
</html>`;
}
