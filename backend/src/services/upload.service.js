import cloudinary, { cloudinaryEnabled } from "../config/cloudinary.js";
import { ApiError } from "../utils/ApiError.js";

const PHOTO_URL_TTL_SECONDS = 10 * 60; // 10 minutes
const formatCache = new Map();

export async function resolvePhotoFormat(publicId) {
  if (!cloudinaryEnabled || !publicId) return "";
  if (formatCache.has(publicId)) return formatCache.get(publicId);

  const info = await cloudinary.api.resource(publicId, {
    resource_type: "image",
    type: "authenticated",
  });
  const format = info?.format || "";
  if (format) formatCache.set(publicId, format);
  return format;
}

function uploadOne(buffer, folder) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        // "authenticated" means the image (and any transformed copy) can't be fetched without a signature.
        type: "authenticated",
        allowed_formats: ["jpg", "png", "webp"],
      },
      (error, result) =>
        error
          ? reject(error)
          : resolve({ publicId: result.public_id, format: result.format || "" })
    );
    stream.end(buffer);
  });
}

// Uploads all files. If any one fails, the ones that worked are removed again.
export async function uploadImages(files, folder) {
  if (files.length === 0) return [];

  if (!cloudinaryEnabled) {
    throw new ApiError(503, "Photo uploads are not available right now");
  }

  const results = await Promise.allSettled(
    files.map((file) => uploadOne(file.buffer, folder))
  );
  const uploaded = results
    .filter((r) => r.status === "fulfilled")
    .map((r) => r.value);

  if (uploaded.length !== results.length) {
    await deleteImages(uploaded.map((p) => p.publicId));
    const failed = results.find((r) => r.status === "rejected");
    console.error("Photo upload failed:", failed.reason?.message || failed.reason);
    throw new ApiError(502, "Could not upload your photos. Please try again.");
  }

  return uploaded;
}

export async function deleteImages(publicIds) {
  if (!cloudinaryEnabled || publicIds.length === 0) return;
  try {
    await cloudinary.api.delete_resources(publicIds, {
      type: "authenticated",
      resource_type: "image",
    });
  } catch (error) {
    console.error("Could not delete images from Cloudinary:", error.message);
  }
}

// Generates a signed Cloudinary download URL that really expires after 10 minutes.
// Works on Cloudinary's Free plan (uses expires_at enforced by Cloudinary's API).
export function signedPhotoUrl(publicId, format = "") {
  const expiresAt = Math.floor(Date.now() / 1000) + PHOTO_URL_TTL_SECONDS;
  return cloudinary.utils.private_download_url(publicId, format, {
    type: "authenticated",
    resource_type: "image",
    expires_at: expiresAt,
    attachment: false,
  });
}
