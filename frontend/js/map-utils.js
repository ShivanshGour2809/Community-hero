/**
 * Reusable Leaflet + OpenStreetMap Helper
 * Features:
 * - Severity-coded markers (Low=Green, Medium=Amber, High=Orange, Critical=Red)
 * - Marker click popups with complaint details + track link
 * - Interactive manual location picker for Citizens
 * - Nearby complaints radius circle
 */
import { escapeHtml } from "./ui-utils.js";

const SEVERITY_COLORS = {
  Low: "#10b981",
  Medium: "#f59e0b",
  High: "#f97316",
  Critical: "#ef4444",
};

export function createCivicMap(elementId, center = [28.6139, 77.2090], zoom = 13) {
  if (typeof window.L === "undefined") {
    return null;
  }
  const map = window.L.map(elementId).setView(center, zoom);
  window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors",
  }).addTo(map);
  return map;
}

export function renderComplaintMarkers(map, complaints, layerGroup = null) {
  if (!map || typeof window.L === "undefined") return null;
  const group = layerGroup || window.L.layerGroup().addTo(map);
  group.clearLayers();

  const bounds = [];
  complaints.forEach((c) => {
    const lat = Number(c.latitude);
    const lng = Number(c.longitude);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return;

    const color = SEVERITY_COLORS[c.severity] || "#2563eb";
    const marker = window.L.circleMarker([lat, lng], {
      radius: c.severity === "Critical" ? 11 : 9,
      fillColor: color,
      color: "#ffffff",
      weight: 2,
      opacity: 1,
      fillOpacity: 0.9,
    });

    const popupHtml = `
      <div style="min-width:200px;font-family:Inter,sans-serif;">
        <div style="font-weight:700;font-size:13px;margin-bottom:4px;">${escapeHtml(c.complaintId)}</div>
        <div style="font-size:12px;margin-bottom:6px;">
          <strong>${escapeHtml(c.category)}</strong> &bull; ${escapeHtml(c.severity)} &bull; ${escapeHtml(c.status)}
        </div>
        <div style="font-size:12px;color:#475569;margin-bottom:8px;">${escapeHtml((c.description || "").slice(0, 100))}...</div>
        <a href="track.html?id=${encodeURIComponent(c.complaintId)}" style="color:#2563eb;font-weight:600;font-size:12px;">
          View Full Timeline &rarr;
        </a>
      </div>
    `;
    marker.bindPopup(popupHtml);
    marker.addTo(group);
    bounds.push([lat, lng]);
  });

  if (bounds.length > 0) {
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
  }
  return group;
}

export function attachLocationPicker(map, initialLat, initialLng, onSelect) {
  if (!map || typeof window.L === "undefined") return null;
  let pin = window.L.marker([initialLat, initialLng], { draggable: true }).addTo(map);

  const update = (lat, lng) => {
    pin.setLatLng([lat, lng]);
    onSelect(Number(lat.toFixed(6)), Number(lng.toFixed(6)));
  };

  map.on("click", (e) => {
    update(e.latlng.lat, e.latlng.lng);
  });

  pin.on("dragend", () => {
    const pos = pin.getLatLng();
    update(pos.lat, pos.lng);
  });

  return {
    setPosition(lat, lng) {
      pin.setLatLng([lat, lng]);
      map.setView([lat, lng], 15);
    },
  };
}
