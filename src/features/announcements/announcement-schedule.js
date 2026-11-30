import { getDateKey } from "../../lib/utils/time.js";
import { weekdayKey } from "../schedules/schedule-calculations.js";

export const ANNOUNCEMENT_SCHEDULE_TYPES = Object.freeze([
  ["once", "Sekali pada tanggal"],
  ["daily", "Setiap hari dalam rentang"],
  ["weekly", "Hari tertentu dalam rentang"],
]);

export const ANNOUNCEMENT_WEEKDAYS = Object.freeze([
  ["monday", "Sen"],
  ["tuesday", "Sel"],
  ["wednesday", "Rab"],
  ["thursday", "Kam"],
  ["friday", "Jum"],
  ["saturday", "Sab"],
  ["sunday", "Min"],
]);

export function normalizeDurationSeconds(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 10;
  return Math.min(60, Math.max(5, Math.round(parsed)));
}

export function isAnnouncementDue(announcement, dateKey = getDateKey()) {
  if (!announcement || announcement.status !== "active") return false;
  const today = String(dateKey || "").slice(0, 10);
  const start = String(announcement.startDate || "").slice(0, 10);
  const end = String(announcement.endDate || start).slice(0, 10);
  if (!start || !today || today < start || today > end) return false;
  if (announcement.scheduleType === "once") return today === start;
  if (announcement.scheduleType === "daily") return true;
  if (announcement.scheduleType === "weekly") {
    return (announcement.weekdays || []).includes(weekdayKey(today));
  }
  return false;
}

export function formatAnnouncementSchedule(announcement) {
  if (!announcement) return "-";
  const start = String(announcement.startDate || "").slice(0, 10);
  const end = String(announcement.endDate || start).slice(0, 10);
  if (announcement.scheduleType === "daily") return `Harian · ${start}${end !== start ? ` s/d ${end}` : ""}`;
  if (announcement.scheduleType === "weekly") {
    const days = (announcement.weekdays || [])
      .map((day) => ANNOUNCEMENT_WEEKDAYS.find(([value]) => value === day)?.[1] || day)
      .join(", ");
    return `Mingguan · ${days || "-"} · ${start}${end !== start ? ` s/d ${end}` : ""}`;
  }
  return `Sekali · ${start}`;
}
