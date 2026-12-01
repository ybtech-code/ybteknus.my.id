import { describe, expect, it, vi } from "vitest";

vi.mock("../../src/lib/firestore/repositories.js", () => ({}));

import {
  averageChartPercent,
  buildChartSeries,
  buildRecentActivity,
  buildViewModel,
} from "../../src/features/dashboard/dashboard-service.js";

describe("dashboard chart data", () => {
  it("marks days without schedules as N/A and excludes them from the average", () => {
    const series = buildChartSeries([], [], "2026-12-01");

    expect(series).toHaveLength(7);
    expect(series.every((item) => item.percent === null && item.hasSchedule === false)).toBe(true);
    expect(averageChartPercent(series)).toBeNull();
  });

  it("keeps scheduled attendance data and averages only real values", () => {
    const series = buildChartSeries(
      [{ attendanceDate: "2026-12-01", userId: "u1", attendanceStatus: "hadir" }],
      [{ date: "2026-12-01", userId: "u1", businessId: "b1", status: "active" }],
      "2026-12-01",
    );

    expect(series.at(-1)).toMatchObject({ hasSchedule: true, percent: 100 });
    expect(series.slice(0, -1).every((item) => item.percent === null)).toBe(true);
    expect(averageChartPercent(series)).toBe(100);
  });
});

describe("dashboard activity data", () => {
  it("uses real actors and localized status metadata", () => {
    const activity = buildRecentActivity({
      tasks: [{ title: "Cek stok", businessId: "b1", status: "assigned", createdAt: "2026-12-01T01:00:00Z", createdBy: "owner1" }],
      reports: [{ description: "Laporan cabang", businessId: "b1", status: "submitted", createdAt: "2026-12-01T02:00:00Z", userId: "u1" }],
      requests: [],
      registrations: [{ name: "Rina", businessId: "b1", createdAt: "2026-12-01T03:00:00Z" }],
      businesses: [{ id: "b1", name: "Cabang A" }],
      actorNames: new Map([["owner1", "Sari"], ["u1", "Budi"]]),
    });

    expect(activity[0]).toMatchObject({ actor: "Rina", statusLabel: "Perlu review" });
    expect(activity.find((item) => item.status === "submitted")).toMatchObject({
      actor: "Budi",
      statusLabel: "Menunggu review",
      statusGroup: "review",
      statusTone: "review",
      statusIcon: "alert-circle",
    });
    expect(activity.find((item) => item.status === "assigned")).toMatchObject({
      actor: "Sari",
      statusLabel: "Ditugaskan",
      statusGroup: "assigned",
    });
  });
});

describe("dashboard employee metrics", () => {
  it("counts only active employees in the people metric and business health", () => {
    const viewModel = buildViewModel({
      businesses: [{ id: "b1", name: "Cabang A", status: "active", location: { city: "Bandung" } }],
      employees: [
        { id: "u1", status: "active", businessIds: ["b1"] },
        { id: "u2", status: "inactive", businessIds: ["b1"] },
      ],
      attendanceToday: [],
      attendanceWeek: [],
      schedulesToday: [],
      schedulesWeek: [],
      registrations: [],
      requests: [],
      tasks: [],
      reports: [],
      today: "2026-12-01",
    });

    expect(viewModel.metrics.people).toBe(1);
    expect(viewModel.businessHealth[0].people).toBe(1);
  });
});
