import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { formatAnnouncementSchedule, isAnnouncementDue, normalizeDurationSeconds } from "../../src/features/announcements/announcement-schedule.js";

const read = (path) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");
const repositories = read("../../src/lib/firestore/repositories.js");
const indexes = JSON.parse(read("../../firebase/indexes/firestore.indexes.json"));
const rules = read("../../firestore.rules");
const main = read("../../src/main.js");
const view = read("../../src/features/announcements/announcement-view.js");
const service = read("../../src/features/announcements/announcement-service.js");
const uploadApi = read("../../api/file-upload.js");
const uploadService = read("../../src/features/files/file-upload-service.js");
const audit = read("../../api/audit-log.js");
const css = read("../../src/styles/main.css");

describe("announcement data layer", () => {
  it("stores announcements in their own collection with CRUD helpers", () => {
    expect(repositories).toContain('ANNOUNCEMENTS: "announcements"');
    expect(repositories).toContain("export async function createAnnouncement");
    expect(repositories).toContain("export async function updateAnnouncement");
    expect(repositories).toContain("export async function deleteAnnouncement");
    expect(repositories).toContain("export async function markAnnouncementSeen");
    expect(repositories).toContain("export async function listAnnouncementsForOrganization");
    expect(repositories).toContain("export async function listAnnouncementsForUser");
    expect(repositories).toContain("seenBy: arrayUnion(userId)");
    expect(repositories).toContain('where("targetUserIds", "array-contains", userId)');
    expect(service).toContain("profile.businessIds || []");
    expect(repositories).toContain("if (!records.size && firstError) throw firstError;");
    expect(view).toContain('console.warn("[announcements] list:"');
    expect(view).toContain("Gagal memuat pengumuman.");
  });

  it("has indexes for owner and employee announcement queries", () => {
    const fields = (item) => item.fields.map((field) => `${field.fieldPath}:${field.order || field.arrayConfig}`).join(",");
    expect(indexes.indexes.some((item) => item.collectionGroup === "announcements" && fields(item) === "organizationId:ASCENDING,createdAt:DESCENDING")).toBe(true);
    expect(indexes.indexes.some((item) => item.collectionGroup === "announcements" && fields(item) === "organizationId:ASCENDING,status:ASCENDING,createdAt:DESCENDING")).toBe(true);
    expect(indexes.indexes.some((item) => item.collectionGroup === "announcements" && fields(item) === "organizationId:ASCENDING,status:ASCENDING,audience:ASCENDING,businessId:ASCENDING,createdAt:DESCENDING")).toBe(true);
    expect(indexes.indexes.some((item) => item.collectionGroup === "announcements" && fields(item) === "organizationId:ASCENDING,status:ASCENDING,audience:ASCENDING,targetUserIds:CONTAINS,createdAt:DESCENDING")).toBe(true);
  });

  it("uses owner-only upload signatures and audit actions", () => {
    expect(uploadApi).toContain("announcementId");
    expect(uploadApi).toContain('actor.role !== "owner"');
    expect(uploadApi).toContain('db.collection("announcements")');
    expect(uploadService).toContain('post("/api/file-upload", { announcementId');
    expect(audit).toContain('"announcement_created", "announcement_updated", "announcement_deleted"');
    expect(service).toContain('targetType: "announcement"');
    expect(service).toContain("announcement_created");
  });

  it("restricts announcement reads and employee writes in Firestore rules", () => {
    expect(rules).toContain("match /announcements/{announcementId}");
    expect(rules).toContain("resource.data.businessId in currentUser().businessIds");
    expect(rules).toContain("currentUser().uid in resource.data.targetUserIds");
    expect(rules).toContain('affectedKeys().hasOnly(["seenBy", "updatedAt"])');
  });
});

describe("owner announcement page", () => {
  it("wires the owner navigation and full page", () => {
    expect(main).toContain('openAnnouncementManager, showEmployeeAnnouncements');
    expect((main.match(/data-open-announcements/g) || []).length).toBeGreaterThanOrEqual(4);
    expect(main).toContain('key: "announcements"');
    expect(main).toContain('activeKey: "announcements"');
    expect(main).toContain('mainId: "announcements"');
    expect(main).toContain('icon: "megaphone"');
    expect(main).toContain("announcementPageRequest += 1");
    expect(main).toContain("activeAnnouncementPage?.close()");
    expect(view).toContain('pageMode ? "announcement-overlay announcement-page" : "announcement-overlay"');
    expect(view).toContain('pageMode ? "region" : "dialog"');
    expect(view).toContain("return { close };");
  });

  it("supports text and image announcements with duration and targeting", () => {
    expect(view).toContain('<option value="text">Teks</option>');
    expect(view).toContain('<option value="image">Gambar</option>');
    expect(view).toContain('<option value="selected">Sebagian / personal</option>');
    expect(view).toContain('name="scheduleType"');
    expect(view).toContain('name="durationSeconds"');
    expect(view).toContain("uploadAnnouncementImage({");
    expect(view).toContain("data.targetUserIds = formData.getAll(\"targetUserIds\")");
  });

  it("styles the page mode and locks mobile scroll only for the popup", () => {
    expect(css).toContain(".announcement-overlay.announcement-page { position: static;");
    expect(css).toContain(".announcement-popup-image");
    expect(css).toContain("body:has(.announcement-overlay:not(.announcement-page)) { overflow: hidden; }");
  });
});

describe("employee announcement popup", () => {
  it("opens once per session after the employee session resolves", () => {
    expect(main).toContain('profile.role === "employee" && !announcementSessions.has(profile.uid)');
    expect(main).toContain("showEmployeeAnnouncements(profile)");
    expect(main).toContain("announcementSessions.clear()");
    expect(view).toContain("openAnnouncementPopup(profile, announcements = [])");
    expect(view).toContain("!(item.seenBy || []).includes(profile.uid)");
    expect(view).toContain("markSeen(profile, announcement.id)");
  });

  it("renders image announcements as only an image and close button", () => {
    expect(view).toContain("announcement-modal-image");
    expect(view).toContain("announcement-popup-image");
    expect(view).toContain('<button class="icon-button announcement-close" aria-label="Tutup pengumuman">×</button>');
    expect(view).toContain("setTimeout(closeCurrent, normalizeDurationSeconds(announcement.durationSeconds) * 1000)");
  });

  it("renders text announcements in a text box", () => {
    expect(view).toContain("announcement-modal-text");
    expect(view).toContain("announcement-text-box");
    expect(view).toContain("announcement-popup-title");
  });
});

describe("announcement schedule helpers", () => {
  const base = { status: "active", startDate: "2026-11-30", endDate: "2026-11-30" };

  it("handles once announcements", () => {
    const announcement = { ...base, scheduleType: "once" };
    expect(isAnnouncementDue(announcement, "2026-11-30")).toBe(true);
    expect(isAnnouncementDue(announcement, "2026-12-01")).toBe(false);
    expect(formatAnnouncementSchedule(announcement)).toContain("Sekali · 2026-11-30");
  });

  it("handles daily announcements inside the date range", () => {
    const announcement = { ...base, scheduleType: "daily", endDate: "2026-12-02" };
    expect(isAnnouncementDue(announcement, "2026-11-30")).toBe(true);
    expect(isAnnouncementDue(announcement, "2026-12-02")).toBe(true);
    expect(isAnnouncementDue(announcement, "2026-12-03")).toBe(false);
  });

  it("handles weekly announcements and inactive records", () => {
    const announcement = { ...base, scheduleType: "weekly", endDate: "2026-12-06", weekdays: ["monday"] };
    expect(isAnnouncementDue(announcement, "2026-11-30")).toBe(true);
    expect(isAnnouncementDue(announcement, "2026-12-01")).toBe(false);
    expect(isAnnouncementDue({ ...announcement, status: "cancelled" }, "2026-11-30")).toBe(false);
  });

  it("clamps duration seconds", () => {
    expect(normalizeDurationSeconds("3")).toBe(5);
    expect(normalizeDurationSeconds("120")).toBe(60);
    expect(normalizeDurationSeconds("abc")).toBe(10);
  });
});
