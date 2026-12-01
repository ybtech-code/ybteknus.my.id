import { listBusinessesForOrganization, listEmployeesForBusiness } from "../../lib/firestore/repositories.js";
import { escapeHtml, safeUrl, setBusy } from "../../lib/utils/html.js";
import { getDateKey } from "../../lib/utils/time.js";
import {
  ANNOUNCEMENT_SCHEDULE_TYPES,
  ANNOUNCEMENT_WEEKDAYS,
  formatAnnouncementSchedule,
  isAnnouncementDue,
  normalizeDurationSeconds,
} from "./announcement-schedule.js";
import {
  isAnnouncementForEmployee,
  loadAnnouncements,
  loadUserAnnouncements,
  markSeen,
  removeAnnouncement,
  saveAnnouncement,
  uploadAnnouncementImage,
} from "./announcement-service.js";

let popupActive = false;

export async function openAnnouncementManager({ profile, mount = null, pageMode = false, onClose = null } = {}) {
  const overlay = document.createElement("div");
  overlay.className = pageMode ? "announcement-overlay announcement-page" : "announcement-overlay";
  overlay.innerHTML = `<section class="announcement-modal${pageMode ? " announcement-page-shell" : ""}" role="${pageMode ? "region" : "dialog"}"${pageMode ? "" : ' aria-modal="true"'} aria-labelledby="announcement-title">
    <div class="announcement-modal-head"><div><p class="eyebrow">ANNOUNCEMENTS</p><h2 id="announcement-title">Pengumuman</h2><p>Buat pengumuman teks atau gambar untuk karyawan pada satu bisnis.</p></div>${pageMode ? "" : '<button class="icon-button announcement-close" aria-label="Tutup">×</button>'}</div>
    <p class="announcement-message" data-announcement-message role="status"></p>
    <div class="announcement-page-grid">
      <div class="announcement-list-panel"><div class="announcement-panel-head"><h3>Daftar pengumuman</h3><span data-announcement-count>0 pengumuman</span></div><div class="announcement-list" data-announcement-list><p class="announcement-empty">Memuat pengumuman...</p></div></div>
      <form class="announcement-form" data-announcement-form>
        <div class="announcement-form-grid">
          <div class="field"><label for="announcement-business">Bisnis tujuan</label><select id="announcement-business" name="businessId" required><option value="">Memuat bisnis...</option></select></div>
          <div class="field"><label for="announcement-media-type">Jenis pengumuman</label><select id="announcement-media-type" name="mediaType"><option value="text">Teks</option><option value="image">Gambar</option></select></div>
          <div class="field announcement-title-field"><label for="announcement-title-input">Judul</label><input id="announcement-title-input" name="title" placeholder="Judul pengumuman" required /></div>
          <div class="field announcement-text-field" data-announcement-text-fields><label for="announcement-body">Isi pengumuman</label><textarea id="announcement-body" name="body" rows="5" placeholder="Tulis pengumuman di sini" required></textarea></div>
          <div class="field announcement-image-field" data-announcement-image-fields hidden><label for="announcement-image">Gambar pengumuman</label><input id="announcement-image" type="file" accept="image/*" data-announcement-image-file hidden /><div class="announcement-image-preview" data-announcement-image-preview hidden></div><button class="secondary-button" type="button" data-announcement-image-pick>Pilih gambar</button><small class="field-hint" data-announcement-image-hint>JPG/PNG, maksimal 10 MB.</small></div>
          <div class="field"><label for="announcement-audience">Penerima</label><select id="announcement-audience" name="audience"><option value="all">Semua karyawan di bisnis ini</option><option value="selected">Sebagian / personal</option></select></div>
          <div class="field announcement-employee-field" data-announcement-employee-field hidden><label>Pilih karyawan</label><div class="announcement-employee-list" data-announcement-employees><p class="field-hint">Pilih bisnis terlebih dahulu.</p></div></div>
          <div class="field"><label for="announcement-schedule-type">Jadwal tampil</label><select id="announcement-schedule-type" name="scheduleType">${ANNOUNCEMENT_SCHEDULE_TYPES.map(([value, label]) => `<option value="${value}">${label}</option>`).join("")}</select></div>
          <div class="field"><label for="announcement-start-date">Mulai</label><input id="announcement-start-date" name="startDate" type="date" required /></div>
          <div class="field announcement-end-field" data-announcement-end-field hidden><label for="announcement-end-date">Sampai</label><input id="announcement-end-date" name="endDate" type="date" required /></div>
          <div class="field announcement-weekday-field" data-announcement-weekday-field hidden><label>Hari tampil</label><div class="announcement-weekdays">${ANNOUNCEMENT_WEEKDAYS.map(([value, label]) => `<label><input type="checkbox" name="weekdays" value="${value}" /> ${label}</label>`).join("")}</div></div>
          <div class="field"><label for="announcement-duration">Durasi tampil (detik)</label><input id="announcement-duration" name="durationSeconds" type="number" min="5" max="60" value="10" required /></div>
        </div>
        <div class="announcement-form-actions"><button class="primary-button" type="submit">Simpan pengumuman</button><button class="secondary-button" type="button" data-announcement-reset>Batal</button></div>
      </form>
    </div>
  </section>`;
  if (pageMode && mount) mount.innerHTML = "";
  (mount || document.body).append(overlay);
  const close = () => { overlay.remove(); onClose?.(); };
  overlay.querySelector(".announcement-close")?.addEventListener("click", close);
  overlay.addEventListener("click", (event) => { if (!pageMode && event.target === overlay) close(); });

  const message = overlay.querySelector("[data-announcement-message]");
  const list = overlay.querySelector("[data-announcement-list]");
  const count = overlay.querySelector("[data-announcement-count]");
  const form = overlay.querySelector("[data-announcement-form]");
  const businessSelect = overlay.querySelector("#announcement-business");
  const mediaType = overlay.querySelector("#announcement-media-type");
  const textFields = overlay.querySelector("[data-announcement-text-fields]");
  const imageFields = overlay.querySelector("[data-announcement-image-fields]");
  const imageInput = overlay.querySelector("[data-announcement-image-file]");
  const imagePreview = overlay.querySelector("[data-announcement-image-preview]");
  const imageHint = overlay.querySelector("[data-announcement-image-hint]");
  const audience = overlay.querySelector("#announcement-audience");
  const employeeField = overlay.querySelector("[data-announcement-employee-field]");
  const employeeList = overlay.querySelector("[data-announcement-employees]");
  const scheduleType = overlay.querySelector("#announcement-schedule-type");
  const startDate = overlay.querySelector("#announcement-start-date");
  const endDate = overlay.querySelector("#announcement-end-date");
  const endField = overlay.querySelector("[data-announcement-end-field]");
  const weekdayField = overlay.querySelector("[data-announcement-weekday-field]");

  const today = getDateKey();
  startDate.value = today;
  endDate.value = today;
  const businesses = (await listBusinessesForOrganization(profile.organizationId).catch(() => [])).filter((item) => item.status !== "inactive");
  const businessNames = new Map(businesses.map((item) => [item.id, item.name]));
  businessSelect.innerHTML = `<option value="">Pilih bisnis</option>${businesses.map((item) => `<option value="${item.id}">${escapeHtml(item.name)}</option>`).join("")}`;
  let employees = [];
  let editingId = "";
  let existingImage = null;
  let pendingFile = null;

  const setMessage = (text, isError = false) => {
    message.textContent = text;
    message.classList.toggle("is-error", Boolean(isError));
  };

  const renderEmployeeChoices = (selectedIds = []) => {
    if (!employees.length) {
      employeeList.innerHTML = `<p class="field-hint">Belum ada karyawan aktif pada bisnis ini.</p>`;
      return;
    }
    const selected = new Set(selectedIds);
    employeeList.innerHTML = employees.map((employee) => `<label class="announcement-employee-choice"><input type="checkbox" name="targetUserIds" value="${employee.id}"${selected.has(employee.id) ? " checked" : ""} /><span>${escapeHtml(employee.displayName || employee.email || "Tanpa nama")}</span></label>`).join("");
  };

  const loadEmployees = async (businessId, selectedIds = []) => {
    employees = businessId ? await listEmployeesForBusiness(profile.organizationId, businessId).catch(() => []) : [];
    renderEmployeeChoices(selectedIds);
  };

  const toggleConditionalFields = () => {
    const isText = mediaType.value === "text";
    textFields.hidden = !isText;
    imageFields.hidden = isText;
    employeeField.hidden = audience.value !== "selected";
    const isOnce = scheduleType.value === "once";
    endField.hidden = isOnce;
    weekdayField.hidden = scheduleType.value !== "weekly";
    endDate.required = !isOnce;
    form.querySelector("#announcement-body").required = isText;
  };

  const showImagePreview = (url, label) => {
    const safe = safeUrl(url);
    imagePreview.hidden = !safe;
    imagePreview.innerHTML = safe ? `<img src="${escapeHtml(safe)}" alt="Pratinjau gambar pengumuman" /><small>${escapeHtml(label || "")}</small>` : "";
  };

  const resetForm = () => {
    form.reset();
    editingId = "";
    existingImage = null;
    pendingFile = null;
    startDate.value = today;
    endDate.value = today;
    form.querySelector("#announcement-duration").value = "10";
    audience.value = "all";
    scheduleType.value = "once";
    imageInput.value = "";
    imageHint.textContent = "JPG/PNG, maksimal 10 MB.";
    showImagePreview("", "");
    form.querySelectorAll('input[name="weekdays"]').forEach((input) => { input.checked = ["monday", "tuesday", "wednesday", "thursday", "friday"].includes(input.value); });
    toggleConditionalFields();
    renderEmployeeChoices();
  };

  const renderList = async () => {
    let records = [];
    try {
      records = await loadAnnouncements(profile);
    } catch (error) {
      console.warn("[announcements] list:", error?.code || error?.message || error);
      setMessage(error?.message || "Gagal memuat pengumuman.", true);
    }
    count.textContent = `${records.length} pengumuman`;
    list.innerHTML = records.length ? records.map((item) => {
      const imageUrl = safeUrl(item.imageUrl);
      const target = item.audience === "all" ? "Semua karyawan" : `${(item.targetUserIds || []).length} karyawan`;
      return `<article class="announcement-row"><div class="announcement-row-mark">${item.mediaType === "image" ? "IMG" : "TXT"}</div><div class="announcement-row-copy"><strong>${escapeHtml(item.title || "Pengumuman")}</strong><span>${escapeHtml(businessNames.get(item.businessId) || "Bisnis")} · ${escapeHtml(target)} · ${escapeHtml(formatAnnouncementSchedule(item))}</span><small>${escapeHtml(item.status || "active")} · ${Number(item.durationSeconds) || 10} detik${imageUrl ? " · gambar tersedia" : ""}</small></div><div class="announcement-row-actions"><button class="secondary-button" data-announcement-edit="${item.id}">Edit</button><button class="reject-registration" data-announcement-delete="${item.id}">Hapus</button></div><p class="announcement-error" role="alert"></p></article>`;
    }).join("") : `<div class="role-empty-state"><strong>Belum ada pengumuman.</strong><span>Buat pengumuman pertama untuk karyawan Anda.</span></div>`;
    list.querySelectorAll("[data-announcement-edit]").forEach((button) => button.addEventListener("click", () => {
      const item = records.find((record) => record.id === button.dataset.announcementEdit);
      if (!item) return;
      editingId = item.id;
      existingImage = item.mediaType === "image" ? { imageUrl: item.imageUrl, imagePublicId: item.imagePublicId, fileId: item.fileId } : null;
      pendingFile = null;
      businessSelect.value = item.businessId || "";
      mediaType.value = item.mediaType === "image" ? "image" : "text";
      form.querySelector("#announcement-title-input").value = item.title || "";
      form.querySelector("#announcement-body").value = item.body || "";
      audience.value = item.audience === "selected" ? "selected" : "all";
      scheduleType.value = item.scheduleType || "once";
      startDate.value = item.startDate || today;
      endDate.value = item.endDate || item.startDate || today;
      form.querySelector("#announcement-duration").value = String(normalizeDurationSeconds(item.durationSeconds));
      form.querySelectorAll('input[name="weekdays"]').forEach((input) => { input.checked = (item.weekdays || []).includes(input.value); });
      showImagePreview(existingImage?.imageUrl || "", existingImage ? "Gambar tersimpan" : "");
      toggleConditionalFields();
      loadEmployees(businessSelect.value, item.targetUserIds || []);
      form.scrollIntoView({ behavior: "smooth", block: "start" });
      setMessage("Sedang mengedit pengumuman. Simpan untuk memperbarui.");
    }));
    list.querySelectorAll("[data-announcement-delete]").forEach((button) => button.addEventListener("click", async () => {
      const item = records.find((record) => record.id === button.dataset.announcementDelete);
      if (!item || !window.confirm(`Hapus pengumuman "${item.title || "Pengumuman"}"?`)) return;
      const restore = setBusy(button, "Menghapus...");
      try {
        await removeAnnouncement(profile, item);
        if (editingId === item.id) resetForm();
        setMessage("Pengumuman dihapus.");
        await renderList();
      } catch (error) { setMessage(error.message, true); }
      finally { restore(); }
    }));
  };

  businessSelect.addEventListener("change", () => { existingImage = null; pendingFile = null; showImagePreview("", ""); toggleConditionalFields(); loadEmployees(businessSelect.value); });
  mediaType.addEventListener("change", toggleConditionalFields);
  audience.addEventListener("change", toggleConditionalFields);
  scheduleType.addEventListener("change", toggleConditionalFields);
  overlay.querySelector("[data-announcement-reset]").addEventListener("click", () => { resetForm(); setMessage(""); });
  overlay.querySelector("[data-announcement-image-pick]").addEventListener("click", () => imageInput.click());
  imageInput.addEventListener("change", () => {
    const file = imageInput.files?.[0];
    pendingFile = null;
    if (!file) { showImagePreview(existingImage?.imageUrl || "", existingImage ? "Gambar tersimpan" : ""); return; }
    if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) {
      imageHint.textContent = "Hanya JPG/PNG dengan ukuran maksimal 10 MB.";
      imageInput.value = "";
      return;
    }
    pendingFile = file;
    showImagePreview(URL.createObjectURL(file), file.name);
    imageHint.textContent = `${file.name} siap diunggah.`;
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    setMessage("");
    const formData = new FormData(form);
    const data = Object.fromEntries(formData);
    data.targetUserIds = formData.getAll("targetUserIds");
    data.weekdays = formData.getAll("weekdays");
    if (!data.businessId || !data.title?.trim()) { setMessage("Bisnis dan judul wajib diisi.", true); return; }
    if (data.mediaType === "text" && !data.body?.trim()) { setMessage("Isi pengumuman wajib diisi untuk pengumuman teks.", true); return; }
    if (data.scheduleType !== "once" && (!data.endDate || data.endDate < data.startDate)) { setMessage("Tanggal selesai tidak boleh sebelum tanggal mulai.", true); return; }
    if (data.scheduleType === "weekly" && !(data.weekdays || []).length) { setMessage("Pilih minimal satu hari untuk jadwal mingguan.", true); return; }
    if (data.mediaType === "image" && !pendingFile && !existingImage?.imageUrl) { setMessage("Pilih gambar pengumuman terlebih dahulu.", true); return; }
    const payload = {
      title: data.title.trim(),
      body: data.body || "",
      mediaType: data.mediaType,
      businessId: data.businessId,
      audience: data.audience,
      targetUserIds: data.targetUserIds || [],
      scheduleType: data.scheduleType,
      startDate: data.startDate,
      endDate: data.endDate,
      weekdays: data.weekdays || [],
      durationSeconds: normalizeDurationSeconds(data.durationSeconds),
      imageUrl: existingImage?.imageUrl || "",
      imagePublicId: existingImage?.imagePublicId || "",
      fileId: existingImage?.fileId || "",
    };
    const submit = form.querySelector('button[type="submit"]');
    const restore = setBusy(submit, "Menyimpan...");
    try {
      const saved = await saveAnnouncement(profile, payload, editingId);
      const id = saved.id;
      editingId = id;
      if (pendingFile) {
        imageHint.textContent = "Mengunggah gambar... 0%";
        const uploaded = await uploadAnnouncementImage({
          profile,
          announcementId: id,
          businessId: data.businessId,
          file: pendingFile,
          onProgress: (progress) => { imageHint.textContent = `Mengunggah gambar... ${progress}%`; },
        });
        existingImage = uploaded;
        await saveAnnouncement(profile, { ...payload, ...uploaded }, id);
      }
      setMessage("Pengumuman berhasil disimpan.");
      pendingFile = null;
      imageInput.value = "";
      showImagePreview(existingImage?.imageUrl || "", existingImage ? "Gambar tersimpan" : "");
      await renderList();
    } catch (error) { setMessage(error.message || "Gagal menyimpan pengumuman.", true); }
    finally { restore(); }
  });

  resetForm();
  await renderList();
  return { close };
}

export async function openAnnouncementPopup(profile, announcements = []) {
  if (popupActive || profile?.role !== "employee") return;
  const candidates = announcements
    .filter((item) => isAnnouncementForEmployee(profile, item) && isAnnouncementDue(item) && !(item.seenBy || []).includes(profile.uid))
    .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  if (!candidates.length) return;
  popupActive = true;
  const overlay = document.createElement("div");
  overlay.className = "announcement-overlay";
  document.body.append(overlay);
  const queue = [...candidates];
  let timer = null;

  const showNext = () => {
    const announcement = queue.shift();
    if (!announcement) {
      overlay.remove();
      popupActive = false;
      return;
    }
    const imageUrl = announcement.mediaType === "image" ? safeUrl(announcement.imageUrl) : "";
    overlay.innerHTML = imageUrl
      ? `<section class="announcement-modal announcement-modal-image" role="dialog" aria-modal="true" aria-label="Pengumuman"><img class="announcement-popup-image" src="${escapeHtml(imageUrl)}" alt="Pengumuman" /><button class="icon-button announcement-close" aria-label="Tutup pengumuman">×</button></section>`
      : `<section class="announcement-modal announcement-modal-text" role="dialog" aria-modal="true" aria-labelledby="announcement-popup-title"><div class="announcement-text-box"><p class="eyebrow">PENGUMUMAN</p><h2 id="announcement-popup-title">${escapeHtml(announcement.title || "Pengumuman")}</h2><p>${escapeHtml(announcement.body || "")}</p></div><button class="icon-button announcement-close" aria-label="Tutup pengumuman">×</button></section>`;
    const closeCurrent = () => {
      if (timer) clearTimeout(timer);
      timer = null;
      markSeen(profile, announcement.id).catch((error) => console.warn("[announcements] seen:", error?.message || error));
      showNext();
    };
    overlay.querySelector(".announcement-close").addEventListener("click", closeCurrent);
    timer = setTimeout(closeCurrent, normalizeDurationSeconds(announcement.durationSeconds) * 1000);
  };

  showNext();
}

export async function showEmployeeAnnouncements(profile) {
  try {
    const announcements = await loadUserAnnouncements(profile);
    await openAnnouncementPopup(profile, announcements);
  } catch (error) {
    console.warn("[announcements] load:", error?.message || error);
  }
}
