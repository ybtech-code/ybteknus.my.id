import { getFirestore } from "firebase-admin/firestore";
import { getAdminApp } from "../server/shared/admin.js";
import { assertActiveActor } from "../server/shared/actor.js";
import { verifyFirebaseToken } from "../server/shared/auth.js";
import { generateUploadSignature, isCloudinaryConfigured } from "../server/shared/cloudinary.js";
import { parseBody, requirePost, sendJson } from "../server/shared/http.js";

export default async function handler(req, res) {
  if (!requirePost(req, res)) return;

  const decoded = await verifyFirebaseToken(req.headers?.authorization).catch(() => null);
  const uid = decoded?.uid;
  if (!uid) return sendJson(res, 401, { error: "Unauthorized." });

  const body = parseBody(req);
  const announcementId = String(body.announcementId || "").trim();
  const organizationId = String(body.organizationId || "").trim();
  const fileName = String(body.fileName || "").trim().slice(0, 120);
  if (!announcementId || !organizationId || !fileName) {
    return sendJson(res, 400, { error: "announcementId, organizationId, dan fileName wajib diisi." });
  }
  if (!isCloudinaryConfigured()) return sendJson(res, 503, { error: "Cloudinary belum dikonfigurasi." });

  const db = getFirestore(getAdminApp());
  const actor = await assertActiveActor(uid);
  if (!actor) return sendJson(res, 403, { error: "Akun tidak aktif." });
  if (actor.role !== "owner") return sendJson(res, 403, { error: "Hanya owner yang dapat mengunggah gambar pengumuman." });
  if (actor.organizationId !== organizationId) return sendJson(res, 403, { error: "Organisasi di luar jangkauan." });

  const snapshot = await db.collection("announcements").doc(announcementId).get();
  if (!snapshot.exists) return sendJson(res, 404, { error: "Pengumuman tidak ditemukan." });
  if (snapshot.data().organizationId !== organizationId) return sendJson(res, 403, { error: "Pengumuman di luar jangkauan." });

  const publicId = `announcements/${uid}/${announcementId}/${fileName}`.replace(/[^a-zA-Z0-9/_-]/g, "_");
  const folder = `announcements/${organizationId}/${uid}`;
  const signature = await generateUploadSignature({ publicId, folder, resourceType: "image" });
  return sendJson(res, 200, { ...signature, announcementId, fileName });
}
