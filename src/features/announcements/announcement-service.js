import {
  createAnnouncement,
  deleteAnnouncement,
  listAnnouncementsForOrganization,
  listAnnouncementsForUser,
  markAnnouncementSeen,
  updateAnnouncement,
} from "../../lib/firestore/repositories.js";
import { safeUrl } from "../../lib/utils/html.js";
import { logAuditSafe } from "../audit-trail/index.js";
import { recordFileMetadata, requestAnnouncementUploadSignature, uploadFileToCloudinary } from "../files/file-upload-service.js";

export function loadAnnouncements(profile) {
  return listAnnouncementsForOrganization(profile.organizationId);
}

export function loadUserAnnouncements(profile) {
  return listAnnouncementsForUser(profile.uid, profile.organizationId, profile.businessIds || []);
}

export function isAnnouncementForEmployee(profile, announcement) {
  if (!announcement || announcement.status !== "active") return false;
  if (!(profile.businessIds || []).includes(announcement.businessId)) return false;
  if (announcement.audience === "selected" && !(announcement.targetUserIds || []).includes(profile.uid)) return false;
  return true;
}

export async function saveAnnouncement(profile, payload, id = "") {
  const record = {
    organizationId: profile.organizationId,
    businessId: payload.businessId,
    createdBy: profile.uid,
    createdByName: profile.displayName || profile.email || "Owner",
    title: payload.title,
    body: payload.mediaType === "text" ? payload.body : "",
    mediaType: payload.mediaType,
    imageUrl: payload.mediaType === "image" ? payload.imageUrl || "" : "",
    imagePublicId: payload.mediaType === "image" ? payload.imagePublicId || "" : "",
    fileId: payload.mediaType === "image" ? payload.fileId || "" : "",
    audience: payload.audience,
    targetUserIds: payload.audience === "selected" ? payload.targetUserIds : [],
    scheduleType: payload.scheduleType,
    startDate: payload.startDate,
    endDate: payload.scheduleType === "once" ? payload.startDate : payload.endDate,
    weekdays: payload.scheduleType === "weekly" ? payload.weekdays : [],
    durationSeconds: payload.durationSeconds,
    status: "active",
  };
  if (id) {
    await updateAnnouncement(id, record);
    logAuditSafe({ profile, action: "announcement_updated", targetType: "announcement", targetId: id, businessId: record.businessId, metadata: { mediaType: record.mediaType, scheduleType: record.scheduleType } });
    return { id, ...record };
  }
  const created = await createAnnouncement(record);
  logAuditSafe({ profile, action: "announcement_created", targetType: "announcement", targetId: created.id, businessId: record.businessId, metadata: { mediaType: record.mediaType, scheduleType: record.scheduleType } });
  return created;
}

export async function removeAnnouncement(profile, announcement) {
  await deleteAnnouncement(announcement.id);
  logAuditSafe({ profile, action: "announcement_deleted", targetType: "announcement", targetId: announcement.id, businessId: announcement.businessId, metadata: { title: announcement.title } });
}

export async function markSeen(profile, announcementId) {
  await markAnnouncementSeen(announcementId, profile.uid);
}

export async function uploadAnnouncementImage({ profile, announcementId, businessId, file, onProgress }) {
  const signature = await requestAnnouncementUploadSignature({
    announcementId,
    organizationId: profile.organizationId,
    fileName: file.name,
  });
  const uploaded = await uploadFileToCloudinary({
    file,
    signature,
    folder: signature.folder,
    publicId: signature.public_id,
    onProgress,
  });
  const imageUrl = safeUrl(uploaded.secure_url);
  if (!imageUrl) throw new Error("URL gambar tidak valid.");
  const imagePublicId = uploaded.public_id || signature.public_id;
  const metadata = await recordFileMetadata({
    fileName: file.name,
    resourceType: "image",
    format: file.name.split(".").pop() || "",
    publicId: imagePublicId,
    secureUrl: imageUrl,
    uploadedBy: profile.uid,
    organizationId: profile.organizationId,
    businessId: businessId || "",
    category: "announcement",
    access: "public",
    targetType: "announcement",
    targetId: announcementId,
  }).catch(() => null);
  return { imageUrl, imagePublicId, fileId: metadata?.id || "" };
}
