import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { listBusinessesForOrganization, watchEmployeeLocations } from "../../lib/firestore/repositories.js";
import { calculateDistanceMeters } from "../../lib/utils/geo.js";
import { escapeHtml } from "../../lib/utils/html.js";

const STALE_AFTER_MS = 2 * 60 * 1000;
const DEFAULT_CENTER = [-2.5489, 118.0149];
const DEFAULT_ZOOM = 5;

export async function openAttendanceMap({ profile, mount, onClose }) {
  if (!mount || profile?.role !== "owner") return null;

  let closed = false;
  let map = null;
  let businessLayer = null;
  let employeeLayer = null;
  let unsubscribe = null;
  let refreshTimer = null;
  let businesses = [];
  let locations = [];
  let activeBusinessId = profile.selectedBusinessId || "";
  let fitted = false;
  let fittedFilter = "";
  const employeeMarkers = new Map();
  const businessById = new Map();

  mount.innerHTML = `
    <section class="attendance-map-page">
      <div class="attendance-map-hero">
        <div>
          <p class="eyebrow">LIVE LOCATION</p>
          <h1>Tracking <em>karyawan.</em></h1>
          <p>Pantau posisi karyawan yang sedang membuka aplikasi dan mengaktifkan GPS.</p>
        </div>
        <div class="attendance-map-stats" aria-label="Ringkasan tracking">
          <div><span>AKTIF</span><strong data-map-stat-active>0</strong></div>
          <div><span>STALE</span><strong data-map-stat-stale>0</strong></div>
          <div><span>TOTAL</span><strong data-map-stat-total>0</strong></div>
        </div>
      </div>
      <div class="attendance-map-toolbar">
        <label class="attendance-map-filter" for="map-business"><span>Bisnis</span><select id="map-business" data-map-business><option value="">Semua bisnis</option></select></label>
        <span class="attendance-map-live"><i></i> Live · update 30 detik</span>
        <button class="secondary-button attendance-map-fit" type="button" data-map-fit>Pusatkan peta</button>
      </div>
      <div class="attendance-map-layout">
        <div class="attendance-map-canvas" data-map-canvas aria-label="Peta lokasi karyawan"></div>
        <aside class="attendance-map-side">
          <div class="attendance-map-side-head"><div><p class="eyebrow">KARYAWAN</p><h2 data-map-list-title>Semua bisnis</h2></div><span data-map-list-count>0</span></div>
          <div class="attendance-map-list" data-map-list><div class="attendance-map-empty"><strong>Memuat lokasi...</strong><span>Menunggu data GPS karyawan.</span></div></div>
        </aside>
      </div>
    </section>
  `;

  const mapElement = mount.querySelector("[data-map-canvas]");
  const listElement = mount.querySelector("[data-map-list]");
  const businessSelect = mount.querySelector("[data-map-business]");
  const listTitle = mount.querySelector("[data-map-list-title]");
  const listCount = mount.querySelector("[data-map-list-count]");

  const close = () => {
    if (closed) return;
    closed = true;
    unsubscribe?.();
    unsubscribe = null;
    clearInterval(refreshTimer);
    refreshTimer = null;
    window.removeEventListener("resize", handleResize);
    map?.remove();
    map = null;
    onClose?.();
  };

  const handleResize = () => map?.invalidateSize();

  try {
    businesses = await listBusinessesForOrganization(profile.organizationId);
  } catch (error) {
    console.warn("[attendanceMap] businesses:", error?.message || error);
  }
  if (closed) return { close };

  businesses.forEach((business) => businessById.set(business.id, business));
  businessSelect.innerHTML = `<option value="">Semua bisnis</option>${businesses.map((business) => `<option value="${escapeHtml(business.id)}">${escapeHtml(business.name || "Bisnis")}</option>`).join("")}`;
  businessSelect.value = activeBusinessId;
  if (businessSelect.value !== activeBusinessId) activeBusinessId = "";
  listTitle.textContent = activeBusinessId ? (businessById.get(activeBusinessId)?.name || "Bisnis") : "Semua bisnis";

  map = L.map(mapElement, {
    zoomControl: true,
    attributionControl: true,
    minZoom: 3,
  }).setView(DEFAULT_CENTER, DEFAULT_ZOOM);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  businessLayer = L.layerGroup().addTo(map);
  employeeLayer = L.layerGroup().addTo(map);
  window.addEventListener("resize", handleResize);

  businessSelect.addEventListener("change", () => {
    activeBusinessId = businessSelect.value;
    fitted = false;
    listTitle.textContent = activeBusinessId ? (businessById.get(activeBusinessId)?.name || "Bisnis") : "Semua bisnis";
    renderAll();
  });
  mount.querySelector("[data-map-fit]").addEventListener("click", () => fitToData(true));
  listElement.addEventListener("click", (event) => {
    const row = event.target.closest("[data-focus-location]");
    if (!row) return;
    const employee = locations.find((item) => item.userId === row.dataset.focusLocation);
    if (!employee) return;
    map?.setView([employee.latitude, employee.longitude], 16);
    employeeMarkers.get(employee.userId)?.openPopup();
  });

  unsubscribe = watchEmployeeLocations(profile.organizationId, (items) => {
    locations = items;
    renderAll();
  }, (error) => {
    listElement.innerHTML = `<div class="attendance-map-empty is-error"><strong>Lokasi gagal dimuat.</strong><span>${escapeHtml(error?.code || error?.message || "Periksa izin Firestore.")}</span></div>`;
  });

  refreshTimer = setInterval(() => {
    if (!closed) renderAll();
  }, 30000);

  renderAll();
  return { close };

  function visibleLocations() {
    return locations
      .filter((item) => !activeBusinessId || item.businessId === activeBusinessId)
      .map(enrichLocation)
      .filter(Boolean)
      .sort((a, b) => Number(a.stale) - Number(b.stale) || (b.updatedAt?.getTime() || 0) - (a.updatedAt?.getTime() || 0));
  }

  function enrichLocation(item) {
    const latitude = Number(item.latitude);
    const longitude = Number(item.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
    const business = businessById.get(item.businessId);
    const officeLatitude = Number(business?.location?.latitude);
    const officeLongitude = Number(business?.location?.longitude);
    const hasOffice = Number.isFinite(officeLatitude) && Number.isFinite(officeLongitude);
    const radiusMeters = Math.max(0, Number(business?.location?.radiusMeters) || 0);
    const distanceMeters = hasOffice ? Math.round(calculateDistanceMeters(latitude, longitude, officeLatitude, officeLongitude)) : null;
    const updatedAt = toDate(item.updatedAt) || toDate(item.recordedAt);
    const recordedAt = toDate(item.recordedAt) || updatedAt;
    const stale = !updatedAt || Date.now() - updatedAt.getTime() > STALE_AFTER_MS;
    const outside = !stale && distanceMeters !== null && radiusMeters > 0 && distanceMeters > radiusMeters;
    const lowAccuracy = !stale && Number(item.accuracyMeters) > 150;
    const tone = stale ? "stale" : outside ? "outside" : lowAccuracy ? "low" : "inside";
    return {
      ...item,
      latitude,
      longitude,
      businessName: business?.name || "Bisnis",
      updatedAt,
      recordedAt,
      distanceMeters,
      radiusMeters,
      stale,
      outside,
      lowAccuracy,
      tone,
    };
  }

  function renderAll() {
    if (closed || !map) return;
    const visible = visibleLocations();
    const active = visible.filter((item) => !item.stale).length;
    mount.querySelector("[data-map-stat-active]").textContent = String(active);
    mount.querySelector("[data-map-stat-stale]").textContent = String(visible.length - active);
    mount.querySelector("[data-map-stat-total]").textContent = String(visible.length);
    listCount.textContent = String(visible.length);
    drawBusinesses();
    drawEmployees(visible);
    renderList(visible);
    fitToData();
  }

  function drawBusinesses() {
    businessLayer.clearLayers();
    businesses
      .filter((business) => !activeBusinessId || business.id === activeBusinessId)
      .forEach((business) => {
        const latitude = Number(business?.location?.latitude);
        const longitude = Number(business?.location?.longitude);
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;
        const radiusMeters = Math.max(0, Number(business?.location?.radiusMeters) || 0);
        if (radiusMeters > 0) {
          L.circle([latitude, longitude], {
            radius: radiusMeters,
            color: "#8da82e",
            weight: 1,
            fillColor: "#bddc4a",
            fillOpacity: 0.1,
            opacity: 0.7,
          }).addTo(businessLayer);
        }
        L.marker([latitude, longitude], { icon: officeIcon(), title: business.name || "Bisnis" })
          .bindPopup(`<div class="attendance-map-popup"><strong>${escapeHtml(business.name || "Bisnis")}</strong><span>${radiusMeters ? `Radius ${radiusMeters}m` : "Radius belum diatur"}</span></div>`)
          .addTo(businessLayer);
      });
  }

  function drawEmployees(visible) {
    employeeLayer.clearLayers();
    employeeMarkers.clear();
    visible.forEach((employee) => {
      const marker = L.marker([employee.latitude, employee.longitude], {
        icon: employeeIcon(employee.tone),
        title: employee.displayName || "Karyawan",
      }).bindPopup(popupMarkup(employee)).addTo(employeeLayer);
      employeeMarkers.set(employee.userId, marker);
    });
  }

  function renderList(visible) {
    if (!visible.length) {
      listElement.innerHTML = `<div class="attendance-map-empty"><strong>Belum ada lokasi.</strong><span>Karyawan akan muncul setelah membuka aplikasi dan mengizinkan GPS.</span></div>`;
      return;
    }
    listElement.innerHTML = visible.map((employee) => `
      <button class="attendance-map-person is-${employee.tone}" type="button" data-focus-location="${escapeHtml(employee.userId)}">
        <span class="attendance-map-person-dot"></span>
        <span class="attendance-map-person-copy">
          <strong>${escapeHtml(employee.displayName || "Karyawan")}</strong>
          <small>${escapeHtml(employee.businessName)} · ${escapeHtml(relativeTime(employee.updatedAt))}</small>
          <em>${escapeHtml(statusLabel(employee))}</em>
        </span>
      </button>
    `).join("");
  }

  function fitToData(force = false) {
    if (closed || !map) return;
    const filterKey = activeBusinessId || "all";
    if (!force && fitted && fittedFilter === filterKey) return;
    const points = [];
    visibleLocations().forEach((employee) => points.push([employee.latitude, employee.longitude]));
    businesses
      .filter((business) => !activeBusinessId || business.id === activeBusinessId)
      .forEach((business) => {
        const latitude = Number(business?.location?.latitude);
        const longitude = Number(business?.location?.longitude);
        if (Number.isFinite(latitude) && Number.isFinite(longitude)) points.push([latitude, longitude]);
      });
    if (!points.length) {
      map.setView(DEFAULT_CENTER, DEFAULT_ZOOM);
    } else if (points.length === 1) {
      map.setView(points[0], 14);
    } else {
      map.fitBounds(L.latLngBounds(points), { padding: [36, 36], maxZoom: 15 });
    }
    fitted = true;
    fittedFilter = filterKey;
  }
}

function popupMarkup(employee) {
  const accuracy = Number.isFinite(Number(employee.accuracyMeters)) ? `${Math.round(Number(employee.accuracyMeters))}m` : "tidak diketahui";
  return `<div class="attendance-map-popup"><strong>${escapeHtml(employee.displayName || "Karyawan")}</strong><span>${escapeHtml(employee.businessName)}</span><small>${escapeHtml(relativeTime(employee.updatedAt))} · akurasi ${accuracy}</small><small>${escapeHtml(statusLabel(employee))}</small></div>`;
}

function statusLabel(employee) {
  if (employee.stale) return "Tidak aktif lebih dari 2 menit";
  if (employee.distanceMeters === null) return "Lokasi terbaru";
  if (employee.outside) return `Di luar radius · ${employee.distanceMeters}m`;
  if (employee.lowAccuracy) return `Akurasi rendah · ${employee.distanceMeters}m`;
  return `Dalam radius · ${employee.distanceMeters}m`;
}

function relativeTime(date) {
  if (!date) return "Belum ada data";
  const seconds = Math.max(0, Math.round((Date.now() - date.getTime()) / 1000));
  if (seconds < 10) return "Baru saja";
  if (seconds < 60) return `${seconds} detik lalu`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} menit lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  return date.toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value.toDate === "function") return value.toDate();
  if (typeof value.seconds === "number") return new Date(value.seconds * 1000);
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function employeeIcon(tone) {
  return L.divIcon({
    className: `attendance-map-marker is-${tone}`,
    html: "<span></span>",
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -12],
  });
}

function officeIcon() {
  return L.divIcon({
    className: "attendance-map-office-marker",
    html: "<span>YB</span>",
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -15],
  });
}
