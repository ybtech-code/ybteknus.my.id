import { deleteEmployeeLocation, saveEmployeeLocation } from "../../lib/firestore/repositories.js";
import { calculateDistanceMeters } from "../../lib/utils/geo.js";

const UPDATE_INTERVAL_MS = 30000;
const MIN_MOVE_METERS = 50;
const listeners = new Set();

let activeProfile = null;
let watchId = null;
let lastSentAt = 0;
let lastCoordinates = null;
let currentState = { status: "idle", message: "GPS belum aktif." };

function setState(status, message) {
  currentState = { status, message };
  listeners.forEach((listener) => {
    try { listener(currentState); } catch (error) { console.warn("[locationTracking] listener:", error?.message || error); }
  });
}

export function subscribeLocationTracking(listener) {
  listeners.add(listener);
  listener(currentState);
  return () => listeners.delete(listener);
}

export function getLocationTrackingState() {
  return currentState;
}

export function startLocationTracking(profile) {
  if (!profile?.uid || profile.role !== "employee") return currentState;
  const businessId = profile.selectedBusinessId || profile.businessIds?.[0] || "";
  if (!businessId) {
    setState("no-business", "Akun belum memiliki bisnis aktif untuk tracking lokasi.");
    return currentState;
  }
  if (watchId !== null && activeProfile?.uid === profile.uid) return currentState;
  if (!navigator.geolocation) {
    setState("unsupported", "Browser ini tidak mendukung GPS.");
    return currentState;
  }

  const previousProfile = activeProfile;
  stopLocationTracking();
  if (previousProfile?.uid && previousProfile.uid !== profile.uid) {
    deleteEmployeeLocation(previousProfile.uid).catch((error) => {
      console.warn("[locationTracking] delete previous:", error?.code || error?.message || error);
    });
  }
  activeProfile = profile;
  lastSentAt = 0;
  lastCoordinates = null;
  setState("requesting", "Meminta izin lokasi...");

  watchId = navigator.geolocation.watchPosition((position) => {
    if (!activeProfile) return;
    const { latitude, longitude, accuracy } = position.coords;
    const now = Date.now();
    const moved = !lastCoordinates || calculateDistanceMeters(latitude, longitude, lastCoordinates.latitude, lastCoordinates.longitude) >= MIN_MOVE_METERS;
    if (lastSentAt && now - lastSentAt < UPDATE_INTERVAL_MS && !moved) return;
    lastSentAt = now;
    lastCoordinates = { latitude, longitude };
    saveEmployeeLocation(activeProfile.uid, {
      organizationId: activeProfile.organizationId,
      businessId,
      displayName: activeProfile.displayName || activeProfile.email || "Karyawan",
      email: activeProfile.email || "",
      latitude,
      longitude,
      accuracyMeters: Math.round(accuracy),
      recordedAt: new Date(now).toISOString(),
      status: "active",
      source: "web",
    }).then(() => {
      setState("active", `Lokasi dibagikan · akurasi ${Math.round(accuracy)}m`);
    }).catch((error) => {
      console.warn("[locationTracking] save:", error?.code || error?.message || error);
      setState("error", "Lokasi gagal disimpan. Periksa koneksi atau izin Firestore.");
    });
  }, (error) => {
    if (error?.code === 1) {
      stopLocationTracking();
      setState("denied", "Izin lokasi ditolak. Aktifkan izin lokasi browser untuk tracking.");
      return;
    }
    setState("error", error?.code === 2 ? "Lokasi GPS tidak tersedia." : "GPS timeout. Mencoba lagi...");
  }, {
    enableHighAccuracy: true,
    timeout: 20000,
    maximumAge: 10000,
  });
  return currentState;
}

export function stopLocationTracking({ clearRemote = false } = {}) {
  const profile = activeProfile;
  if (watchId !== null && navigator.geolocation) navigator.geolocation.clearWatch(watchId);
  watchId = null;
  activeProfile = null;
  lastSentAt = 0;
  lastCoordinates = null;
  if (clearRemote && profile?.uid) {
    deleteEmployeeLocation(profile.uid).catch((error) => {
      console.warn("[locationTracking] delete:", error?.code || error?.message || error);
    });
  }
  setState("idle", "GPS belum aktif.");
}
