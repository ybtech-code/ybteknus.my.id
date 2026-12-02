import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { dateSpanDays, eachScheduleDate, groupEmployeeSchedules, groupSchedulesByEmployee, isScheduleEffective, pickActiveSchedule, weekdayKey } from "../../src/features/schedules/schedule-calculations.js";
import { isValidDateKey } from "../../src/features/schedules/schedule-service.js";

const read = (path) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");
const service = read("../../src/features/schedules/schedule-service.js");
const repositories = read("../../src/lib/firestore/repositories.js");
const view = read("../../src/features/schedules/schedule-view.js");
const employeeView = read("../../src/features/schedules/employee-schedule-view.js");
const main = read("../../src/main.js");
const css = read("../../src/styles/main.css");
const audit = read("../../api/audit-log.js");

describe("schedule effective helper", () => {
  it("rejects cancelled and future-effective schedules", () => {
    expect(isScheduleEffective({ date: "2026-11-25", status: "active", effectiveFrom: "2026-11-20" }, "2026-11-25")).toBe(true);
    expect(isScheduleEffective({ date: "2026-11-25", status: "cancelled" }, "2026-11-25")).toBe(false);
    expect(isScheduleEffective({ date: "2026-11-25", effectiveFrom: "2026-11-26" }, "2026-11-25")).toBe(false);
    expect(isScheduleEffective({ date: "2026-11-24", effectiveFrom: "2026-11-20" }, "2026-11-25")).toBe(false);
  });

  it("picks the latest deterministic active schedule", () => {
    const picked = pickActiveSchedule([
      { id: "old", date: "2026-11-25", businessId: "b1", effectiveFrom: "2026-11-20", createdAt: "2026-11-20T00:00:00.000Z" },
      { id: "new", date: "2026-11-25", businessId: "b1", effectiveFrom: "2026-11-25", createdAt: "2026-11-24T00:00:00.000Z" },
      { id: "future", date: "2026-11-25", businessId: "b1", effectiveFrom: "2026-11-26", createdAt: "2026-11-24T01:00:00.000Z" },
    ], { businessId: "b1", date: "2026-11-25" });
    expect(picked?.id).toBe("new");
  });
});

describe("schedule date range", () => {
  it("computes weekday keys and calendar span", () => {
    expect(weekdayKey("2026-11-26")).toBe("thursday");
    expect(weekdayKey("2026-11-28")).toBe("saturday");
    expect(dateSpanDays("2026-11-26", "2026-11-26")).toBe(1);
    expect(dateSpanDays("2026-11-26", "2026-11-27")).toBe(2);
    expect(dateSpanDays("2026-11-30", "2026-11-26")).toBeNull();
  });

  it("expands only selected weekdays and rejects ranges above 31 days", () => {
    expect(eachScheduleDate({ from: "2026-11-23", to: "2026-11-29", weekdays: ["monday", "wednesday", "friday"] }))
      .toEqual(["2026-11-23", "2026-11-25", "2026-11-27"]);
    expect(eachScheduleDate({ from: "2026-01-01", to: "2026-02-05", weekdays: ["monday"] })).toEqual([]);
  });
});

describe("owner schedule summary by employee", () => {
  it("groups schedules per employee with names and counts", () => {
    const groups = groupSchedulesByEmployee({
      employees: [{ id: "u1", displayName: "Budi" }, { id: "u2", email: "sari@example.com" }],
      schedules: [
        { id: "s1", userId: "u1", date: "2026-12-01", status: "active" },
        { id: "s2", userId: "u2", date: "2026-12-02", status: "cancelled" },
        { id: "s3", userId: "u1", date: "2026-12-03", status: "active" },
      ],
    });
    expect(groups).toHaveLength(2);
    expect(groups[0]).toMatchObject({ userId: "u1", label: "Budi" });
    expect(groups[0].schedules.map((schedule) => schedule.id)).toEqual(["s3", "s1"]);
    expect(groups[1]).toMatchObject({ userId: "u2", label: "sari@example.com" });
    expect(groups[1].schedules).toHaveLength(1);
  });

  it("filters the summary to one employee", () => {
    const groups = groupSchedulesByEmployee({
      employees: [{ id: "u1", displayName: "Budi" }, { id: "u2", displayName: "Sari" }],
      schedules: [
        { id: "s1", userId: "u1", date: "2026-12-01" },
        { id: "s2", userId: "u2", date: "2026-12-02" },
      ],
      employeeId: "u2",
    });
    expect(groups).toHaveLength(1);
    expect(groups[0].label).toBe("Sari");
  });

  it("wires an employee filter and grouped summary into the owner page", () => {
    expect(view).toContain("Jadwal per karyawan");
    expect(view).toContain('id="schedule-employee-filter"');
    expect(view).toContain("data-schedule-summary-list");
    expect(view).toContain("groupSchedulesByEmployee(");
    expect(view).toContain("renderScheduleSummary()");
    expect(view).toContain('employeeFilter?.addEventListener("change"');
    expect(view).toContain("scheduleSummaryList?.addEventListener(\"click\", handleScheduleListClick)");
    expect(css).toContain(".schedule-employee-panel { grid-column: 1 / -1; }");
  });
});

describe("bulk schedule assignment wiring", () => {
  it("provides a bulk service with conflict skipping", () => {
    expect(service).toContain("export async function assignShiftBulk(");
    expect(service).toContain("Sudah memiliki jadwal aktif pada tanggal ini.");
    expect(service).toContain("createSchedulesBatch(");
  });

  it("uses deterministic ids in a batch", () => {
    expect(repositories).toContain("writeBatch(db)");
    expect(repositories).toContain("function scheduleKey(");
  });

  it("uses simple employee checkboxes and reports results", () => {
    expect(view).toContain('class="task-assignee-list" id="assign-employees"');
    expect(view).toContain("data-assign-employee");
    expect(view).toContain("listEmployeesForBusiness(organizationId, assignmentBusinessId)");
    expect(view).not.toContain("data-assignee-all");
    expect(view).not.toContain("data-assignee-none");
    expect(view).toContain("Dilewati:");
  });

  it("uses deterministic range notifications", () => {
    expect(view).toContain("id: `schedule_range_${result.batchId}`");
    expect(audit).toContain('"schedule_range_assigned"');
  });

  it("validates real calendar dates and effective dates", () => {
    expect(isValidDateKey("2026-11-26")).toBe(true);
    expect(isValidDateKey("2026-13-99")).toBe(false);
    expect(service).toContain("Tanggal efektif tidak boleh setelah tanggal jadwal.");
  });

  it("supports range assignment with per-date skips and audit", () => {
    expect(service).toContain("export async function assignShiftRange(");
    expect(service).toContain("Rentang maksimal 31 hari kalender.");
    expect(service).toContain("Sudah memiliki jadwal aktif pada tanggal ini.");
    expect(view).toContain('id="assign-from"');
    expect(view).toContain('id="assign-to"');
    expect(view).toContain("data-range-weekday");
    expect(view).toContain("data-range-preview");
    expect(view).toContain("schedule_range_assigned");
  });

  it("supports editing and deleting shifts and schedules", () => {
    expect(service).toContain("updateShiftAssignment(");
    expect(service).toContain("deleteShiftAssignment(");
    expect(service).toContain("updateScheduleAssignment(");
    expect(service).toContain("deleteScheduleAssignment(");
    expect(repositories).toContain("export async function updateShift(");
    expect(repositories).toContain("export async function deleteShift(");
    expect(repositories).toContain("export async function updateSchedule(");
    expect(repositories).toContain("export async function deleteSchedule(");
    expect(view).toContain("data-shift-edit=");
    expect(view).toContain("data-schedule-edit=");
    expect(view).toContain("Jadwal karyawan");
  });

  it("auto-selects an available business for owners and admins", () => {
    expect(view).toContain("profile.selectedBusinessId || profile.businessIds?.[0] || null");
    expect(view).toContain("visibleBusinesses[0]?.id");
  });

  it("uses a separate required business selector for schedule assignment", () => {
    expect(view).toContain('id="assign-business" required');
    expect(view).toContain("let assignmentBusinessId = \"\"");
    expect(view).toContain("assignmentBusinessSelect.innerHTML = businessOptions");
    expect(view).toContain("shiftOptions(assignmentShifts)");
    expect(view).toContain("businessId: assignmentBusinessId");
    expect(view).toContain("Pilih bisnis terlebih dahulu.");
  });

  it("keeps shift and schedule scopes independent", () => {
    expect(view).toContain("const loadShifts = async () => {");
    expect(view).toContain("const loadAssignmentData = async () => {");
    expect(view).toContain("shiftBusinessId = businessSelect.value || null");
    expect(view).toContain("assignmentBusinessId = assignmentBusinessSelect.value || \"\"");
    expect(view).not.toContain("await load();");
  });

  it("opens the owner schedule workspace as a page with drawers", () => {
    expect(view).toContain("function schedulePageMarkup()");
    expect(view).toContain("function scheduleModalMarkup()");
    expect(view).toContain("data-schedule-open-shift");
    expect(view).toContain("data-schedule-open-assignment");
    expect(view).toContain("schedule-drawer-scrim");
    expect(main).toContain("async function renderSchedulePage(profile)");
    expect(main).toContain('if (profile.role === "owner") renderSchedulePage(profile);');
    expect(main).toContain("pageMode: true");
    expect(main).toContain("activeSchedulePage?.close()");
  });
});

describe("employee schedule viewer", () => {
  it("shows only active upcoming schedules grouped by month", () => {
    const grouped = groupEmployeeSchedules({
      from: "2026-11-26",
      schedules: [
        { id: "past", date: "2026-11-25", status: "active", effectiveFrom: "2026-11-01" },
        { id: "cancelled", date: "2026-11-30", status: "cancelled", effectiveFrom: "2026-11-01" },
        { id: "future-effective", date: "2026-12-01", status: "active", effectiveFrom: "2026-12-02" },
        { id: "nov", date: "2026-11-30", status: "active", effectiveFrom: "2026-11-01" },
        { id: "dec", date: "2026-12-01", status: "active", effectiveFrom: "2026-11-01" },
      ],
    });
    expect(grouped.total).toBe(2);
    expect(grouped.months).toHaveLength(2);
    expect(grouped.months[0]).toMatchObject({ key: "2026-11", count: 1 });
    expect(grouped.months[1]).toMatchObject({ key: "2026-12", count: 1 });
  });

  it("wires the Jadwal nav to a read-only full page", () => {
    expect(main).toContain('data-open-employee-schedule');
    expect(main).toContain("async function renderEmployeeSchedulePage(profile)");
    expect(main).toContain('mainClass: "employee-schedule-page-dashboard"');
    expect(main).toContain('mainId: "employee-schedule"');
    expect(main).toContain("renderEmployeeSchedulePage(profile)");
    expect(main).toContain("activeEmployeeSchedulePage?.close()");
    expect(employeeView).toContain("export async function openEmployeeScheduleViewer({ profile, mount = null, pageMode = false, onClose = null } = {})");
    expect(employeeView).toContain('overlay.className = pageMode ? "schedule-overlay employee-schedule-overlay employee-schedule-page" : "schedule-overlay employee-schedule-overlay"');
    expect(employeeView).toContain("(mount || document.body).append(overlay)");
    expect(employeeView).toContain("if (!pageMode && event.target === overlay) close();");
    expect(employeeView).toContain("return { close };");
    expect(employeeView).toContain("listEmployeeSchedules(profile.uid)");
    expect(employeeView).toContain("groupEmployeeSchedules(");
    expect(employeeView).not.toContain("data-schedule-edit=");
    expect(employeeView).not.toContain("data-schedule-delete=");
    expect(css).toContain(".employee-schedule-page-dashboard { max-width: 1600px; }");
    expect(css).toContain(".employee-schedule-overlay.employee-schedule-page { position: static;");
  });
});
