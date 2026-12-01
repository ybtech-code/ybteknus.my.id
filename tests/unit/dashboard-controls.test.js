import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { setBusy, updateBusyLabel } from "../../src/lib/utils/html.js";

const main = readFileSync(fileURLToPath(new URL("../../src/main.js", import.meta.url)), "utf8");
const css = readFileSync(fileURLToPath(new URL("../../src/styles/main.css", import.meta.url)), "utf8");
const attendanceView = readFileSync(fileURLToPath(new URL("../../src/features/attendance/attendance-view.js", import.meta.url)), "utf8");

describe("dashboard control wiring", () => {
  it("wires owner hero CTA to task manager", () => {
    expect(main).toContain('data-open-tasks><i data-lucide="plus"></i> Buat tugas baru</button>');
  });

  it("wires attendance report and business panel actions", () => {
    expect(main).toContain('data-open-reports><span>Lihat laporan</span>');
    expect(main).toContain('data-open-businesses aria-label="Kelola bisnis"');
    expect(main).toContain('querySelectorAll("[data-open-businesses]")');
    expect(main).toContain('querySelectorAll("[data-open-reports]")');
  });

  it("wires activity filter", () => {
    expect(main).toContain('data-activity-filter aria-label="Filter aktivitas"');
    expect(main).toContain("function wireActivityFilter()");
  });

  it("wires date filters for all dashboard roles", () => {
    expect((main.match(/wireDateFilters\(profile/g) || []).length).toBeGreaterThanOrEqual(3);
    expect(main).toContain("function wireDateFilters(");
  });

  it("keeps owner dashboard labels tied to the selected date and business scope", () => {
    expect(main).toContain("data-metric-attendance-label");
    expect(main).toContain("data-metric-attendance-context");
    expect(main).toContain("data-business-summary-label");
    expect(main).toContain("data-chart-x");
    expect(main).toContain("data-chart-point");
    expect(main).toContain("dashboardScopeCopy(profile, roleView.subtitle)");
    expect(main).not.toContain('peopleValue: "48"');
  });

  it("points employee schedule link to an existing target", () => {
    expect(main).toContain('href="#employee-schedule"');
    expect(main).toContain('id="employee-schedule"');
  });

  it("opens employee request, schedule, and task cards as full pages", () => {
    expect(main).toContain('querySelectorAll("[data-open-requests]")');
    expect(main).toContain('querySelectorAll("[data-open-tasks]")');
    expect(main).toContain('querySelectorAll("[data-open-employee-schedule]")');
    expect(main).toContain("renderRequestPage(profile)");
    expect(main).toContain("renderEmployeeSchedulePage(profile)");
    expect((main.match(/renderTaskPage\(profile\)/g) || []).length).toBeGreaterThanOrEqual(2);
  });

  it("keeps a separated sticky sidebar header and footer without numeric badges", () => {
    expect((main.match(/class="sidebar-header"/g) || []).length).toBeGreaterThanOrEqual(6);
    expect(css).toContain("--sidebar-pad-x: 16px; --sidebar-pad-top: 28px; --sidebar-pad-bottom: 18px");
    expect(css).toContain(".sidebar-header { position: sticky; top: calc(var(--sidebar-pad-top) * -1); z-index: 3; background: var(--sidebar-bg);");
    expect(css).toContain("border-bottom: 1px solid #344144; box-shadow: 0 6px 14px rgba(24,34,37,.28);");
    expect(css).toContain(".sidebar-bottom { position: sticky; bottom: calc(var(--sidebar-pad-bottom) * -1); z-index: 3;");
    expect(css).toContain("border-top: 1px solid #344144; box-shadow: 0 -6px 14px rgba(24,34,37,.28);");
    expect(css).toContain(".main-nav { position: relative; z-index: 1; padding: 22px 0 120px; }");
    expect(css).toContain(".sidebar-bottom > .nav-item + .profile-mini { border-top: 1px solid #344144;");
    expect(main).not.toMatch(/<b>\d{2}<\/b>/);
    expect(main).not.toContain('${profile?.role === "owner" ? "06" : "04"}');
  });

  it("sticks the dashboard topbar on desktop and keeps the mobile rule", () => {
    expect(css).toContain("@media (min-width: 721px) { .topbar { position: sticky; top: 0; z-index: 18; box-shadow: 0 6px 14px rgba(24,34,37,.08); } }");
    expect(css).toContain(".topbar { position: sticky; top: 0; z-index: 18; }");
    expect(css).toContain(".sidebar { position: fixed; z-index: 20;");
  });

  it("uses a time-aware greeting for all dashboards", () => {
    expect(main).not.toContain("Good morning");
    expect((main.match(/\$\{getGreeting\(\)\},<br>/g) || []).length).toBe(3);
  });

  it("marks the dashboard busy while refreshing", () => {
    expect(main).toContain('setRegionBusy(document.querySelector(".dashboard"))');
  });

  it("switches the employee attendance CTA after check-in and check-out", () => {
    expect(main).toContain("data-employee-attendance-cta-label");
    expect(main).toContain('setEmployeeAttendanceCta("check-out", "Check-out sekarang")');
    expect(main).toContain('setEmployeeAttendanceCta("selesai", "Absensi selesai")');
    expect(main).toContain('focusType: employeeAttendanceCtaMode === "check-out" ? "check-out" : "check-in"');
    expect(main).toContain("getAttendanceDate(event) === getLocalDateKey()");
    expect(css).toContain(".employee-attendance-card .primary-button:disabled");
  });

  it("forwards the dashboard focus target and refresh callback to the modal", () => {
    expect(attendanceView).toContain("openAttendancePanel({ profile, focusType, onChange, onOpenDailyReport })");
    expect(attendanceView).toContain("is-suggested");
    expect(attendanceView).toContain("onChange?.()");
  });

  it("shows the employee workplace name in the sidebar", () => {
    expect(main).toContain("data-employee-business-sidebar");
    expect(main).toContain('document.querySelectorAll("[data-employee-business], [data-employee-business-sidebar]")');
    expect(main).toContain('setEmployeeBusinessLabel(business?.name || "Bisnis aktif")');
    expect(main).toContain('setEmployeeBusinessLabel("Belum ada bisnis")');
    expect(css).toContain(".employee-business-label span { min-width: 0; overflow-wrap: anywhere; }");
  });
});

describe("loading motion foundation", () => {
  it("defines reusable busy and reduced-motion styles", () => {
    expect(css).toContain("@keyframes yb-spin");
    expect(css).toContain(".is-busy");
    expect(css).toContain(".is-region-busy");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
  });

  it("keeps mobile modals within the viewport", () => {
    expect(css).toContain(".activity-event > div { min-width: 0; }");
    expect(css).toContain(".daily-report-error:empty, .daily-report-message:empty { display: none; }");
    expect(css).toContain(".daily-report-close { width: 44px");
  });

  it("prevents iPhone horizontal overflow and zoom in employee modals", () => {
    expect(css).toContain(".request-row > div, .request-person, .request-row span, .request-row small, .request-status, .request-actions, .daily-report-task strong, .daily-report-file strong, .daily-report-message, .daily-report-task-report { min-width: 0; overflow-wrap: anywhere; }");
    expect(css).toContain(".request-modal input, .request-modal select, .request-modal textarea, .daily-report-modal input, .daily-report-modal select, .daily-report-modal textarea { font-size: 16px !important; }");
    expect(css).toContain("body:has(.sidebar.open), body:has(.request-overlay:not(.request-page)), body:has(.daily-report-overlay:not(.daily-report-page)) { overflow: hidden; }");
    expect(css).toContain(".file-modal, .daily-report-modal { --modal-gutter: 16px;");
    expect(css).toContain(".daily-report-modal { width: 100%; max-width: none; min-height: 100vh; min-height: 100dvh; max-height: none; overscroll-behavior: contain;");
    expect(css).toContain(".daily-report-overlay { padding: 0; place-items: stretch; }");
  });

  it("sets and restores busy control state", () => {
    const classes = new Set();
    const attributes = new Map();
    const button = {
      innerHTML: "Kirim <span>→</span>",
      disabled: false,
      textContent: "",
      classList: { add: (name) => classes.add(name), remove: (name) => classes.delete(name) },
      setAttribute: (name, value) => attributes.set(name, value),
      removeAttribute: (name) => attributes.delete(name),
    };
    const restore = setBusy(button, "Mengunggah 0%");
    expect(button.disabled).toBe(true);
    expect(button.textContent).toBe("Mengunggah 0%");
    expect(classes.has("is-busy")).toBe(true);
    expect(attributes.get("aria-busy")).toBe("true");
    updateBusyLabel(button, "Mengunggah 50%");
    expect(button.textContent).toBe("Mengunggah 50%");
    restore();
    expect(button.disabled).toBe(false);
    expect(button.innerHTML).toBe("Kirim <span>→</span>");
    expect(classes.has("is-busy")).toBe(false);
    expect(attributes.has("aria-busy")).toBe(false);
  });
});
