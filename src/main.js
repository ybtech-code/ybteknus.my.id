import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/bebas-neue/400.css";
import "./styles/main.css";
import "./lib/firebase/firebase.js";
import { subscribeToAuth, signOutUser } from "./features/auth/auth-service.js";
import { renderAuthScreen, stopBusinessWatcher } from "./features/auth/auth-view.js";
import { openScheduleManager } from "./features/schedules/schedule-view.js";
import { openEmployeeScheduleViewer } from "./features/schedules/employee-schedule-view.js";
import { openAttendancePanel, openLocationSettings } from "./features/attendance/attendance-view.js";
import { openAttendanceMap } from "./features/attendance/attendance-map-view.js";
import { startLocationTracking, stopLocationTracking, subscribeLocationTracking } from "./features/attendance/location-tracking.js";
import { openBusinessManager } from "./features/businesses/business-view.js";
import { openRegistrationManager } from "./features/users/registration-view.js";
import { openOwnerManager } from "./features/owners/owner-view.js";
import { openAdminManager } from "./features/admins/admin-view.js";
import { openEmployeeManager } from "./features/employees/employee-view.js";
import { openRequestManager } from "./features/requests/request-view.js";
import { openTaskManager } from "./features/tasks/task-view.js";
import { openAuditViewer } from "./features/audit-trail/audit-view.js";
import { openReportViewer } from "./features/reports/report-view.js";
import { openDailyReportViewer } from "./features/reports/daily-report-view.js";
import { initNotificationBadges, stopNotificationBadges } from "./features/notifications/notification-view.js";
import { openProfileEditor } from "./features/employees/profile-editor.js";
import { profileAvatarContent, profileAvatarMarkup, profileIdentityMarkup, profileInitials, profileRoleLabel } from "./features/users/profile-identity.js";
import { openFileManager } from "./features/files/file-view.js";
import { openAnnouncementManager, showEmployeeAnnouncements } from "./features/announcements/index.js";
import { switchOrganization } from "./features/organization/organization-service.js";
import { syncDeadlineNotifications } from "./features/notifications/notification-service.js";
import { logAuditSafe } from "./features/audit-trail/index.js";
import { averageChartPercent, loadAdminDashboardData, loadOwnerDashboardData } from "./features/dashboard/dashboard-service.js";
import { createOrganization, getBusiness, getOrganization, getShift, getUserProfile, listAttendance, listBusinessesForOrganization, listEmployeeSchedules, listMembershipsForUser, listOrganizationsForOwner, listTasksForUser, updateUserProfile, watchUserProfile } from "./lib/firestore/repositories.js";
import { formatInAppZone, getDateKey, getGreeting } from "./lib/utils/time.js";
import { setRegionBusy } from "./lib/utils/html.js";
import { pickActiveSchedule } from "./features/schedules/schedule-calculations.js";
import { can as hasPermission, canAny as hasAnyPermission } from "./features/permissions/permission-service.js";
import { createIcons, Menu, X, ChevronDown, Bell, LayoutDashboard, Building2, Users, UserCog, FileText, CalendarDays, Clock3, ClipboardCheck, FileBarChart2, Settings2, ArrowUpRight, ArrowDownRight, MoreHorizontal, MapPin, Check, AlertCircle, CircleDashed, Search, Plus, LogOut, ShieldCheck, FolderOpen, Megaphone } from "lucide";

const app = document.querySelector("#app");
const auditedLogins = new Set();
let stopStatusWatcher = null;
const activityFilters = [
  { value: "all", label: "Semua aktivitas" },
  { value: "done", label: "Selesai" },
  { value: "review", label: "Perlu review" },
  { value: "assigned", label: "Ditugaskan" },
];
let selectedDateKey = getLocalDateKey();
let dashboardViewModel = null;
let activityFilter = "all";
let employeeAttendanceCtaMode = "check-in";
let activeTaskPage = null;
let taskPageRequest = 0;
let activeSchedulePage = null;
let schedulePageRequest = 0;
let activeAttendanceMap = null;
let attendanceMapRequest = 0;
let activeReportPage = null;
let reportPageRequest = 0;
let activeDailyReportPage = null;
let dailyReportPageRequest = 0;
let activeAnnouncementPage = null;
let announcementPageRequest = 0;
let activeRequestPage = null;
let requestPageRequest = 0;
let activeEmployeeSchedulePage = null;
let employeeSchedulePageRequest = 0;
const announcementSessions = new Set();
let stopLocationStatusWatcher = null;

function renderDashboard(profile) {
  if (profile?.role !== "employee") {
    stopLocationTracking();
    stopLocationStatusWatcher?.();
    stopLocationStatusWatcher = null;
  }
  if (profile?.role === "employee") renderEmployeeDashboard(profile);
  else if (profile?.role === "admin") renderAdminDashboard(profile);
  else if (profile?.role !== "owner") renderUnknownRoleState(profile);
  else renderOwnerDashboard(profile);
  wireProfileAvatarFallback(profile);
}

function dashboardScopeLabel(profile) {
  if (profile?.selectedBusinessName) return profile.selectedBusinessName;
  if (profile?.selectedBusinessId) return "Bisnis terpilih";
  return profile?.role === "admin" ? "Bisnis ditugaskan" : "Semua bisnis";
}

function dashboardScopeCopy(profile, fallback) {
  if (!profile?.selectedBusinessId) return fallback;
  return `Ringkasan operasional ${dashboardScopeLabel(profile)} dalam satu pandangan.`;
}

function renderOwnerDashboard(profile) {
  const firstName = profile?.displayName?.split(" ")[0] || "there";
  const roleView = {
    owner: { subtitle: "Semua yang perlu Anda tahu tentang seluruh operasional hari ini, dalam satu pandangan.", people: "KARYAWAN AKTIF" },
    admin: { subtitle: "Pantau karyawan, jadwal, dan pekerjaan yang membutuhkan tindakan.", people: "TIM DI BISNIS" },
    employee: { subtitle: "Lihat jadwal, absensi, dan pekerjaan yang perlu diselesaikan hari ini.", people: "TUGAS SAYA" },
  }[profile?.role] || { subtitle: "Ringkasan operasional Anda.", people: "KARYAWAN AKTIF" };
  const scopeName = dashboardScopeLabel(profile);
  app.innerHTML = `
  <div class="app-shell">
    <a class="skip-link" href="#overview">Lewati ke konten</a>
    <aside class="sidebar" id="sidebar" aria-label="Menu utama">
      <div class="sidebar-header">
        ${profileIdentityMarkup(profile)}

        <div class="workspace-select">
          <span>WORKSPACE</span>
          <button class="business-switcher" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="business-switcher-menu" data-business-switcher><span><i data-lucide="building-2"></i> <b data-business-switcher-label aria-live="polite">${escapeHtml(dashboardScopeLabel(profile))}</b></span><i data-lucide="chevron-down"></i></button><div class="business-switcher-menu" id="business-switcher-menu" role="group" aria-label="Pilih bisnis" data-business-switcher-menu hidden></div>
        </div>
      </div>

      <nav class="main-nav" aria-label="Navigasi utama">
        <a class="nav-item active" href="#overview" aria-current="page"><i data-lucide="layout-dashboard"></i><span>Overview</span></a>
        <a class="nav-item" href="#businesses" data-open-businesses><i data-lucide="building-2"></i><span>Bisnis</span></a>
       <a class="nav-item" href="#people" data-open-registrations><i data-lucide="users"></i><span>Registrasi</span></a>
        ${profile?.role === "owner" ? '<a class="nav-item" href="#employees" data-open-employees-owner><i data-lucide="users"></i><span>Karyawan</span></a>' : ""}
        ${profile?.role === "owner" ? '<a class="nav-item" href="#owners" data-open-owners><i data-lucide="users"></i><span>Owners</span></a>' : ""}
        ${profile?.role === "owner" ? '<a class="nav-item" href="#admins" data-open-admins><i data-lucide="user-cog"></i><span>Admins</span></a>' : ""}
       <a class="nav-item" href="#requests" data-open-requests><i data-lucide="file-text"></i><span>Pengajuan</span></a>
       <a class="nav-item" href="#attendance" data-open-attendance><i data-lucide="clock-3"></i><span>Tracking karyawan</span></a>
       <a class="nav-item" href="#schedules" data-open-schedules><i data-lucide="calendar-days"></i><span>Jadwal & shift</span></a>
       <a class="nav-item" href="#tasks" data-open-tasks><i data-lucide="clipboard-check"></i><span>Tugas</span></a>
        <a class="nav-item" href="#reports" data-open-reports><i data-lucide="file-bar-chart-2"></i><span>Laporan</span></a>
        <a class="nav-item" href="#daily-report" data-open-daily-report><i data-lucide="file-text"></i><span>Laporan harian</span></a>
        <a class="nav-item" href="#audit" data-open-audit><i data-lucide="shield-check"></i><span>Audit trail</span></a>
        <a class="nav-item" href="#announcements" data-open-announcements><i data-lucide="megaphone"></i><span>Pengumuman</span></a>
        <div class="org-switch-wrap"><button class="nav-item org-switch-button" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="org-switch-menu" data-org-switch><i data-lucide="building-2"></i><span data-org-label>Memuat organization...</span><i data-lucide="chevron-down"></i></button><div class="org-switch-menu" id="org-switch-menu" role="group" aria-label="Pilih organization" data-org-menu hidden></div></div>
        <a class="nav-item" href="#files" data-open-files><i data-lucide="folder-open"></i><span>File</span></a>
      </nav>

      <div class="sidebar-bottom">
        <a class="nav-item" href="#settings" data-open-location><i data-lucide="settings-2"></i><span>Lokasi & radius</span></a>
        <div class="profile-mini">
          ${profileAvatarMarkup(profile, "avatar")}
          <div><strong data-profile-name>${profile?.displayName || "User"}</strong><span data-profile-role>${profileRoleLabel(profile)}</span></div>
          <button class="icon-button" data-sign-out aria-label="Keluar"><i data-lucide="log-out"></i></button>
        </div>
      </div>
    </aside>

    <div class="content-wrap">
      <header class="topbar">
        <button class="icon-button menu-trigger" type="button" data-sidebar-open aria-label="Buka menu" aria-controls="sidebar" aria-expanded="false"><i data-lucide="menu"></i></button>
        <div class="breadcrumb"><span>Workspace</span><i data-lucide="chevron-down"></i><strong>${escapeHtml(profile?.selectedBusinessId ? scopeName : "Overview")}</strong></div>
        <div class="topbar-actions">
          <button class="date-filter" type="button" aria-haspopup="dialog" aria-label="Pilih tanggal data dashboard"><i data-lucide="calendar-days"></i><span data-dashboard-date>Memuat tanggal...</span><i data-lucide="chevron-down"></i></button>
          <button class="icon-button notification-button" type="button" aria-label="Notifikasi"><i data-lucide="bell"></i><span></span></button>
          ${profileAvatarMarkup(profile, "avatar avatar-top")}
        </div>
      </header>

      <main class="dashboard" id="overview">
        <section class="hero-row">
          <div>
            <p class="eyebrow" data-dashboard-eyebrow>Memuat tanggal...</p>
            <h1>${getGreeting()},<br><em>${firstName}.</em></h1>
            <p class="hero-copy" data-dashboard-scope>${escapeHtml(dashboardScopeCopy(profile, roleView.subtitle))}</p>
          </div>
          <button class="primary-button" data-open-tasks><i data-lucide="plus"></i> Buat tugas baru</button>
        </section>

        <section class="metric-grid" aria-label="Ringkasan metrik">
          <article class="metric-card metric-dark">
            <div class="metric-head"><span data-metric-attendance-label>KEHADIRAN HARI INI</span><i data-lucide="clock-3"></i></div>
            <div class="metric-value" data-metric-attendance>—</div>
            <div class="metric-foot"><span class="trend positive" data-metric-attendance-foot><i data-lucide="arrow-up-right"></i> —</span><span data-metric-attendance-context>data hari ini</span></div>
          </article>
          <article class="metric-card">
            <div class="metric-head"><span>${roleView.people}</span><i data-lucide="users"></i></div>
            <div class="metric-value" data-metric-people>—</div>
            <div class="metric-foot"><span class="trend neutral" data-metric-people-foot>—</span><span>${profile?.role === "employee" ? "penugasan" : "total anggota"}</span></div>
          </article>
          <article class="metric-card metric-lime">
            <div class="metric-head"><span>TUGAS BERJALAN</span><i data-lucide="clipboard-check"></i></div>
            <div class="metric-value" data-metric-tasks>—</div>
            <div class="metric-foot"><span class="trend dark-trend" data-metric-tasks-foot><i data-lucide="arrow-down-right"></i> —</span><span>sedang berjalan</span></div>
          </article>
          <article class="metric-card">
            <div class="metric-head"><span>MENUNGGU REVIEW</span><i data-lucide="alert-circle"></i></div>
            <div class="metric-value" data-metric-reviews>—</div>
            <div class="metric-foot"><span class="trend warning" data-metric-reviews-foot>—</span><span>perlu tindakan</span></div>
          </article>
        </section>

        <section class="content-grid">
          <article class="panel attendance-panel">
            <div class="panel-heading"><div><h2>Attendance pulse</h2><p>Performa kehadiran lintas bisnis</p></div><button class="text-button" data-open-reports><span>Lihat laporan</span><i data-lucide="arrow-up-right"></i></button></div>
            <div class="chart-wrap">
              <div class="chart-y"><span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0</span></div>
              <div class="chart-area"><div class="chart-grid-lines"><i></i><i></i><i></i><i></i><i></i></div><svg class="attendance-chart" viewBox="0 0 640 210" preserveAspectRatio="none" role="img" aria-label="Grafik kehadiran mingguan"><title>Grafik kehadiran mingguan</title><line class="chart-target" x1="0" y1="39" x2="640" y2="39"></line><path class="chart-fill" data-chart-fill d="M0 210 L640 210 L0 210Z"></path><path class="chart-line" data-chart-line d="M0 210 L640 210"></path><circle data-chart-point cx="0" cy="210" r="5" style="display:none"></circle></svg><div class="chart-x" data-chart-x></div></div>
            </div>
            <div class="chart-legend"><span><i class="legend-dot lime"></i>Hadir</span><span><i class="legend-dot navy"></i>Target 90%</span><strong><span data-chart-average>—</span> <small data-chart-average-label>rata-rata 7 hari</small></strong></div>
          </article>

          <article class="panel business-panel">
            <div class="panel-heading"><div><h2>Business health</h2><p data-business-summary-label>Ringkasan hari ini</p></div><button class="icon-button" data-open-businesses aria-label="Kelola bisnis"><i data-lucide="more-horizontal"></i></button></div>
            <div class="business-list" data-business-list><div class="role-empty-state"><strong>Memuat bisnis...</strong><span>Ringkasan performa akan muncul di sini.</span></div></div>
          </article>
        </section>

        <section class="bottom-grid">
          <article class="panel activity-panel">
            <div class="panel-heading"><div><h2>Recent activity</h2><p>Aktivitas terbaru dari semua bisnis</p></div><button class="filter-button" type="button" data-activity-filter aria-label="Filter aktivitas"><span data-activity-filter-label aria-live="polite">Semua aktivitas</span><i data-lucide="chevron-down"></i></button></div>
            <div class="activity-table" data-activity-list><div class="role-empty-state"><strong>Memuat aktivitas...</strong><span>Aktivitas terbaru akan muncul di sini.</span></div></div>
          </article>
          <aside class="quick-panel"><div class="quick-label">QUICK ACTIONS</div><h2>Keep the<br><em>momentum.</em></h2><p>Beberapa hal yang bisa Anda selesaikan sekarang.</p><button class="quick-action" data-open-registrations><span class="quick-action-icon"><i data-lucide="users"></i></span><span><strong>Review registrations</strong><small data-quick-registrations>0 karyawan menunggu</small></span><i data-lucide="arrow-up-right"></i></button><button class="quick-action" data-open-tasks><span class="quick-action-icon"><i data-lucide="file-bar-chart-2"></i></span><span><strong>Check pending reports</strong><small data-quick-reports>0 laporan perlu review</small></span><i data-lucide="arrow-up-right"></i></button></aside>
        </section>
      </main>
    </div>
  </div>
  `;

  renderDashboardIcons();
  wireProfileEditor(profile);
  wireBusinessSwitcher(profile, () => refreshDashboard(profile));
  initNotificationBadges(profile);
  refreshDashboard(profile);
  wireDashboardChrome();

  document.querySelector("[data-open-schedules]").addEventListener("click", (event) => {
    event.preventDefault();
    if (profile.role === "owner") renderSchedulePage(profile);
    else openScheduleManager({ profile });
  });
  document.querySelectorAll("[data-open-businesses]").forEach((button) => button.addEventListener("click", (event) => {
    event.preventDefault();
    if (profile.role === "owner") openBusinessManager({ profile });
  }));
  document.querySelectorAll("[data-open-registrations]").forEach((button) => button.addEventListener("click", (event) => {
    event.preventDefault();
    if (profile.role === "owner") openRegistrationManager({ profile });
  }));
  document.querySelectorAll("[data-open-employees-owner]").forEach((button) => button.addEventListener("click", (event) => {
    event.preventDefault();
    if (profile.role === "owner") openEmployeeManager({ profile });
  }));
  document.querySelector("[data-open-owners]")?.addEventListener("click", (event) => {
    event.preventDefault();
    if (profile.role === "owner") openOwnerManager({ profile });
  });
  document.querySelector("[data-open-admins]")?.addEventListener("click", (event) => {
    event.preventDefault();
    if (profile.role === "owner") openAdminManager({ profile });
  });
  document.querySelectorAll("[data-open-requests]").forEach((button) => button.addEventListener("click", (event) => { event.preventDefault(); openRequestManager({ profile }); }));
  document.querySelectorAll("[data-open-tasks]").forEach((button) => button.addEventListener("click", (event) => {
    event.preventDefault();
    if (profile.role === "owner") renderTaskPage(profile);
    else openTaskManager({ profile });
  }));
  document.querySelector("[data-open-attendance]").addEventListener("click", (event) => {
    event.preventDefault();
    if (profile.role === "employee") openAttendancePanel({ profile, onOpenDailyReport: () => renderDailyReportPage(profile) });
    else if (profile.role === "owner") renderAttendanceMapPage(profile);
  });
  document.querySelector("[data-open-location]").addEventListener("click", (event) => {
    event.preventDefault();
    if (profile.role === "owner") openLocationSettings({ profile });
  });
  document.querySelector("[data-open-audit]")?.addEventListener("click", (event) => { event.preventDefault(); openAuditViewer({ profile }); });
  document.querySelectorAll("[data-open-announcements]").forEach((button) => button.addEventListener("click", (event) => { event.preventDefault(); if (profile.role === "owner") renderAnnouncementPage(profile); }));
  document.querySelectorAll("[data-open-reports]").forEach((button) => button.addEventListener("click", (event) => { event.preventDefault(); renderReportPage(profile); }));
  document.querySelectorAll("[data-open-daily-report]").forEach((button) => button.addEventListener("click", (event) => { event.preventDefault(); renderDailyReportPage(profile); }));
  document.querySelector("[data-open-files]")?.addEventListener("click", (event) => { event.preventDefault(); openFileManager({ profile }); });
  wireOrganizationSwitcher(profile);
  wireDateFilters(profile, () => refreshDashboard(profile));
  wireActivityFilter();
}

function workspaceNavLink({ key, href, icon, label, trigger = "", activeKey }) {
  const active = key === activeKey ? " active" : "";
  const current = key === activeKey ? ' aria-current="page"' : "";
  const triggerAttribute = trigger ? ` ${trigger}` : "";
  return `<a class="nav-item${active}" href="${href}" data-page-key="${key}"${current}${triggerAttribute}><i data-lucide="${icon}"></i><span>${label}</span></a>`;
}

function workspaceNavMarkup(profile, activeKey) {
  const link = (item) => workspaceNavLink({ ...item, activeKey });
  if (profile.role === "employee") {
    return [
      link({ key: "overview", href: "#overview", icon: "layout-dashboard", label: "Overview" }),
      link({ key: "attendance", href: "#attendance", icon: "clock-3", label: "Absensi", trigger: "data-open-attendance" }),
      link({ key: "employee-schedule", href: "#employee-schedule", icon: "calendar-days", label: "Jadwal", trigger: "data-open-employee-schedule" }),
      link({ key: "requests", href: "#requests", icon: "file-text", label: "Pengajuan", trigger: "data-open-requests" }),
      link({ key: "tasks", href: "#tasks", icon: "clipboard-check", label: "Tugas saya", trigger: "data-open-tasks" }),
      link({ key: "daily-report", href: "#daily-report", icon: "file-text", label: "Laporan harian", trigger: "data-open-daily-report" }),
    ].join("");
  }

  if (profile.role === "admin") {
    const hasBusiness = (profile.businessIds || []).length > 0;
    const canManageEmployees = hasPermission(profile, "manageEmployees");
    const canReviewRequests = hasAnyPermission(profile, "approveLeave", "approveCorrections", "manageOvertime");
    const canManageSchedules = hasPermission(profile, "manageSchedules");
    const canManageTasks = hasAnyPermission(profile, "manageTasks", "reviewSubmissions");
    const canViewReports = hasPermission(profile, "viewReports");
    const canReviewDailyReports = hasAnyPermission(profile, "viewReports", "reviewSubmissions");
    const canManageFiles = hasAnyPermission(profile, "viewReports", "manageTasks");
    return [
      link({ key: "overview", href: "#overview", icon: "layout-dashboard", label: "Overview" }),
      canManageEmployees ? link({ key: "employees", href: "#people", icon: "users", label: "Karyawan", trigger: "data-open-employees" }) : "",
      canReviewRequests ? link({ key: "requests", href: "#requests", icon: "file-text", label: "Pengajuan", trigger: "data-open-requests" }) : "",
      canManageSchedules ? link({ key: "schedules", href: "#schedules", icon: "calendar-days", label: "Jadwal & shift", trigger: "data-open-schedules" }) : "",
      canManageTasks ? link({ key: "tasks", href: "#tasks", icon: "clipboard-check", label: "Tugas", trigger: "data-open-tasks" }) : "",
      canViewReports ? link({ key: "reports", href: "#reports", icon: "file-bar-chart-2", label: "Laporan", trigger: "data-open-reports" }) : "",
      canReviewDailyReports ? link({ key: "daily-report", href: "#daily-report", icon: "file-text", label: "Laporan harian", trigger: "data-open-daily-report" }) : "",
      hasBusiness ? link({ key: "audit", href: "#audit", icon: "shield-check", label: "Audit trail", trigger: "data-open-audit" }) : "",
      canManageFiles ? link({ key: "files", href: "#files", icon: "folder-open", label: "File", trigger: "data-open-files" }) : "",
    ].join("");
  }

  return [
    link({ key: "overview", href: "#overview", icon: "layout-dashboard", label: "Overview" }),
    link({ key: "businesses", href: "#businesses", icon: "building-2", label: "Bisnis", trigger: "data-open-businesses" }),
    link({ key: "registrations", href: "#people", icon: "users", label: "Registrasi", trigger: "data-open-registrations" }),
    link({ key: "employees", href: "#employees", icon: "users", label: "Karyawan", trigger: "data-open-employees-owner" }),
    link({ key: "owners", href: "#owners", icon: "users", label: "Owners", trigger: "data-open-owners" }),
    link({ key: "admins", href: "#admins", icon: "user-cog", label: "Admins", trigger: "data-open-admins" }),
    link({ key: "requests", href: "#requests", icon: "file-text", label: "Pengajuan", trigger: "data-open-requests" }),
    link({ key: "attendance", href: "#attendance", icon: "clock-3", label: "Tracking karyawan", trigger: "data-open-attendance" }),
    link({ key: "schedules", href: "#schedules", icon: "calendar-days", label: "Jadwal & shift", trigger: "data-open-schedules" }),
    link({ key: "tasks", href: "#tasks", icon: "clipboard-check", label: "Tugas", trigger: "data-open-tasks" }),
    link({ key: "reports", href: "#reports", icon: "file-bar-chart-2", label: "Laporan", trigger: "data-open-reports" }),
    link({ key: "daily-report", href: "#daily-report", icon: "file-text", label: "Laporan harian", trigger: "data-open-daily-report" }),
    link({ key: "audit", href: "#audit", icon: "shield-check", label: "Audit trail", trigger: "data-open-audit" }),
    link({ key: "announcements", href: "#announcements", icon: "megaphone", label: "Pengumuman", trigger: "data-open-announcements" }),
    `<div class="org-switch-wrap"><button class="nav-item org-switch-button" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="org-switch-menu" data-org-switch><i data-lucide="building-2"></i><span data-org-label>Memuat organization...</span><i data-lucide="chevron-down"></i></button><div class="org-switch-menu" id="org-switch-menu" role="group" aria-label="Pilih organization" data-org-menu hidden></div></div>`,
    link({ key: "files", href: "#files", icon: "folder-open", label: "File", trigger: "data-open-files" }),
  ].join("");
}

function workspaceSelectMarkup(profile) {
  if (profile.role === "employee") {
    return `<div class="workspace-select"><span>MY WORKSPACE</span><div class="employee-business-label"><i data-lucide="building-2"></i> <span data-employee-business-sidebar>Bisnis sedang dimuat...</span></div></div>`;
  }
  const eyebrow = profile.role === "admin" ? "WORKSPACE ADMIN" : "WORKSPACE";
  const label = dashboardScopeLabel(profile);
  return `<div class="workspace-select"><span>${eyebrow}</span><button class="business-switcher" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="business-switcher-menu" data-business-switcher><span><i data-lucide="building-2"></i> <b data-business-switcher-label aria-live="polite">${escapeHtml(label)}</b></span><i data-lucide="chevron-down"></i></button><div class="business-switcher-menu" id="business-switcher-menu" role="group" aria-label="Pilih bisnis" data-business-switcher-menu hidden></div></div>`;
}

function renderWorkspacePage(profile, { activeKey, breadcrumb, mainClass, mainId, content = "", onScopeChange = null }) {
  const bottomLocation = profile.role === "owner"
    ? `<a class="nav-item" href="#settings" data-open-location><i data-lucide="settings-2"></i><span>Lokasi & radius</span></a>`
    : "";
  app.innerHTML = `
  <div class="app-shell">
    <a class="skip-link" href="#${mainId}">Lewati ke konten</a>
    <aside class="sidebar" id="sidebar" aria-label="Menu utama">
      <div class="sidebar-header">
        ${profileIdentityMarkup(profile)}
        ${workspaceSelectMarkup(profile)}
      </div>
      <nav class="main-nav" aria-label="Navigasi utama">
        ${workspaceNavMarkup(profile, activeKey)}
      </nav>
      <div class="sidebar-bottom">
        ${bottomLocation}
        <div class="profile-mini">
          ${profileAvatarMarkup(profile, "avatar")}
          <div><strong data-profile-name>${profile?.displayName || "User"}</strong><span data-profile-role>${profileRoleLabel(profile)}</span></div>
          <button class="icon-button" data-sign-out aria-label="Keluar"><i data-lucide="log-out"></i></button>
        </div>
      </div>
    </aside>
    <div class="content-wrap">
      <header class="topbar">
        <button class="icon-button menu-trigger" type="button" data-sidebar-open aria-label="Buka menu" aria-controls="sidebar" aria-expanded="false"><i data-lucide="menu"></i></button>
        <div class="breadcrumb"><span>Workspace</span><i data-lucide="chevron-down"></i><strong>${breadcrumb}</strong></div>
        <div class="topbar-actions">
          <button class="icon-button notification-button" type="button" aria-label="Notifikasi"><i data-lucide="bell"></i><span></span></button>
          ${profileAvatarMarkup(profile, "avatar avatar-top")}
        </div>
      </header>
      <main class="dashboard ${mainClass}" id="${mainId}">${content}</main>
    </div>
  </div>`;
  renderDashboardIcons();
  wireDashboardChrome();
  wireProfileEditor(profile);
  initNotificationBadges(profile);
  wireWorkspacePageNav(profile, activeKey);
  if (profile.role === "owner") wireOrganizationSwitcher(profile);
  if (profile.role === "owner" || profile.role === "admin") wireBusinessSwitcher(profile, onScopeChange);
  if (profile.role === "employee") loadEmployeeWorkspaceLabel(profile);
  return document.querySelector(`#${mainId}`);
}

function wireWorkspacePageNav(profile, activeKey) {
  document.querySelectorAll(".sidebar a.nav-item").forEach((item) => {
    if (item.dataset.pageKey === activeKey) return;
    item.addEventListener("click", (event) => {
      event.preventDefault();
      const trigger = [...item.attributes].map((attribute) => attribute.name).find((name) => name.startsWith("data-open-"));
      reportPageRequest += 1;
      dailyReportPageRequest += 1;
      taskPageRequest += 1;
      schedulePageRequest += 1;
      attendanceMapRequest += 1;
      announcementPageRequest += 1;
      requestPageRequest += 1;
      employeeSchedulePageRequest += 1;
      activeReportPage?.close();
      activeReportPage = null;
      activeDailyReportPage?.close();
      activeDailyReportPage = null;
      activeAnnouncementPage?.close();
      activeAnnouncementPage = null;
      activeTaskPage?.close();
      activeTaskPage = null;
      activeSchedulePage?.close();
      activeSchedulePage = null;
      activeAttendanceMap?.close();
      activeAttendanceMap = null;
      activeRequestPage?.close();
      activeRequestPage = null;
      activeEmployeeSchedulePage?.close();
      activeEmployeeSchedulePage = null;
      renderDashboard(profile);
      if (trigger) requestAnimationFrame(() => document.querySelector(`[${trigger}]`)?.click());
    });
  });
}

async function loadEmployeeWorkspaceLabel(profile) {
  const businessId = profile.businessIds?.[0];
  if (!businessId) {
    setEmployeeBusinessLabel("Belum ada bisnis");
    return;
  }
  try {
    const business = await getBusiness(businessId);
    setEmployeeBusinessLabel(business?.name || "Bisnis aktif");
  } catch {
    setEmployeeBusinessLabel("Bisnis aktif");
  }
}

async function renderReportPage(profile) {
  if (profile.role !== "owner" && profile.role !== "admin") return;
  const requestId = ++reportPageRequest;
  activeReportPage?.close();
  activeReportPage = null;
  activeDailyReportPage?.close();
  activeDailyReportPage = null;
  const main = renderWorkspacePage(profile, {
    activeKey: "reports",
    breadcrumb: "Laporan",
    mainClass: "report-page-dashboard",
    mainId: "reports",
    content: `<div class="role-empty-state"><strong>Memuat laporan...</strong><span>Menyiapkan filter dan data absensi.</span></div>`,
    onScopeChange: () => renderReportPage(profile),
  });
  const handle = await openReportViewer({
    profile,
    mount: main,
    pageMode: true,
    initialBusinessId: profile.selectedBusinessId || "",
    onClose: () => { if (activeReportPage === handle) activeReportPage = null; },
  });
  if (requestId !== reportPageRequest) {
    handle?.close();
    return;
  }
  activeReportPage = handle;
}

async function renderDailyReportPage(profile) {
  const requestId = ++dailyReportPageRequest;
  activeDailyReportPage?.close();
  activeDailyReportPage = null;
  activeReportPage?.close();
  activeReportPage = null;
  const main = renderWorkspacePage(profile, {
    activeKey: "daily-report",
    breadcrumb: "Laporan harian",
    mainClass: "daily-report-page-dashboard",
    mainId: "daily-report",
    content: `<div class="role-empty-state"><strong>Memuat laporan harian...</strong><span>Menyiapkan laporan dan filter.</span></div>`,
    onScopeChange: () => renderDailyReportPage(profile),
  });
  const handle = await openDailyReportViewer({
    profile,
    mount: main,
    pageMode: true,
    initialBusinessId: profile.selectedBusinessId || "",
    onClose: () => { if (activeDailyReportPage === handle) activeDailyReportPage = null; },
  });
  if (requestId !== dailyReportPageRequest) {
    handle?.close();
    return;
  }
  activeDailyReportPage = handle;
}

async function renderAnnouncementPage(profile) {
  if (profile.role !== "owner") return;
  const requestId = ++announcementPageRequest;
  activeAnnouncementPage?.close();
  activeAnnouncementPage = null;
  activeReportPage?.close();
  activeReportPage = null;
  activeDailyReportPage?.close();
  activeDailyReportPage = null;
  const main = renderWorkspacePage(profile, {
    activeKey: "announcements",
    breadcrumb: "Pengumuman",
    mainClass: "announcement-page-dashboard",
    mainId: "announcements",
    content: `<div class="role-empty-state"><strong>Memuat pengumuman...</strong><span>Menyiapkan daftar dan form pengumuman.</span></div>`,
    onScopeChange: () => renderAnnouncementPage(profile),
  });
  const handle = await openAnnouncementManager({
    profile,
    mount: main,
    pageMode: true,
    onClose: () => { if (activeAnnouncementPage === handle) activeAnnouncementPage = null; },
  });
  if (requestId !== announcementPageRequest) {
    handle?.close();
    return;
  }
  activeAnnouncementPage = handle;
}

async function renderRequestPage(profile) {
  const requestId = ++requestPageRequest;
  activeRequestPage?.close();
  activeRequestPage = null;
  const main = renderWorkspacePage(profile, {
    activeKey: "requests",
    breadcrumb: "Pengajuan",
    mainClass: "request-page-dashboard",
    mainId: "requests",
    content: `<div class="role-empty-state"><strong>Memuat pengajuan...</strong><span>Menyiapkan form dan riwayat pengajuan.</span></div>`,
    onScopeChange: profile.role === "owner" ? () => renderRequestPage(profile) : null,
  });
  const handle = await openRequestManager({
    profile,
    mount: main,
    pageMode: true,
    onClose: () => { if (activeRequestPage === handle) activeRequestPage = null; },
  });
  if (requestId !== requestPageRequest) {
    handle?.close();
    return;
  }
  activeRequestPage = handle;
}

async function renderEmployeeSchedulePage(profile) {
  if (profile.role !== "employee") return;
  const requestId = ++employeeSchedulePageRequest;
  activeEmployeeSchedulePage?.close();
  activeEmployeeSchedulePage = null;
  const main = renderWorkspacePage(profile, {
    activeKey: "employee-schedule",
    breadcrumb: "Jadwal",
    mainClass: "employee-schedule-page-dashboard",
    mainId: "employee-schedule",
    content: `<div class="role-empty-state"><strong>Memuat jadwal...</strong><span>Menyiapkan jadwal kerja Anda.</span></div>`,
  });
  const handle = await openEmployeeScheduleViewer({
    profile,
    mount: main,
    pageMode: true,
    onClose: () => { if (activeEmployeeSchedulePage === handle) activeEmployeeSchedulePage = null; },
  });
  if (requestId !== employeeSchedulePageRequest) {
    handle?.close();
    return;
  }
  activeEmployeeSchedulePage = handle;
}

async function renderTaskPage(profile) {
  const requestId = ++taskPageRequest;
  activeTaskPage?.close();
  activeTaskPage = null;
  const isEmployee = profile.role === "employee";
  const main = renderWorkspacePage(profile, {
    activeKey: "tasks",
    breadcrumb: isEmployee ? "Tugas saya" : "Tugas",
    mainClass: "task-page-dashboard",
    mainId: "tasks",
    content: `<div class="role-empty-state"><strong>Memuat tugas...</strong><span>Menyiapkan daftar tugas Anda.</span></div>`,
    onScopeChange: () => {
      const breadcrumb = document.querySelector(".breadcrumb strong");
      if (breadcrumb) breadcrumb.textContent = isEmployee ? "Tugas saya" : "Tugas";
      document.dispatchEvent(new CustomEvent("task-business-scope", { detail: profile.selectedBusinessId || "" }));
    },
  });
  const handle = await openTaskManager({
    profile,
    mount: main,
    pageMode: true,
    onClose: () => { if (activeTaskPage === handle) activeTaskPage = null; },
  });
  if (requestId !== taskPageRequest) {
    handle?.close();
    return;
  }
  activeTaskPage = handle;
}

async function renderSchedulePage(profile) {
  const requestId = ++schedulePageRequest;
  app.innerHTML = `
  <div class="app-shell">
    <a class="skip-link" href="#schedules">Lewati ke konten</a>
    <aside class="sidebar" id="sidebar" aria-label="Menu utama">
      <div class="sidebar-header">
        ${profileIdentityMarkup(profile)}
        <div class="workspace-select">
          <span>WORKSPACE</span>
          <button class="business-switcher" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="business-switcher-menu" data-business-switcher><span><i data-lucide="building-2"></i> <b data-business-switcher-label aria-live="polite">${escapeHtml(dashboardScopeLabel(profile))}</b></span><i data-lucide="chevron-down"></i></button><div class="business-switcher-menu" id="business-switcher-menu" role="group" aria-label="Pilih bisnis" data-business-switcher-menu hidden></div>
        </div>
      </div>
      <nav class="main-nav" aria-label="Navigasi utama">
        <a class="nav-item" href="#overview"><i data-lucide="layout-dashboard"></i><span>Overview</span></a>
        <a class="nav-item" href="#businesses" data-open-businesses><i data-lucide="building-2"></i><span>Bisnis</span></a>
        <a class="nav-item" href="#people" data-open-registrations><i data-lucide="users"></i><span>Registrasi</span></a>
        <a class="nav-item" href="#employees" data-open-employees-owner><i data-lucide="users"></i><span>Karyawan</span></a>
        <a class="nav-item" href="#owners" data-open-owners><i data-lucide="users"></i><span>Owners</span></a>
        <a class="nav-item" href="#admins" data-open-admins><i data-lucide="user-cog"></i><span>Admins</span></a>
        <a class="nav-item" href="#requests" data-open-requests><i data-lucide="file-text"></i><span>Pengajuan</span></a>
        <a class="nav-item" href="#attendance" data-open-attendance><i data-lucide="clock-3"></i><span>Tracking karyawan</span></a>
        <a class="nav-item active" href="#schedules" data-open-schedules aria-current="page"><i data-lucide="calendar-days"></i><span>Jadwal & shift</span></a>
        <a class="nav-item" href="#tasks" data-open-tasks><i data-lucide="clipboard-check"></i><span>Tugas</span></a>
        <a class="nav-item" href="#reports" data-open-reports><i data-lucide="file-bar-chart-2"></i><span>Laporan</span></a>
        <a class="nav-item" href="#daily-report" data-open-daily-report><i data-lucide="file-text"></i><span>Laporan harian</span></a>
        <a class="nav-item" href="#audit" data-open-audit><i data-lucide="shield-check"></i><span>Audit trail</span></a>
        <a class="nav-item" href="#announcements" data-open-announcements><i data-lucide="megaphone"></i><span>Pengumuman</span></a>
        <div class="org-switch-wrap"><button class="nav-item org-switch-button" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="org-switch-menu" data-org-switch><i data-lucide="building-2"></i><span data-org-label>Memuat organization...</span><i data-lucide="chevron-down"></i></button><div class="org-switch-menu" id="org-switch-menu" role="group" aria-label="Pilih organization" data-org-menu hidden></div></div>
        <a class="nav-item" href="#files" data-open-files><i data-lucide="folder-open"></i><span>File</span></a>
      </nav>
      <div class="sidebar-bottom">
        <a class="nav-item" href="#settings" data-open-location><i data-lucide="settings-2"></i><span>Lokasi & radius</span></a>
        <div class="profile-mini">
          ${profileAvatarMarkup(profile, "avatar")}
          <div><strong data-profile-name>${profile?.displayName || "User"}</strong><span data-profile-role>${profileRoleLabel(profile)}</span></div>
          <button class="icon-button" data-sign-out aria-label="Keluar"><i data-lucide="log-out"></i></button>
        </div>
      </div>
    </aside>
    <div class="content-wrap">
      <header class="topbar">
        <button class="icon-button menu-trigger" data-sidebar-open aria-label="Buka menu"><i data-lucide="menu"></i></button>
        <div class="breadcrumb"><span>Workspace</span><i data-lucide="chevron-down"></i><strong>Jadwal & shift</strong></div>
        <div class="topbar-actions">
          <button class="icon-button notification-button" aria-label="Notifikasi"><i data-lucide="bell"></i><span></span></button>
          ${profileAvatarMarkup(profile, "avatar avatar-top")}
        </div>
      </header>
      <main class="dashboard schedule-page-dashboard" id="schedules">Memuat jadwal...</main>
    </div>
  </div>`;
  renderDashboardIcons();
  wireDashboardChrome();
  wireProfileEditor(profile);
  wireBusinessSwitcher(profile, () => {
    activeSchedulePage?.close();
    activeSchedulePage = null;
    renderSchedulePage(profile);
  });
  initNotificationBadges(profile);
  wireOrganizationSwitcher(profile);
  document.querySelectorAll(".sidebar a.nav-item").forEach((item) => item.addEventListener("click", (event) => {
    event.preventDefault();
    const trigger = [...item.attributes].map((attribute) => attribute.name).find((name) => name.startsWith("data-open-"));
    if (trigger === "data-open-schedules") return;
    schedulePageRequest += 1;
    activeSchedulePage?.close();
    activeSchedulePage = null;
    renderDashboard(profile);
    if (trigger) requestAnimationFrame(() => document.querySelector(`[${trigger}]`)?.click());
  }));
  const handle = await openScheduleManager({
    profile,
    mount: document.querySelector(".schedule-page-dashboard"),
    pageMode: true,
    onClose: () => { if (activeSchedulePage === handle) activeSchedulePage = null; },
  });
  if (requestId !== schedulePageRequest) {
    handle?.close();
    return;
  }
  activeSchedulePage = handle;
}

async function renderAttendanceMapPage(profile) {
  const requestId = ++attendanceMapRequest;
  activeAttendanceMap?.close();
  activeAttendanceMap = null;
  app.innerHTML = `
  <div class="app-shell">
    <aside class="sidebar" id="sidebar">
      <div class="sidebar-header">
        ${profileIdentityMarkup(profile)}
        <div class="workspace-select">
          <span>WORKSPACE</span>
          <button class="business-switcher" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="business-switcher-menu" data-business-switcher><span><i data-lucide="building-2"></i> <b data-business-switcher-label aria-live="polite">${escapeHtml(dashboardScopeLabel(profile))}</b></span><i data-lucide="chevron-down"></i></button><div class="business-switcher-menu" id="business-switcher-menu" role="group" aria-label="Pilih bisnis" data-business-switcher-menu hidden></div>
        </div>
      </div>
      <nav class="main-nav" aria-label="Navigasi utama">
        <a class="nav-item" href="#overview"><i data-lucide="layout-dashboard"></i><span>Overview</span></a>
        <a class="nav-item" href="#businesses" data-open-businesses><i data-lucide="building-2"></i><span>Bisnis</span></a>
        <a class="nav-item" href="#people" data-open-registrations><i data-lucide="users"></i><span>Registrasi</span></a>
        <a class="nav-item" href="#employees" data-open-employees-owner><i data-lucide="users"></i><span>Karyawan</span></a>
        <a class="nav-item" href="#owners" data-open-owners><i data-lucide="users"></i><span>Owners</span></a>
        <a class="nav-item" href="#admins" data-open-admins><i data-lucide="user-cog"></i><span>Admins</span></a>
        <a class="nav-item" href="#requests" data-open-requests><i data-lucide="file-text"></i><span>Pengajuan</span></a>
        <a class="nav-item active" href="#attendance" data-open-attendance><i data-lucide="clock-3"></i><span>Tracking karyawan</span></a>
        <a class="nav-item" href="#schedules" data-open-schedules><i data-lucide="calendar-days"></i><span>Jadwal & shift</span></a>
        <a class="nav-item" href="#tasks" data-open-tasks><i data-lucide="clipboard-check"></i><span>Tugas</span></a>
        <a class="nav-item" href="#reports" data-open-reports><i data-lucide="file-bar-chart-2"></i><span>Laporan</span></a>
        <a class="nav-item" href="#daily-report" data-open-daily-report><i data-lucide="file-text"></i><span>Laporan harian</span></a>
        <a class="nav-item" href="#audit" data-open-audit><i data-lucide="shield-check"></i><span>Audit trail</span></a>
        <a class="nav-item" href="#announcements" data-open-announcements><i data-lucide="megaphone"></i><span>Pengumuman</span></a>
        <div class="org-switch-wrap"><button class="nav-item org-switch-button" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="org-switch-menu" data-org-switch><i data-lucide="building-2"></i><span data-org-label>Memuat organization...</span><i data-lucide="chevron-down"></i></button><div class="org-switch-menu" id="org-switch-menu" role="group" aria-label="Pilih organization" data-org-menu hidden></div></div>
        <a class="nav-item" href="#files" data-open-files><i data-lucide="folder-open"></i><span>File</span></a>
      </nav>
      <div class="sidebar-bottom">
        <a class="nav-item" href="#settings" data-open-location><i data-lucide="settings-2"></i><span>Lokasi & radius</span></a>
        <div class="profile-mini">
          ${profileAvatarMarkup(profile, "avatar")}
          <div><strong data-profile-name>${profile?.displayName || "User"}</strong><span data-profile-role>${profileRoleLabel(profile)}</span></div>
          <button class="icon-button" data-sign-out aria-label="Keluar"><i data-lucide="log-out"></i></button>
        </div>
      </div>
    </aside>
    <div class="content-wrap">
      <header class="topbar">
        <button class="icon-button menu-trigger" data-sidebar-open aria-label="Buka menu"><i data-lucide="menu"></i></button>
        <div class="breadcrumb"><span>Workspace</span><i data-lucide="chevron-down"></i><strong>Tracking karyawan</strong></div>
        <div class="topbar-actions">
          <button class="icon-button notification-button" aria-label="Notifikasi"><i data-lucide="bell"></i><span></span></button>
          ${profileAvatarMarkup(profile, "avatar avatar-top")}
        </div>
      </header>
      <main class="dashboard attendance-map-dashboard" id="attendance">Memuat peta...</main>
    </div>
  </div>`;
  renderDashboardIcons();
  wireDashboardChrome();
  wireProfileEditor(profile);
  initNotificationBadges(profile);
  wireOrganizationSwitcher(profile);
  wireBusinessSwitcher(profile, () => {
    activeAttendanceMap?.close();
    activeAttendanceMap = null;
    renderAttendanceMapPage(profile);
  });
  document.querySelectorAll(".sidebar a.nav-item").forEach((item) => item.addEventListener("click", (event) => {
    event.preventDefault();
    const trigger = [...item.attributes].map((attribute) => attribute.name).find((name) => name.startsWith("data-open-"));
    if (trigger === "data-open-attendance") return;
    attendanceMapRequest += 1;
    activeAttendanceMap?.close();
    activeAttendanceMap = null;
    renderDashboard(profile);
    if (trigger) requestAnimationFrame(() => document.querySelector(`[${trigger}]`)?.click());
  }));
  const handle = await openAttendanceMap({
    profile,
    mount: document.querySelector(".attendance-map-dashboard"),
    onClose: () => { if (activeAttendanceMap === handle) activeAttendanceMap = null; },
  });
  if (requestId !== attendanceMapRequest) {
    handle?.close();
    return;
  }
  activeAttendanceMap = handle;
}

async function wireOrganizationSwitcher(profile) {
  const button = document.querySelector("[data-org-switch]");
  const menu = document.querySelector("[data-org-menu]");
  const label = document.querySelector("[data-org-label]");
  if (!button || !menu || !label) return;
  const disclosure = wireDisclosure(button, menu);

  const load = async () => {
    const [organizations, current] = await Promise.all([
      listOrganizationsForOwner(profile.uid),
      getOrganization(profile.organizationId),
    ]);
    label.textContent = current?.name || "Organization";
    menu.innerHTML = organizations.map((organization) => {
      const active = organization.id === profile.organizationId;
      return `<button type="button" data-org-id="${organization.id}" class="${active ? "is-active" : ""}"${active ? ' aria-current="true"' : ""}>${escapeHtml(organization.name || "Tanpa nama")}${active ? " ✓" : ""}</button>`;
    }).join("") + `<button type="button" data-org-new>+ Buat organization baru</button>`;

    menu.querySelectorAll("[data-org-id]").forEach((option) => option.addEventListener("click", async () => {
      if (option.dataset.orgId === profile.organizationId) {
        disclosure.setOpen(false, { restoreFocus: true });
        return;
      }
      try {
        await switchOrganization(option.dataset.orgId);
        window.location.reload();
      } catch (error) { window.alert(error.message); }
    }));
    menu.querySelector("[data-org-new]")?.addEventListener("click", async () => {
      const name = window.prompt("Nama organization baru:");
      if (!name?.trim()) return;
      try {
        const organizationId = crypto.randomUUID();
        await createOrganization(organizationId, { name: name.trim(), ownerId: profile.uid, status: "active" });
        logAuditSafe({ profile, action: "organization_created", targetType: "organization", targetId: organizationId, metadata: { name: name.trim() } });
        await switchOrganization(organizationId);
        window.location.reload();
      } catch (error) { window.alert(error.message); }
    });
  };

  await load();
}

function renderAdminDashboard(profile) {
  const firstName = profile?.displayName?.split(" ")[0] || "there";
  const hasBusiness = (profile.businessIds || []).length > 0;
  app.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar" id="sidebar">
        <div class="sidebar-header">
          ${profileIdentityMarkup(profile)}
          <div class="workspace-select"><span>WORKSPACE ADMIN</span><button class="business-switcher" type="button" data-business-switcher><span><i data-lucide="building-2"></i> <b data-business-switcher-label>Bisnis ditugaskan</b></span><i data-lucide="chevron-down"></i></button><div class="business-switcher-menu" data-business-switcher-menu hidden></div></div>
        </div>
        <nav class="main-nav" aria-label="Navigasi admin">
          <a class="nav-item active" href="#overview"><i data-lucide="layout-dashboard"></i><span>Overview</span></a>
          ${hasPermission(profile, "manageEmployees") ? `<a class="nav-item" href="#people" data-open-employees><i data-lucide="users"></i><span>Karyawan</span></a>` : ""}
          ${hasAnyPermission(profile, "approveLeave", "approveCorrections", "manageOvertime") ? `<a class="nav-item" href="#requests" data-open-requests><i data-lucide="file-text"></i><span>Pengajuan</span></a>` : ""}
          ${hasPermission(profile, "manageSchedules") ? `<a class="nav-item" href="#schedules" data-open-schedules><i data-lucide="calendar-days"></i><span>Jadwal & shift</span></a>` : ""}
          ${hasAnyPermission(profile, "manageTasks", "reviewSubmissions") ? `<a class="nav-item" href="#tasks" data-open-tasks><i data-lucide="clipboard-check"></i><span>Tugas</span></a>` : ""}
          ${hasPermission(profile, "viewReports") ? `<a class="nav-item" href="#reports" data-open-reports><i data-lucide="file-bar-chart-2"></i><span>Laporan</span></a>` : ""}
          ${hasAnyPermission(profile, "viewReports", "reviewSubmissions") ? `<a class="nav-item" href="#daily-report" data-open-daily-report><i data-lucide="file-text"></i><span>Laporan harian</span></a>` : ""}
          ${hasBusiness ? `<a class="nav-item" href="#audit" data-open-audit><i data-lucide="shield-check"></i><span>Audit trail</span></a>` : ""}
          ${hasAnyPermission(profile, "viewReports", "manageTasks") ? `<a class="nav-item" href="#files" data-open-files><i data-lucide="folder-open"></i><span>File</span></a>` : ""}
        </nav>
        <div class="sidebar-bottom"><div class="profile-mini">${profileAvatarMarkup(profile, "avatar")}<div><strong data-profile-name>${profile?.displayName || "User"}</strong><span data-profile-role>${profileRoleLabel(profile)}</span></div><button class="icon-button" data-sign-out aria-label="Keluar"><i data-lucide="log-out"></i></button></div></div>
      </aside>
      <div class="content-wrap"><header class="topbar"><button class="icon-button menu-trigger" data-sidebar-open aria-label="Buka menu"><i data-lucide="menu"></i></button><div class="breadcrumb"><span>Workspace</span><i data-lucide="chevron-down"></i><strong>Admin overview</strong></div><div class="topbar-actions"><button class="date-filter"><i data-lucide="calendar-days"></i><span data-dashboard-date>Memuat tanggal...</span><i data-lucide="chevron-down"></i></button><button class="icon-button notification-button" aria-label="Notifikasi"><i data-lucide="bell"></i><span></span></button>${profileAvatarMarkup(profile, "avatar avatar-top")}</div></header>
        <main class="dashboard role-dashboard admin-dashboard" id="overview">
          <section class="hero-row"><div><p class="eyebrow">ADMIN OPERATIONS</p><h1>${getGreeting()},<br><em>${firstName}.</em></h1><p class="hero-copy">Pantau pekerjaan dan jadwal bisnis yang menjadi tanggung jawab Anda.</p></div>${hasPermission(profile, "manageSchedules") ? `<button class="primary-button" data-open-schedules><i data-lucide="calendar-days"></i> Kelola jadwal</button>` : ""}</section>
          <section class="metric-grid" aria-label="Ringkasan admin"><article class="metric-card metric-dark"><div class="metric-head"><span>KEHADIRAN HARI INI</span><i data-lucide="clock-3"></i></div><div class="metric-value" data-metric-attendance>—</div><div class="metric-foot"><span class="trend neutral" data-metric-attendance-foot>Bisnis Anda</span><span>data hari ini</span></div></article><article class="metric-card"><div class="metric-head"><span>PEOPLE DI BISNIS</span><i data-lucide="users"></i></div><div class="metric-value" data-metric-people>—</div><div class="metric-foot"><span class="trend neutral" data-metric-people-foot>Terpantau</span><span>sesuai akses</span></div></article><article class="metric-card metric-lime"><div class="metric-head"><span>TUGAS BERJALAN</span><i data-lucide="clipboard-check"></i></div><div class="metric-value" data-metric-tasks>—</div><div class="metric-foot"><span class="trend dark-trend" data-metric-tasks-foot>Operasional</span><span>hari ini</span></div></article><article class="metric-card"><div class="metric-head"><span>PERLU AKSI</span><i data-lucide="alert-circle"></i></div><div class="metric-value" data-metric-reviews>—</div><div class="metric-foot"><span class="trend warning" data-metric-reviews-foot>Review</span><span>sesuai izin</span></div></article></section>
          <section class="content-grid"><article class="panel"><div class="panel-heading"><div><h2>Ruang kerja Admin</h2><p>Data mengikuti bisnis dan izin yang diberikan Owner.</p></div></div><div class="admin-dashboard-detail" data-admin-detail><div class="role-empty-state"><strong>Memuat data...</strong><span>Menyiapkan ringkasan bisnis yang ditugaskan.</span></div></div></article><aside class="quick-panel"><div class="quick-label">ADMIN SCOPE</div><h2>Focus on<br><em>execution.</em></h2><p>Anda hanya dapat bekerja pada bisnis yang menjadi tanggung jawab Anda.</p></aside></section>
        </main>
      </div>
    </div>
  `;
  renderDashboardIcons();
  wireDashboardChrome();
  wireProfileEditor(profile);
  wireBusinessSwitcher(profile, () => refreshDashboard(profile));
  initNotificationBadges(profile);
  refreshDashboard(profile);
  wireDateFilters(profile, () => refreshDashboard(profile));
  document.querySelectorAll("[data-open-schedules]").forEach((button) => button.addEventListener("click", (event) => { event.preventDefault(); openScheduleManager({ profile }); }));
  document.querySelector("[data-open-employees]")?.addEventListener("click", (event) => {
    event.preventDefault();
    if (profile.role === "admin") openEmployeeManager({ profile });
  });
  document.querySelector("[data-open-requests]")?.addEventListener("click", (event) => { event.preventDefault(); openRequestManager({ profile }); });
  document.querySelector("[data-open-tasks]")?.addEventListener("click", (event) => { event.preventDefault(); openTaskManager({ profile }); });
  document.querySelector("[data-open-audit]")?.addEventListener("click", (event) => { event.preventDefault(); openAuditViewer({ profile }); });
  document.querySelectorAll("[data-open-reports]").forEach((button) => button.addEventListener("click", (event) => { event.preventDefault(); renderReportPage(profile); }));
  document.querySelectorAll("[data-open-daily-report]").forEach((button) => button.addEventListener("click", (event) => { event.preventDefault(); renderDailyReportPage(profile); }));
  document.querySelector("[data-open-files]")?.addEventListener("click", (event) => { event.preventDefault(); openFileManager({ profile }); });
}

function renderEmployeeDashboard(profile) {
  employeeAttendanceCtaMode = "check-in";
  const firstName = profile?.displayName?.split(" ")[0] || "there";
  app.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar" id="sidebar">
        <div class="sidebar-header">
          ${profileIdentityMarkup(profile)}
          <div class="workspace-select"><span>MY WORKSPACE</span><div class="employee-business-label"><i data-lucide="building-2"></i> <span data-employee-business-sidebar>Bisnis sedang dimuat...</span></div></div>
        </div>
        <nav class="main-nav" aria-label="Navigasi employee">
          <a class="nav-item active" href="#overview"><i data-lucide="layout-dashboard"></i><span>Overview</span></a>
          <a class="nav-item" href="#attendance" data-open-attendance><i data-lucide="clock-3"></i><span>Absensi</span></a>
          <a class="nav-item" href="#employee-schedule" data-open-employee-schedule><i data-lucide="calendar-days"></i><span>Jadwal</span></a>
          <a class="nav-item" href="#requests" data-open-requests><i data-lucide="file-text"></i><span>Pengajuan</span></a>
          <a class="nav-item" href="#tasks" data-open-tasks><i data-lucide="clipboard-check"></i><span>Tugas saya</span></a>
          <a class="nav-item" href="#daily-report" data-open-daily-report><i data-lucide="file-text"></i><span>Laporan harian</span></a>
        </nav>
        <div class="sidebar-bottom"><div class="profile-mini">${profileAvatarMarkup(profile, "avatar")}<div><strong data-profile-name>${profile?.displayName || "User"}</strong><span data-profile-role>${profileRoleLabel(profile)}</span></div><button class="icon-button" data-sign-out aria-label="Keluar"><i data-lucide="log-out"></i></button></div></div>
      </aside>
      <div class="content-wrap"><header class="topbar"><button class="icon-button menu-trigger" data-sidebar-open aria-label="Buka menu"><i data-lucide="menu"></i></button><div class="breadcrumb"><span>Workspace</span><i data-lucide="chevron-down"></i><strong>My overview</strong></div><div class="topbar-actions"><button class="date-filter"><i data-lucide="calendar-days"></i><span data-dashboard-date>${formatDateLabel(selectedDateKey)}</span><i data-lucide="chevron-down"></i></button><button class="icon-button notification-button" aria-label="Notifikasi"><i data-lucide="bell"></i><span></span></button>${profileAvatarMarkup(profile, "avatar avatar-top")}</div></header>
        <main class="dashboard role-dashboard employee-dashboard" id="overview">
          <section class="hero-row"><div><p class="eyebrow">MY WORKDAY</p><h1>${getGreeting()},<br><em>${firstName}.</em></h1><p class="hero-copy">Lihat jadwal, absensi, dan tugas yang perlu Anda selesaikan hari ini.</p></div><button class="primary-button" data-open-attendance><i data-lucide="clock-3"></i> Buka absensi</button></section>
          <section class="employee-action-grid"><article class="employee-attendance-card metric-dark"><div><p class="eyebrow">ABSENSI HARI INI</p><h2 data-employee-attendance-status>Memuat status...</h2><p>GPS aktif otomatis selama aplikasi terbuka untuk absensi dan tracking lokasi.</p><p class="employee-location-status" data-location-tracking-status data-status="idle" role="status">Menyiapkan GPS...</p></div><button class="primary-button" data-open-attendance data-employee-attendance-cta><span data-employee-attendance-cta-label>Check-in sekarang</span> <span>→</span></button></article><article class="panel employee-schedule-card" id="employee-schedule"><div class="panel-heading"><div><h2>Jadwal hari ini</h2><p>Shift dan jam kerja Anda</p></div><i data-lucide="calendar-days"></i></div><div class="role-empty-state" data-employee-schedule><strong>Memuat jadwal...</strong><span>Jadwal akan muncul setelah Owner atau Admin menetapkan shift.</span></div></article></section>
          <section class="employee-task-summary" data-employee-task-summary><button type="button" data-open-tasks><span class="eyebrow">TUGAS SAYA</span><strong data-employee-task-count>0 tugas aktif</strong><span>Lihat & kerjakan tugas Anda →</span></button></section>
          <section class="content-grid"><article class="panel"><div class="panel-heading"><div><h2>Riwayat absensi</h2><p>Aktivitas absensi terbaru Anda</p></div></div><div class="employee-attendance-history" data-employee-attendance-history><div class="role-empty-state"><strong>Memuat riwayat...</strong></div></div></article><aside class="quick-panel"><div class="quick-label">MY PROFILE</div><h2>${firstName}<br><em>at work.</em></h2><div class="employee-profile-summary"><strong>${profile?.displayName || "Employee"}</strong><span>${escapeHtml(profile?.email || "Email belum tersedia")}</span><span data-employee-business>Bisnis sedang dimuat...</span><button class="secondary-button" data-open-profile style="margin-top:10px">Edit profil</button></div></aside></section>
        </main>
      </div>
    </div>
  `;
  renderDashboardIcons();
  wireDashboardChrome();
  wireProfileEditor(profile);
  initNotificationBadges(profile);
  stopLocationStatusWatcher?.();
  stopLocationStatusWatcher = subscribeLocationTracking((state) => {
    const element = document.querySelector("[data-location-tracking-status]");
    if (!element) return;
    element.textContent = state.message;
    element.dataset.status = state.status;
  });
  startLocationTracking(profile);
  wireDateFilters(profile, () => loadEmployeeDashboardData(profile, selectedDateKey));
  document.querySelectorAll("[data-open-attendance]").forEach((button) => button.addEventListener("click", (event) => {
    event.preventDefault();
    const isCardCta = button.hasAttribute("data-employee-attendance-cta");
    openAttendancePanel({
      profile,
      onOpenDailyReport: () => renderDailyReportPage(profile),
      ...(isCardCta ? {
        focusType: employeeAttendanceCtaMode === "check-out" ? "check-out" : "check-in",
        onChange: () => loadEmployeeDashboardData(profile, selectedDateKey),
      } : {}),
    });
  }));
  document.querySelectorAll("[data-open-requests]").forEach((button) => button.addEventListener("click", (event) => { event.preventDefault(); renderRequestPage(profile); }));
  document.querySelectorAll("[data-open-tasks]").forEach((button) => button.addEventListener("click", (event) => { event.preventDefault(); renderTaskPage(profile); }));
  document.querySelectorAll("[data-open-daily-report]").forEach((button) => button.addEventListener("click", (event) => { event.preventDefault(); renderDailyReportPage(profile); }));
  document.querySelectorAll("[data-open-employee-schedule]").forEach((button) => button.addEventListener("click", (event) => { event.preventDefault(); renderEmployeeSchedulePage(profile); }));
  loadEmployeeDashboardData(profile);
}

async function loadEmployeeTaskSummary(uid, element) {
  if (!element) return;
  try {
    const tasks = await listTasksForUser(uid);
    const active = tasks.filter((task) => !["approved", "cancelled"].includes(task.status)).length;
    element.textContent = active ? `${active} tugas aktif` : "Belum ada tugas aktif";
  } catch (error) { element.textContent = "Tugas gagal dimuat"; }
}

function setEmployeeAttendanceCta(mode, label) {
  employeeAttendanceCtaMode = mode;
  const button = document.querySelector("[data-employee-attendance-cta]");
  const labelElement = document.querySelector("[data-employee-attendance-cta-label]");
  if (!button) return;
  button.disabled = mode !== "check-in" && mode !== "check-out";
  if (labelElement) labelElement.textContent = label;
}

function setEmployeeBusinessLabel(label) {
  document.querySelectorAll("[data-employee-business], [data-employee-business-sidebar]").forEach((element) => {
    element.textContent = label;
  });
}

async function loadEmployeeDashboardData(profile, dateKey = selectedDateKey) {
  const scheduleElement = document.querySelector("[data-employee-schedule]");
  const statusElement = document.querySelector("[data-employee-attendance-status]");
  const historyElement = document.querySelector("[data-employee-attendance-history]");
  const taskCountElement = document.querySelector("[data-employee-task-count]");
  const businessId = profile.businessIds?.[0];
  loadEmployeeTaskSummary(profile.uid, taskCountElement);
  const today = dateKey || getLocalDateKey();
  if (!businessId) {
    scheduleElement.innerHTML = "<strong>Belum ada bisnis.</strong><span>Hubungi Owner untuk mendapatkan penempatan bisnis.</span>";
    statusElement.textContent = "Belum terdaftar";
    historyElement.innerHTML = "<div class=\"role-empty-state\"><strong>Belum ada riwayat.</strong><span>Akun belum memiliki bisnis aktif.</span></div>";
    setEmployeeAttendanceCta("unavailable", "Check-in sekarang");
    setEmployeeBusinessLabel("Belum ada bisnis");
    return;
  }
  try {
    const [business, schedules, attendance] = await Promise.all([
      getBusiness(businessId),
      listEmployeeSchedules(profile.uid),
      listAttendance(profile.uid),
    ]);
    setEmployeeBusinessLabel(business?.name || "Bisnis aktif");
    const todaySchedule = pickActiveSchedule(schedules, { businessId, date: today });
    const todayShift = todaySchedule ? await getShift(todaySchedule.shiftId) : null;
    scheduleElement.innerHTML = todayShift
      ? `<strong>${escapeHtml(todayShift.name)}</strong><span>${escapeHtml(todayShift.startTime)} – ${escapeHtml(todayShift.endTime)} · toleransi ${todayShift.toleranceMinutes || 0} menit</span>`
      : "<strong>Belum ada jadwal hari ini.</strong><span>Owner atau Admin belum menetapkan shift untuk tanggal ini.</span>";

    const todayAttendance = attendance.filter((event) => event.businessId === businessId && getAttendanceDate(event) === today).sort((a, b) => getAttendanceTime(a).localeCompare(getAttendanceTime(b)));
    const checkIn = todayAttendance.find((event) => event.type === "check-in");
    const checkOut = todayAttendance.find((event) => event.type === "check-out");
    const offScheduleLabel = (event, complete) => {
      const review = event.reviewStatus || "pending";
      return `di luar jadwal · ${!complete ? "belum lengkap" : review === "approved" ? "disetujui" : review === "rejected" ? "ditolak" : "menunggu konfirmasi"}`;
    };
    statusElement.textContent = checkOut
      ? (checkOut.scheduleStatus === "unscheduled" ? offScheduleLabel(checkOut, true) : checkOut.attendanceStatus || "Tercatat")
      : checkIn
        ? (checkIn.scheduleStatus === "unscheduled" ? `Sudah check-in · ${offScheduleLabel(checkIn, false)}` : "Sudah check-in")
        : "Belum check-in";
    const currentAttendance = attendance.filter((event) => event.businessId === businessId && getAttendanceDate(event) === getLocalDateKey());
    const hasCheckIn = currentAttendance.some((event) => event.type === "check-in");
    const hasCheckOut = currentAttendance.some((event) => event.type === "check-out");
    if (hasCheckOut) setEmployeeAttendanceCta("selesai", "Absensi selesai");
    else if (hasCheckIn) setEmployeeAttendanceCta("check-out", "Check-out sekarang");
    else setEmployeeAttendanceCta("check-in", "Check-in sekarang");
    const history = attendance.filter((event) => event.businessId === businessId).sort((a, b) => `${getAttendanceDate(b)}${getAttendanceTime(b)}`.localeCompare(`${getAttendanceDate(a)}${getAttendanceTime(a)}`)).slice(0, 8);
    historyElement.innerHTML = history.length ? history.map((event) => {
      const rowStatus = event.scheduleStatus === "unscheduled"
        ? offScheduleLabel(event, event.type === "check-out")
        : event.attendanceStatus || "tercatat";
      return `<div class="employee-history-row"><div><strong>${event.type === "check-in" ? "Check-in" : "Check-out"}</strong><span>${formatDateLabel(getAttendanceDate(event))} · ${getAttendanceTime(event) || "waktu tersimpan"}</span></div><b>${escapeHtml(rowStatus)}</b></div>`;
    }).join("") : "<div class=\"role-empty-state\"><strong>Belum ada riwayat.</strong><span>Aktivitas check-in dan check-out Anda akan tampil di sini.</span></div>";
  } catch (error) {
    scheduleElement.innerHTML = `<strong>Data belum tersedia.</strong><span>${escapeHtml(error.message)}</span>`;
    historyElement.innerHTML = `<div class="role-empty-state"><strong>Riwayat gagal dimuat.</strong><span>${escapeHtml(error.message)}</span></div>`;
    setEmployeeAttendanceCta("unavailable", "Check-in sekarang");
    setEmployeeBusinessLabel("Belum ada bisnis");
  }
}

function getLocalDateKey(date = new Date()) {
  return getDateKey(date);
}

function getAttendanceDate(event) {
  return event.attendanceDate || event.clientRecordedAt?.slice(0, 10) || "";
}

function getAttendanceTime(event) {
  if (!event) return "";
  return event.recordedTime || event.clientRecordedAt?.slice(11, 16) || "";
}

function formatDateLabel(value) {
  if (!value) return "Tanggal tidak tersedia";
  return formatInAppZone(`${value}T00:00:00+07:00`, { day: "2-digit", month: "short", year: "numeric" });
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

function buildChartPaths(series) {
  const step = 640 / Math.max(1, series.length - 1);
  const points = series.map((item, index) => {
    const value = Number(item.percent);
    const hasValue = item.percent !== null && item.percent !== undefined && Number.isFinite(value);
    return { x: Math.round(index * step), y: hasValue ? Math.round(210 - value * 1.9) : null, hasValue };
  });
  if (!points.length) return { line: "M0 210 L640 210", fill: "M0 210 L640 210 L0 210Z", point: null };

  const segments = [];
  let current = [];
  points.forEach((point) => {
    if (!point.hasValue) {
      if (current.length) segments.push(current);
      current = [];
      return;
    }
    current.push(point);
  });
  if (current.length) segments.push(current);

  const draw = (segment) => segment.map((point, index) => `${index ? "L" : "M"}${point.x} ${point.y}`).join(" ");
  const line = segments.map(draw).join(" ") || "M0 210 L640 210";
  const fill = segments.map((segment) => `${draw(segment)} L${segment[segment.length - 1].x} 210 L${segment[0].x} 210 Z`).join(" ") || "M0 210 L640 210 L0 210Z";
  const withValues = points.filter((point) => point.hasValue);
  return { line, fill, point: withValues[withValues.length - 1] || null };
}

function applyDashboardData(viewModel) {
  dashboardViewModel = viewModel;
  const setText = (selector, value) => {
    const element = document.querySelector(selector);
    if (element) element.textContent = value;
  };
  const metrics = viewModel.metrics;
  const dateKey = viewModel.dateKey || selectedDateKey;
  const dateLabel = formatDateLabel(dateKey);
  const viewingToday = dateKey === getLocalDateKey();
  setText("[data-dashboard-date]", dateLabel);
  setText("[data-dashboard-eyebrow]", viewModel.generatedAt.toUpperCase());
  setText("[data-metric-attendance-label]", viewingToday ? "KEHADIRAN HARI INI" : "KEHADIRAN");
  setText("[data-metric-attendance]", `${metrics.attendancePercent}%`);
  setText("[data-metric-attendance-foot]", `${metrics.attendanceHadir} orang hadir · ${metrics.late} terlambat · ${metrics.alpa} alpa${metrics.unscheduled ? ` · ${metrics.unscheduled} di luar jadwal` : ""}`);
  setText("[data-metric-attendance-context]", viewingToday ? "data hari ini" : `data ${dateLabel}`);
  setText("[data-metric-people]", metrics.people);
  setText("[data-metric-people-foot]", `${metrics.businesses} bisnis`);
  setText("[data-metric-tasks]", metrics.runningTasks);
  setText("[data-metric-tasks-foot]", `${metrics.overdueTasks} terlambat`);
  setText("[data-metric-reviews]", metrics.pendingReviews);
  setText("[data-metric-reviews-foot]", `${metrics.pendingReviews} laporan · ${metrics.pendingRequests} pengajuan`);
  setText("[data-business-summary-label]", viewingToday ? "Ringkasan hari ini" : `Ringkasan ${dateLabel}`);
  setText("[data-quick-registrations]", `${metrics.pendingRegistrations} karyawan menunggu`);
  setText("[data-quick-reports]", `${metrics.pendingReviews} laporan perlu review`);

  const average = averageChartPercent(viewModel.chartSeries);
  setText("[data-chart-average]", average == null ? "—" : `${average}%`);
  setText("[data-chart-average-label]", average == null ? "belum ada jadwal" : "rata-rata hari berjadwal");
  const paths = buildChartPaths(viewModel.chartSeries);
  const fill = document.querySelector("[data-chart-fill]");
  const line = document.querySelector("[data-chart-line]");
  if (fill) fill.setAttribute("d", paths.fill);
  if (line) line.setAttribute("d", paths.line);
  const point = document.querySelector("[data-chart-point]");
  if (point) {
    if (paths.point) {
      point.style.display = "";
      point.setAttribute("cx", paths.point.x);
      point.setAttribute("cy", paths.point.y);
    } else {
      point.style.display = "none";
    }
  }
  const chartX = document.querySelector("[data-chart-x]");
  if (chartX) chartX.innerHTML = viewModel.chartSeries.map((item) => `<span title="${escapeHtml(item.date)}">${escapeHtml(item.label)}</span>`).join("");
  const chart = document.querySelector(".attendance-chart");
  if (chart) {
    const chartSummary = viewModel.chartSeries.map((item) => `${item.label} ${item.hasSchedule ? `${item.percent}%` : "tanpa jadwal"}`).join(", ");
    chart.setAttribute("aria-label", `Grafik kehadiran ${dateLabel}: ${chartSummary}`);
  }

  const businessColors = ["orange", "blue", "green", "purple"];
  const activeFilter = activityFilters.find((item) => item.value === activityFilter) || activityFilters[0];
  setText("[data-activity-filter-label]", activeFilter.label);
  const activityFilterButton = document.querySelector("[data-activity-filter]");
  if (activityFilterButton) activityFilterButton.setAttribute("aria-label", `Filter aktivitas: ${activeFilter.label}. Klik untuk mengganti.`);
  const visibleActivity = activityFilter === "all" ? viewModel.activity : viewModel.activity.filter((item) => item.statusGroup === activityFilter);
  const healthRows = viewModel.businessHealth.map((business, index) => `<div class="business-row"><div class="business-icon ${businessColors[index % businessColors.length]}">${escapeHtml(business.name.charAt(0))}</div><div class="business-info"><strong>${escapeHtml(business.name)}</strong><span><i data-lucide="map-pin"></i> ${escapeHtml(business.city)} · ${business.people} karyawan</span></div><div class="health-score"><b>${business.score}%</b><span class="${business.score < 75 ? "health-alert" : ""}">${escapeHtml(business.label)}</span></div></div>`).join("");
  const activityRows = visibleActivity.map((item) => `<div class="activity-row"><div class="activity-event"><span class="event-icon ${escapeHtml(item.statusTone)}"><i data-lucide="${escapeHtml(item.statusIcon)}"></i></span><div><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.detail)}</span></div></div><span class="person">${escapeHtml(item.actor)}</span><span class="time">${escapeHtml(item.time)}</span><span class="status-pill ${escapeHtml(item.statusTone)}">${escapeHtml(item.statusLabel)}</span></div>`).join("");

  const businessList = document.querySelector("[data-business-list]");
  if (businessList) businessList.innerHTML = healthRows || `<div class="role-empty-state"><strong>Belum ada bisnis aktif.</strong><span>Buat bisnis untuk melihat performa.</span></div>`;
  const activityList = document.querySelector("[data-activity-list]");
  if (activityList) activityList.innerHTML = activityRows
    ? `<div class="activity-header"><span>AKTIVITAS</span><span>OLEH</span><span>WAKTU</span><span>STATUS</span></div>${activityRows}`
    : `<div class="role-empty-state"><strong>Belum ada aktivitas.</strong><span>${activityFilter === "all" ? "Aktivitas terbaru akan muncul di sini." : `Tidak ada aktivitas dengan status ${escapeHtml(activeFilter.label.toLowerCase())}.`}</span></div>`;
  const adminDetail = document.querySelector("[data-admin-detail]");
  if (adminDetail) adminDetail.innerHTML = `<div class="role-empty-state"><strong>${metrics.businesses} bisnis terpantau.</strong><span>Hadir ${metrics.attendancePercent}%, ${metrics.runningTasks} tugas berjalan, ${metrics.pendingReviews} laporan perlu review.</span></div>${healthRows ? `<div class="business-list">${healthRows}</div>` : ""}`;
  renderDashboardIcons();
}

async function refreshDashboard(profile) {
  const restore = setRegionBusy(document.querySelector(".dashboard"));
  try {
    const viewModel = profile.role === "admin"
      ? await loadAdminDashboardData(profile, selectedDateKey)
      : await loadOwnerDashboardData(profile, selectedDateKey);
    applyDashboardData(viewModel);
    syncDeadlineNotifications(profile);
  } catch (error) {
    console.warn("[dashboard] gagal memuat data:", error?.message || error);
    const activityList = document.querySelector("[data-activity-list]");
    if (activityList) activityList.innerHTML = `<div class="role-empty-state"><strong>Data belum tersedia.</strong><span>${escapeHtml(error?.message || "Coba muat ulang halaman.")}</span></div>`;
    const adminDetail = document.querySelector("[data-admin-detail]");
    if (adminDetail) adminDetail.innerHTML = `<div class="role-empty-state"><strong>Data belum tersedia.</strong><span>${escapeHtml(error?.message || "Coba muat ulang halaman.")}</span></div>`;
  } finally {
    restore();
  }
}

function renderUnknownRoleState(profile) {
  app.innerHTML = `<main class="auth-shell pending-shell"><section class="auth-card pending-card"><p class="eyebrow">ROLE NOT CONFIGURED</p><h1>Access<br><em>pending.</em></h1><p>Role akun ${escapeHtml(profile?.email || "ini")} belum dikonfigurasi. Hubungi Owner perusahaan.</p><button class="primary-button" data-sign-out>Kembali ke login</button></section></main>`;
  app.querySelector("[data-sign-out]").addEventListener("click", () => signOutUser());
}

function sidebarFocusables(sidebar) {
  return [...sidebar.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
    .filter((element) => element.getClientRects().length && !element.closest("[hidden]"));
}

function wireDashboardChrome() {
  const sidebar = document.querySelector("#sidebar");
  const trigger = document.querySelector("[data-sidebar-open]");
  if (!sidebar) return;

  const appShell = sidebar.closest(".app-shell") || document.body;
  let scrim = appShell.querySelector("[data-sidebar-scrim]");
  if (!scrim) {
    scrim = document.createElement("button");
    scrim.type = "button";
    scrim.className = "sidebar-scrim";
    scrim.dataset.sidebarScrim = "true";
    scrim.tabIndex = -1;
    scrim.setAttribute("aria-label", "Tutup menu");
    scrim.hidden = true;
    appShell.append(scrim);
  }

  const mobileQuery = window.matchMedia("(max-width: 720px)");
  const isMobile = () => mobileQuery.matches;
  let returnFocus = trigger;

  const setOpen = (open, { moveFocus = false, restoreFocus = false } = {}) => {
    sidebar.classList.toggle("open", open);
    if (trigger) trigger.setAttribute("aria-expanded", String(open));
    scrim.hidden = !open;

    if (isMobile()) {
      sidebar.toggleAttribute("inert", !open);
      if (open) sidebar.removeAttribute("aria-hidden");
      else sidebar.setAttribute("aria-hidden", "true");
    } else {
      sidebar.removeAttribute("inert");
      sidebar.removeAttribute("aria-hidden");
    }

    if (open) {
      returnFocus = document.activeElement;
      if (moveFocus) {
        requestAnimationFrame(() => {
          (sidebar.querySelector("[data-sidebar-close]") || sidebarFocusables(sidebar)[0])?.focus();
        });
      }
    } else if (restoreFocus) {
      (returnFocus instanceof HTMLElement ? returnFocus : trigger)?.focus();
    }
  };

  trigger?.addEventListener("click", () => {
    setOpen(!sidebar.classList.contains("open"), { moveFocus: true });
  });
  document.querySelectorAll("[data-sidebar-close]").forEach((button) => {
    button.addEventListener("click", () => setOpen(false, { restoreFocus: true }));
  });
  document.querySelectorAll("#sidebar .nav-item").forEach((item) => {
    item.addEventListener("click", () => {
      if (isMobile()) setOpen(false, { restoreFocus: true });
    });
  });

  document.addEventListener("keydown", (event) => {
    const open = sidebar.classList.contains("open");
    if (!open) return;
    if (event.key === "Escape") {
      const openMenu = sidebar.querySelector(".business-switcher-menu:not([hidden]), .org-switch-menu:not([hidden])");
      if (openMenu) return;
      event.preventDefault();
      setOpen(false, { restoreFocus: true });
      return;
    }
    if (event.key !== "Tab" || !isMobile()) return;
    const focusables = sidebarFocusables(sidebar);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (!sidebar.contains(document.activeElement)) {
      event.preventDefault();
      first.focus();
    } else if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  const syncViewport = () => {
    if (isMobile() && !sidebar.classList.contains("open")) {
      sidebar.classList.remove("open");
      sidebar.toggleAttribute("inert", true);
      sidebar.setAttribute("aria-hidden", "true");
      if (trigger) trigger.setAttribute("aria-expanded", "false");
      scrim.hidden = true;
      return;
    }
    if (!isMobile()) {
      sidebar.classList.remove("open");
      sidebar.removeAttribute("inert");
      sidebar.removeAttribute("aria-hidden");
      if (trigger) trigger.setAttribute("aria-expanded", "false");
      scrim.hidden = true;
    }
  };
  if (mobileQuery.addEventListener) mobileQuery.addEventListener("change", syncViewport);
  else mobileQuery.addListener?.(syncViewport);
  syncViewport();

  document.querySelector("[data-sign-out]")?.addEventListener("click", () => signOutUser());
}

function wireDisclosure(button, menu) {
  if (!button || !menu) return { close: () => {} };
  if (!menu.id) menu.id = `disclosure-${Math.random().toString(36).slice(2)}`;
  button.setAttribute("aria-controls", menu.id);
  button.setAttribute("aria-expanded", "false");

  const setOpen = (open, { focusFirst = false, restoreFocus = false } = {}) => {
    menu.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
    if (open && focusFirst) {
      requestAnimationFrame(() => {
        const target = menu.querySelector('[aria-current="true"], button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])');
        target?.focus();
      });
    } else if (!open && restoreFocus) {
      button.focus();
    }
  };

  button.addEventListener("click", (event) => {
    event.stopPropagation();
    setOpen(menu.hidden, { focusFirst: true });
  });
  document.addEventListener("click", (event) => {
    if (!menu.hidden && !menu.contains(event.target) && !button.contains(event.target)) setOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || menu.hidden) return;
    event.preventDefault();
    setOpen(false, { restoreFocus: true });
  });

  return { setOpen };
}

function applyProfileIdentity(profile) {
  document.querySelectorAll("[data-profile-name]").forEach((element) => { element.textContent = profile?.displayName || "User"; });
  document.querySelectorAll("[data-profile-role]").forEach((element) => { element.textContent = profileRoleLabel(profile); });
  document.querySelectorAll("[data-profile-avatar]").forEach((element) => {
    element.innerHTML = profileAvatarContent(profile);
  });
  wireProfileAvatarFallback(profile);
}

function wireProfileAvatarFallback(profile) {
  document.querySelectorAll("[data-profile-avatar] [data-profile-image]").forEach((image) => image.addEventListener("error", () => {
    const holder = image.closest("[data-profile-avatar]");
    if (holder) holder.textContent = profileInitials(profile?.displayName);
  }, { once: true }));
}

function wireProfileEditor(profile) {
  document.querySelectorAll("[data-open-profile]").forEach((button) => button.addEventListener("click", (event) => {
    event.preventDefault();
    openProfileEditor(profile, applyProfileIdentity);
  }));
}

function renderDashboardIcons() {
  createIcons({ icons: { Menu, X, ChevronDown, Bell, LayoutDashboard, Building2, Users, UserCog, FileText, CalendarDays, Clock3, ClipboardCheck, FileBarChart2, Settings2, ArrowUpRight, ArrowDownRight, MoreHorizontal, MapPin, Check, AlertCircle, CircleDashed, Search, Plus, LogOut, ShieldCheck, FolderOpen, Megaphone } });
}

function updateDashboardDateLabels(dateKey) {
  document.querySelectorAll("[data-dashboard-date]").forEach((element) => {
    element.textContent = formatDateLabel(dateKey);
  });
  document.querySelectorAll(".date-filter").forEach((button) => {
    button.setAttribute("aria-label", `Pilih tanggal data dashboard. Tanggal aktif ${formatDateLabel(dateKey)}.`);
  });
}

function wireDateFilters(profile, onDateChange) {
  document.querySelectorAll(".date-filter").forEach((button) => {
    if (button.parentElement?.querySelector("[data-dashboard-date-input]")) return;
    const input = document.createElement("input");
    input.type = "date";
    input.value = selectedDateKey || getLocalDateKey();
    input.id = `dashboard-date-${Math.random().toString(36).slice(2)}`;
    input.className = "date-filter-input";
    input.tabIndex = -1;
    input.dataset.dashboardDateInput = "true";
    input.setAttribute("aria-label", "Pilih tanggal data dashboard");
    button.after(input);
    button.setAttribute("aria-controls", input.id);
    updateDashboardDateLabels(input.value);
    button.addEventListener("click", () => {
      try {
        input.showPicker();
      } catch {
        input.click();
      }
    });
    input.addEventListener("change", () => {
      if (!input.value) return;
      selectedDateKey = input.value;
      updateDashboardDateLabels(selectedDateKey);
      onDateChange?.(selectedDateKey);
    });
  });
}

function wireActivityFilter() {
  const button = document.querySelector("[data-activity-filter]");
  if (!button) return;
  button.addEventListener("click", () => {
    const index = activityFilters.findIndex((item) => item.value === activityFilter);
    activityFilter = activityFilters[(index + 1) % activityFilters.length].value;
    if (dashboardViewModel) applyDashboardData(dashboardViewModel);
  });
}

async function wireBusinessSwitcher(profile, onScopeChange) {
  const button = document.querySelector("[data-business-switcher]");
  const menu = document.querySelector("[data-business-switcher-menu]");
  const label = document.querySelector("[data-business-switcher-label]");
  if (!button || !menu || !label) return;
  const disclosure = wireDisclosure(button, menu);
  const defaultLabel = profile.role === "admin" ? "Bisnis ditugaskan" : "Semua bisnis";
  const applyScope = (business) => {
    const name = business?.name || "";
    profile.selectedBusinessName = name || null;
    label.textContent = name || defaultLabel;
    menu.querySelectorAll("[data-business-scope]").forEach((option) => {
      const selected = (option.dataset.businessScope || null) === (profile.selectedBusinessId || null);
      option.classList.toggle("is-active", selected);
      if (selected) option.setAttribute("aria-current", "true");
      else option.removeAttribute("aria-current");
    });
    const breadcrumb = document.querySelector(".breadcrumb strong");
    if (breadcrumb && (business || profile.role === "owner")) breadcrumb.textContent = name || "Overview";
    const scopeCopy = document.querySelector("[data-dashboard-scope]");
    if (scopeCopy) {
      if (business) scopeCopy.textContent = `Ringkasan operasional ${name} dalam satu pandangan.`;
      else if (profile.role === "owner") scopeCopy.textContent = "Semua yang perlu Anda tahu tentang seluruh operasional hari ini, dalam satu pandangan.";
    }
  };
  try {
    const businesses = await listBusinessesForOrganization(profile.organizationId);
    const activeBusinesses = businesses.filter((business) => business.status !== "inactive");
    menu.innerHTML = `<button type="button" data-business-scope="">Semua bisnis<span>Ringkasan seluruh organization</span></button>${activeBusinesses.map((business) => `<button type="button" data-business-scope="${business.id}">${escapeHtml(business.name)}<span>${escapeHtml(business.city || "Kota belum diatur")}</span></button>`).join("")}`;
    const selectedBusiness = activeBusinesses.find((business) => business.id === profile.selectedBusinessId);
    if (selectedBusiness || !profile.selectedBusinessId) applyScope(selectedBusiness || null);
    else label.textContent = profile.selectedBusinessName || "Bisnis terpilih";
    menu.querySelectorAll("[data-business-scope]").forEach((option) => option.addEventListener("click", () => {
      const business = activeBusinesses.find((item) => item.id === option.dataset.businessScope);
      profile.selectedBusinessId = option.dataset.businessScope || null;
      applyScope(business || null);
      disclosure.setOpen(false, { restoreFocus: true });
      if (typeof onScopeChange === "function") onScopeChange();
    }));
  } catch (error) {
    menu.innerHTML = `<span class="business-switcher-error">${escapeHtml(error.message)}</span>`;
  }
}

function stopProfileStatusWatcher() {
  stopStatusWatcher?.();
  stopStatusWatcher = null;
}

function renderPendingState(profile, onApproved) {
  stopProfileStatusWatcher();
  app.innerHTML = `<main class="auth-shell pending-shell"><section class="auth-card pending-card"><div class="brand-mark">YB</div><p class="eyebrow">REGISTRATION RECEIVED</p><h1>Almost<br><em>there.</em></h1><p>Halo ${profile?.displayName || ""}, pendaftaran Anda sedang menunggu persetujuan Owner. Anda akan dapat masuk setelah status akun disetujui.</p><button class="primary-button" data-sign-out>Keluar dari akun</button></section></main>`;
  app.querySelector("[data-sign-out]").addEventListener("click", () => signOutUser());
  stopStatusWatcher = watchUserProfile(profile.uid, (fresh) => {
    if (fresh.status === "active") {
      stopProfileStatusWatcher();
      onApproved?.(fresh);
    } else if (fresh.status === "inactive" || fresh.status === "suspended") {
      renderInactiveState();
    }
  });
}

function renderInactiveState() {
  stopProfileStatusWatcher();
  app.innerHTML = `<main class="auth-shell pending-shell"><section class="auth-card pending-card"><div class="brand-mark">YB</div><p class="eyebrow">ACCESS REMOVED</p><h1>No longer<br><em>active.</em></h1><p>Akses Owner Anda sudah dinonaktifkan. Hubungi Owner aktif perusahaan jika ini tidak sesuai.</p><button class="primary-button" data-sign-out>Kembali ke login</button></section></main>`;
  app.querySelector("[data-sign-out]").addEventListener("click", () => signOutUser());
}

async function resolveSession(profile) {
  stopProfileStatusWatcher();
  if (profile.status === "inactive" || profile.status === "suspended") {
    renderInactiveState();
    return;
  }
  if (profile.role === "admin") {
    try {
      const memberships = await listMembershipsForUser(profile.uid, profile.organizationId);
      const activeMemberships = memberships.filter((item) => item.status !== "inactive");
      profile.memberships = activeMemberships;
      const businessIds = [...new Set(activeMemberships.map((item) => item.businessId))];
      const permissions = [...new Set(activeMemberships.flatMap((item) => item.permissions || []))];
      const stale = JSON.stringify(businessIds) !== JSON.stringify(profile.businessIds || [])
        || JSON.stringify(permissions) !== JSON.stringify(profile.permissions || []);
      if (stale) await updateUserProfile(profile.uid, { businessIds, permissions });
      profile.businessIds = businessIds;
      profile.permissions = permissions;
    } catch (syncError) { console.warn("[auth] admin access sync:", syncError?.message || syncError); }
  }
  if (profile.status !== "active") {
    renderPendingState(profile, (fresh) => resolveSession(fresh));
    return;
  }
  if (!auditedLogins.has(profile.uid)) {
    auditedLogins.add(profile.uid);
    logAuditSafe({ profile, action: "login", targetType: "user", targetId: profile.uid });
  }
  if (profile.role === "employee" && !announcementSessions.has(profile.uid)) {
    announcementSessions.add(profile.uid);
    showEmployeeAnnouncements(profile);
  }
  renderDashboard(profile);
}

subscribeToAuth(async (user) => {
  stopProfileStatusWatcher();
  if (!user) {
    stopNotificationBadges();
    announcementSessions.clear();
    stopLocationTracking({ clearRemote: true });
    stopLocationStatusWatcher?.();
    stopLocationStatusWatcher = null;
    renderAuthScreen(app, { onAuthenticated: resolveSession });
    return;
  }
  stopBusinessWatcher();
  try {
    const profile = await getUserProfile(user.uid);
    if (!profile) {
      renderAuthScreen(app, { onAuthenticated: resolveSession });
      return;
    }
    await resolveSession(profile);
  } catch (error) {
    app.innerHTML = `<main class="auth-shell pending-shell"><section class="auth-card pending-card"><p class="eyebrow">WORKSPACE ERROR</p><h1>Could not<br><em>load.</em></h1><p>${escapeHtml(error.message)}</p><button class="primary-button" data-sign-out>Keluar</button></section></main>`;
    app.querySelector("[data-sign-out]").addEventListener("click", () => signOutUser());
  }
});
