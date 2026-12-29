import mongoose from "mongoose";
import cloudinary, { cloudinaryEnabled } from "../src/config/cloudinary.js";
import { env } from "../src/config/env.js";
import Capsule from "../src/models/Capsule.js";

// One-time migration: moves any existing public (type: "upload") capsule photos
// in Cloudinary to type: "authenticated" so they can only be viewed via expiring links.
async function run() {
  if (!cloudinaryEnabled) {
    throw new Error("Cloudinary is not configured in backend/.env");
  }

  await mongoose.connect(env.MONGO_URI, {
    serverSelectionTimeoutMS: 10000,
  });

  let checked = 0;
  let migrated = 0;
  let skipped = 0;

  try {
    const capsules = await Capsule.find({ "photos.0": { $exists: true } })
      .select("+photos")
      .lean();

    for (const capsule of capsules) {
      for (const photo of capsule.photos ?? []) {
        checked++;
        try {
          // If it is still public ("upload"), switch it to "authenticated".
          await cloudinary.uploader.rename(photo.publicId, photo.publicId, {
            resource_type: "image",
            type: "upload",
            to_type: "authenticated",
            overwrite: true,
          });
          migrated++;
          console.log(`Made private: ${photo.publicId}`);
        } catch (error) {
          // Already "authenticated" (or not found under "upload") -> skip cleanly.
          if (error?.http_code === 404) {
            skipped++;
          } else {
            console.error(`Failed for ${photo.publicId}:`, error?.message || error);
          }
        }
      }
    }

    console.log(`Migration complete. Checked: ${checked}, Migrated: ${migrated}, Skipped: ${skipped}`);
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((error) => {
  console.error("Migration failed:", error.message);
  process.exit(1);
});
