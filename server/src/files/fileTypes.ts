export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
export const MAX_PROFILE_PICTURE_BYTES = 2 * 1024 * 1024;

const PROFILE_PICTURE_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"];

/**
 * Determines the content type from the file's magic bytes. Only images and PDFs are accepted
 * (SVG and HTML are intentionally excluded since they can carry scripts).
 */
export function detectContentType(data: Buffer): string | undefined {
  if (data.length >= 8 && data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return "image/png";
  }
  if (data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) {
    return "image/jpeg";
  }
  const head6 = data.subarray(0, 6).toString("latin1");
  if (head6 === "GIF87a" || head6 === "GIF89a") {
    return "image/gif";
  }
  if (data.length >= 12 && data.subarray(0, 4).toString("latin1") === "RIFF" && data.subarray(8, 12).toString("latin1") === "WEBP") {
    return "image/webp";
  }
  // The PDF header may be preceded by a little junk per the spec
  if (data.subarray(0, 1024).includes("%PDF-")) {
    return "application/pdf";
  }
  return undefined;
}

export function isProfilePictureType(contentType: string): boolean {
  return PROFILE_PICTURE_TYPES.includes(contentType);
}

export type ProfilePictureCheck = { ok: true, contentType: string } | { ok: false, status: 400 | 413 | 415, message: string };

/** Profile pictures must be a non-empty image (no PDFs) of at most MAX_PROFILE_PICTURE_BYTES */
export function validateProfilePicture(data: Buffer): ProfilePictureCheck {
  if (!Buffer.isBuffer(data) || data.length === 0) {
    return { ok: false, status: 400, message: "File not found" };
  }
  if (data.length > MAX_PROFILE_PICTURE_BYTES) {
    return { ok: false, status: 413, message: "Profile pictures may be at most 2MB" };
  }
  const contentType = detectContentType(data);
  if (!contentType || !isProfilePictureType(contentType)) {
    return { ok: false, status: 415, message: "Profile pictures must be PNG, JPEG, GIF or WebP images" };
  }
  return { ok: true, contentType };
}
