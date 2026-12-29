import mongoose from "mongoose";
import { env } from "../src/config/env.js";

// One-time migration: mark existing users created before email verification
// (missing the emailVerified field) as verified so they are not blocked or replaced.
async function run() {
  await mongoose.connect(env.MONGO_URI, {
    serverSelectionTimeoutMS: 10000,
  });

  try {
    const result = await mongoose.connection
      .collection("users")
      .updateMany(
        { emailVerified: { $exists: false } },
        { $set: { emailVerified: true } }
      );
    console.log(`Migration complete. Matched: ${result.matchedCount}, Modified: ${result.modifiedCount}`);
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((error) => {
  console.error("Migration failed:", error.message);
  process.exit(1);
});
