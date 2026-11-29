import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const read = (path) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");
const main = read("../../src/main.js");
const css = read("../../src/styles/main.css");
const rules = read("../../firestore.rules");
const repositories = read("../../src/lib/firestore/repositories.js");
const tracking = read("../../src/features/attendance/location-tracking.js");
const mapView = read("../../src/features/attendance/attendance-map-view.js");

describe("employee location tracking", () => {
  it("streams GPS while the employee app is open", () => {
    expect(tracking).toContain("navigator.geolocation.watchPosition");
    expect(tracking).toContain("navigator.geolocation.clearWatch");
    expect(tracking).toContain("UPDATE_INTERVAL_MS = 30000");
    expect(tracking).toContain("MIN_MOVE_METERS = 50");
    expect(tracking).toContain("saveEmployeeLocation(activeProfile.uid");
    expect(tracking).toContain("profile.role !== \"employee\"");
  });

  it("starts automatically and cleans up on sign-out", () => {
    expect(main).toContain("startLocationTracking(profile)");
    expect(main).toContain("stopLocationTracking({ clearRemote: true })");
    expect(main).toContain("data-location-tracking-status");
    expect(tracking).toContain("deleteEmployeeLocation(profile.uid)");
  });
});

describe("owner attendance map", () => {
  it("routes owner tracking to the Leaflet map instead of location settings", () => {
    expect(main).toContain("else if (profile.role === \"owner\") renderAttendanceMapPage(profile)");
    expect(main).toContain("async function renderAttendanceMapPage(profile)");
    expect(main).toContain("openAttendanceMap({");
    expect(main).not.toContain("else if (profile.role === \"owner\") openLocationSettings({ profile });\n  });\n  document.querySelector(\"[data-open-location]\")");
  });

  it("uses OpenStreetMap tiles and live Firestore locations", () => {
    expect(mapView).toContain("L.map(mapElement");
    expect(mapView).toContain("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png");
    expect(mapView).toContain("watchEmployeeLocations(profile.organizationId");
    expect(mapView).toContain("L.circle([latitude, longitude]");
    expect(mapView).toContain("data-focus-location");
    expect(mapView).toContain("STALE_AFTER_MS = 2 * 60 * 1000");
  });

  it("keeps tracking pages responsive", () => {
    expect(css).toContain(".attendance-map-layout");
    expect(css).toContain(".attendance-map-canvas");
    expect(css).toContain(".attendance-map-person.is-stale");
    expect(css).toContain("@media (max-width: 1100px)");
    expect(css).toContain(".employee-location-status[data-status=\"active\"]");
  });
});

describe("employee location storage", () => {
  it("stores one latest location document per employee", () => {
    expect(repositories).toContain('EMPLOYEE_LOCATIONS: "employeeLocations"');
    expect(repositories).toContain("export async function saveEmployeeLocation(userId, location)");
    expect(repositories).toContain("export async function deleteEmployeeLocation(userId)");
    expect(repositories).toContain("export function watchEmployeeLocations(organizationId, callback, onError)");
  });

  it("limits writes to employees and reads to owners in the same organization", () => {
    expect(rules).toContain("match /employeeLocations/{userId}");
    expect(rules).toContain("allow read: if isOwner()");
    expect(rules).toContain("currentUser().role == 'employee'");
    expect(rules).toContain("request.resource.data.businessId in currentUser().businessIds");
    expect(rules).toContain("request.resource.data.latitude >= -90");
    expect(rules).toContain("request.resource.data.longitude <= 180");
  });
});
