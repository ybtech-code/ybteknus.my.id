import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const read = (path) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");

const payload = read("../../src/features/tasks/task-payload.js");
const view = read("../../src/features/tasks/task-view.js");
const uploadApi = read("../../api/file-upload.js");
const uploadService = read("../../src/features/files/file-upload-service.js");
const dailyView = read("../../src/features/reports/daily-report-view.js");
const css = read("../../src/styles/main.css");

describe("task detail flow", () => {
  it("stores per-item evidence inside checklistByUser", async () => {
    const { buildTaskPayload } = await import("../../src/features/tasks/task-payload.js");
    const result = buildTaskPayload({
      profile: { uid: "owner1", organizationId: "org1" },
      businessId: "b1",
      assigneeIds: ["u1"],
      fields: { title: "Tugas", checklist: "Satu\nDua", checklistPhotoEnabled: "on", evidenceRequired: "photo" },
    });
    expect(result.checklistPhotoEnabled).toBe(true);
    expect(result.checklistByUser.u1[0]).toMatchObject({ id: "item-1", completed: false, evidenceFileId: null, evidenceUrl: null, evidenceAt: null });
    expect(payload).toContain("checklistPhotoEnabled");
  });

  it("gates completion and submission behind checklist, photo, and written requirements", () => {
    expect(view).toContain("data-detail-check");
    expect(view).toContain("data-detail-upload");
    expect(view).toContain('const photoRequired = task.evidenceRequired === "photo";');
    expect(view).toContain('const writtenRequired = ["written", "mixed"].includes(task.reportFormat)');
    expect(view).toContain("const canComplete = task.status === \"in-progress\" && allChecked && evidenceOk");
    expect(view).toContain("const canSubmit = [\"completed\", \"revision\"].includes(task.status)");
    expect(view).toContain("Laporan tertulis wajib diisi.");
  });

  it("locks the checklist after submission", () => {
    expect(view).toContain('const locked = ["submitted", "approved"].includes(task.status)');
    expect(view).toContain("const editable = started && !locked");
    expect(view).toContain("Checklist terkunci setelah tugas disubmit.");
  });

  it("shows task evidence inline in the owner task modal", () => {
    expect(view).toContain('data-report-photos="${report.id}"');
    expect(view).toContain('photoViewer.className = "task-photo-viewer"');
    expect(view).toContain('class="task-report-checklist"');
    expect(view).toContain("ACC</button>");
    expect(css).toContain(".task-photo-viewer[hidden]");
  });

  it("uses an upload signature scoped to the checklist item", () => {
    expect(uploadApi).toContain("const checklistItemId = String(body.checklistItemId");
    expect(uploadApi).toContain("Item checklist tidak ditemukan pada tugas ini.");
    expect(uploadApi).toContain("${checklistItemId ? `${checklistItemId}/` : \"\"}");
    expect(uploadService).toContain("checklistItemId })");
  });

  it("supports a standalone evidence photo even without a checklist", () => {
    expect(view).toContain('const photoRequired = task.evidenceRequired === "photo";');
    expect(view).toContain("Boolean(taskPhotoUrl)");
    expect(view).toContain("&& evidenceOk");
    expect(view).toContain("data-detail-evidence-upload");
    expect(view).toContain("[data-detail-evidence-file]");
    expect(view).toContain("evidenceByUser:");
    expect(view).toContain("const checklistEvidence = checklist.find((item) => item.evidenceFileId);");
    expect(payload).toContain("evidenceByUser:");
  });

  it("shows a busy state and success notice after submitting a task", () => {
    expect(view).toContain('setBusy(submitButton, "Mengirim tugas...")');
    expect(view).toContain('setMessage("Tugas berhasil disubmit. Menunggu review Owner/Admin.", "is-success")');
    expect(view).toContain('classList.toggle("is-success", tone === "is-success")');
    expect(view).toContain('classList.contains("is-success") ? "is-success" : ""');
    expect(view).toContain("finally { restoreSubmit(); }");
    expect(css).toContain(".task-detail-message.is-success { color: #6f8b20; }");
  });

  it("renders task reports, checklist photos, and review actions in owner daily report", () => {
    expect(dailyView).toContain("renderDetail(selected, true, taskReports, taskMap)");
    expect(dailyView).toContain("data-task-report-action=\"approved\"");
    expect(dailyView).toContain("data-task-subtask-toggle");
    expect(dailyView).toContain("ACC</button>");
    expect(dailyView).toContain("await reviewTaskReport(");
    expect(dailyView).toContain("data-task-subtask-submit");
    expect(css).toContain(".daily-report-check-item img");
  });

  it("supports document evidence like photo evidence for checklist and standalone tasks", async () => {
    const { buildTaskPayload } = await import("../../src/features/tasks/task-payload.js");
    const result = buildTaskPayload({
      profile: { uid: "owner1", organizationId: "org1" },
      businessId: "b1",
      assigneeIds: ["u1"],
      fields: { title: "Tugas", checklist: "Satu", checklistDocumentEnabled: "on", evidenceRequired: "document" },
    });
    expect(result.checklistDocumentEnabled).toBe(true);
    expect(result.checklistByUser.u1[0]).toMatchObject({ evidenceFileId: null, evidenceUrl: null, evidenceType: null, evidenceFileName: null });
    expect(payload).toContain("checklistDocumentEnabled");
    expect(view).toContain('const documentRequired = task.evidenceRequired === "document";');
    expect(view).toContain('const eitherRequired = task.evidenceRequired === "either";');
    expect(view).toContain('checklistHasEvidence(checklist, "document")');
    expect(view).toContain("data-detail-upload-document");
    expect(view).toContain("data-detail-document-standalone");
    expect(view).toContain('resourceType: "raw"');
    expect(view).toContain('evidenceType: "raw"');
    expect(view).toContain("Hanya PDF/DOC/DOCX dengan ukuran maksimal 10 MB.");
    expect(view).toContain("Buka dokumen");
    expect(view).toContain("publicId: uploaded.public_id || signature.public_id");
    expect((view.match(/overlay\.querySelectorAll\("\[data-file-access\]"\)/g) || []).length).toBeGreaterThanOrEqual(2);
    expect(css).toContain(".task-evidence-file-wrap");
  });

  it("does not reference uploaded before it is initialized", () => {
    expect(view).not.toMatch(/publicId: uploaded\.public_id \|\| signature\.public_id,\s*onProgress/);
    expect((view.match(/publicId: uploaded\.public_id \|\| signature\.public_id/g) || []).length).toBe(5);
    expect((view.match(/publicId: signature\.public_id/g) || []).length).toBeGreaterThanOrEqual(5);
  });
});
