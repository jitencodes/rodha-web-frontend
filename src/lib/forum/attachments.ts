/**
 * Attachment rules shared by the forum reply composer, the study-group chat
 * composer and the `/api/discussion-forum/messages` route handler.
 *
 * API contract (`POST api/app/groups/messages`):
 * - Videos: MP4, MOV, WebM, up to 25 MB. Only when `canSendVideo`.
 * - Images: only when `canSendImage`. Up to 10 MB, like every other file.
 * - The API still answers 403 when the group blocks a media type; the UI
 *   shows that message as a toast.
 */

export const FORUM_MAX_ATTACHMENTS = 5;
export const FORUM_MAX_FILE_BYTES = 10 * 1024 * 1024;
export const FORUM_MAX_VIDEO_BYTES = 25 * 1024 * 1024;

export type ForumAttachmentKind = "image" | "video" | "file";

const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "gif", "webp"] as const;
const VIDEO_EXTENSIONS = ["mp4", "mov", "webm"] as const;
const FILE_EXTENSIONS = [
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
  "txt",
  "csv",
  "mp3",
  "m4a",
  "wav",
] as const;

const IMAGE_MIME = ["image/jpeg", "image/png", "image/gif", "image/webp"];
const VIDEO_MIME = ["video/mp4", "video/quicktime", "video/webm"];

/** The `accept` list for a file input, filtered by what the group allows. */
export function forumAttachmentAccept(options: {
  images: boolean;
  videos: boolean;
  files?: boolean;
}): string {
  const parts: string[] = [];
  if (options.images) {
    parts.push(...IMAGE_MIME, ...IMAGE_EXTENSIONS.map((ext) => `.${ext}`));
  }
  if (options.videos) {
    parts.push(...VIDEO_MIME, ...VIDEO_EXTENSIONS.map((ext) => `.${ext}`));
  }
  if (options.files !== false) {
    parts.push(...FILE_EXTENSIONS.map((ext) => `.${ext}`));
  }
  return parts.join(",");
}

function extensionOf(name: string): string {
  const clean = name.split("?")[0] ?? "";
  const dot = clean.lastIndexOf(".");
  return dot >= 0 ? clean.slice(dot + 1).toLowerCase() : "";
}

/** Classify by MIME type first, then by extension (Windows often sends no MIME). */
export function forumAttachmentKind(file: {
  name: string;
  type?: string | null;
}): ForumAttachmentKind | null {
  const mime = (file.type ?? "").toLowerCase();
  const ext = extensionOf(file.name);

  if (mime.startsWith("video/") || (VIDEO_EXTENSIONS as readonly string[]).includes(ext)) {
    return VIDEO_MIME.includes(mime) || (VIDEO_EXTENSIONS as readonly string[]).includes(ext)
      ? "video"
      : null;
  }
  if (mime.startsWith("image/") || (IMAGE_EXTENSIONS as readonly string[]).includes(ext)) {
    return IMAGE_MIME.includes(mime) || (IMAGE_EXTENSIONS as readonly string[]).includes(ext)
      ? "image"
      : null;
  }
  if ((FILE_EXTENSIONS as readonly string[]).includes(ext)) return "file";
  return null;
}

/** Whether a stored attachment (URL + MIME) is a playable video. */
export function isForumVideoAttachment(mimeType: string, fileName: string, filePath: string): boolean {
  if (VIDEO_MIME.includes(mimeType.toLowerCase())) return true;
  if (mimeType.toLowerCase().startsWith("video/")) return true;
  return (VIDEO_EXTENSIONS as readonly string[]).includes(
    extensionOf(fileName) || extensionOf(filePath)
  );
}

const AUDIO_EXTENSIONS = ["mp3", "m4a", "wav", "aac", "ogg", "oga", "opus"] as const;

/** Whether a stored attachment is audio (voice notes play inline in the chat). */
export function isForumAudioAttachment(mimeType: string, fileName: string, filePath: string): boolean {
  if (mimeType.toLowerCase().startsWith("audio/")) return true;
  return (AUDIO_EXTENSIONS as readonly string[]).includes(
    extensionOf(fileName) || extensionOf(filePath)
  );
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, "")} MB`;
}

export type ForumAttachmentPolicy = {
  canSendImage: boolean;
  canSendVideo: boolean;
  /** Documents / audio. False on composers that send no files at all. */
  canSendFiles?: boolean;
};

/**
 * Validate one file against type, size and group media permissions.
 * Returns a user-facing error, or null when the file is allowed.
 */
export function validateForumAttachment(
  file: { name: string; type?: string | null; size: number },
  policy: ForumAttachmentPolicy
): string | null {
  const kind = forumAttachmentKind(file);

  if (!kind) {
    return `${file.name}: this file type isn't supported. Use images (JPG, PNG, GIF, WebP), videos (MP4, MOV, WebM), PDF, Office documents or audio.`;
  }
  if (kind === "image" && !policy.canSendImage) {
    return "You are not allowed to send images in this group.";
  }
  if (kind === "video" && !policy.canSendVideo) {
    return "You are not allowed to send videos in this group.";
  }
  if (kind === "file" && policy.canSendFiles === false) {
    return `${file.name}: only photos and videos can be attached here.`;
  }
  if (file.size <= 0) {
    return `${file.name} is empty.`;
  }

  const limit = kind === "video" ? FORUM_MAX_VIDEO_BYTES : FORUM_MAX_FILE_BYTES;
  if (file.size > limit) {
    return `${file.name} is ${formatFileSize(file.size)}. ${
      kind === "video" ? "Videos" : kind === "image" ? "Images" : "Files"
    } can be up to ${formatFileSize(limit)}.`;
  }

  return null;
}

/** One-line hint under a composer, e.g. "Images & files up to 10 MB · Videos up to 25 MB". */
export function forumAttachmentHint(policy: ForumAttachmentPolicy): string {
  const parts: string[] = [];
  const small = [
    policy.canSendImage ? "images" : null,
    policy.canSendFiles === false ? null : "files",
  ].filter(Boolean);
  if (small.length) {
    const label = small.join(" & ");
    parts.push(`${label.charAt(0).toUpperCase()}${label.slice(1)} up to 10 MB`);
  }
  if (policy.canSendVideo) parts.push("Videos (MP4, MOV, WebM) up to 25 MB");
  return parts.join(" · ");
}

export function forumFileKey(file: File): string {
  return `${file.name}:${file.size}:${file.lastModified}`;
}
