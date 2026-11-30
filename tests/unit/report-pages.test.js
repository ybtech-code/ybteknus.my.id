import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const read = (path) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");

const main = read("../../src/main.js");
const reportView = read("../../src/features/reports/report-view.js");
const dailyReportView = read("../../src/features/reports/daily-report-view.js");
const attendanceView = read("../../src/features/attendance/attendance-view.js");
const css = read("../../src/styles/main.css");

describe("full-page report routes", () => {
  it("mounts the attendance report viewer into the workspace page", () => {
    expect(reportView).toContain('export async function openReportViewer({ profile, mount = null, pageMode = false, initialBusinessId = "", onClose = null })');
    expect(reportView).toContain('overlay.className = pageMode ? "report-overlay report-page" : "report-overlay";');
    expect(reportView).toContain('report-modal${pageMode ? " report-page-shell" : ""}');
    expect(reportView).toContain("if (pageMode && mount) mount.innerHTML = \"\";");
    expect(reportView).toContain("return { close };");
    expect(main).toContain("async function renderReportPage(profile)");
    expect(main).toContain("mount: main,");
    expect(main).toContain("pageMode: true,");
    expect(main).toContain('mainClass: "report-page-dashboard"');
  });

  it("mounts the daily report viewer for every role", () => {
    expect(dailyReportView).toContain('export async function openDailyReportViewer({ profile, mount = null, pageMode = false, initialBusinessId = "", onClose = null })');
    expect(dailyReportView).toContain('overlay.className = pageMode ? "daily-report-overlay daily-report-page" : "daily-report-overlay";');
    expect(dailyReportView).toContain('daily-report-modal${pageMode ? " daily-report-page-shell" : ""}');
    expect(dailyReportView).toContain("if (pageMode && mount) mount.innerHTML = \"\";");
    expect(main).toContain("async function renderDailyReportPage(profile)");
    expect(main).toContain('mainClass: "daily-report-page-dashboard"');
    expect(main).toContain("onOpenDailyReport: () => renderDailyReportPage(profile)");
    expect(attendanceView).toContain("onOpenDailyReport");
  });

  it("routes sidebar and dashboard actions to full pages", () => {
    expect(main).toContain('data-open-reports]").forEach((button) => button.addEventListener("click", (event) => { event.preventDefault(); renderReportPage(profile); })');
    expect(main).toContain('data-open-daily-report]").forEach((button) => button.addEventListener("click", (event) => { event.preventDefault(); renderDailyReportPage(profile); })');
    expect(main).toContain("function wireWorkspacePageNav(profile, activeKey)");
    expect(main).toContain("data-page-key=");
  });

  it("styles page mode without locking body scroll or modal height", () => {
    expect(css).toContain(".report-overlay.report-page, .daily-report-overlay.daily-report-page { position: static;");
    expect(css).toContain("max-height: none; overflow: visible; padding: 0; box-shadow: none;");
    expect(css).toContain(".report-overlay.report-page .report-table-wrap { max-height: none; }");
    expect(css).toContain("body:has(.daily-report-overlay:not(.daily-report-page)) { overflow: hidden; }");
    expect(css).not.toContain("body:has(.daily-report-overlay) { overflow: hidden; }");
  });
});
