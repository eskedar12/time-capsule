import { Router } from "express";
import {
  createCapsule,
  listCapsules,
  getCapsule,
  openByToken,
  deleteCapsule,
} from "../controllers/capsule.controller.js";
import { protect, requireVerified } from "../middleware/auth.js";
import { validate, createCapsuleSchema } from "../middleware/validate.js";
import { uploadPhotos } from "../middleware/upload.js";
import { tokenLimiter, createCapsuleLimiter } from "../middleware/rateLimiter.js";

const router = Router();

// Recipient email link. Requires login and verified email (or sender). Must come before "/:id".
router.get("/open/:token", protect, tokenLimiter, openByToken);

// Order matters: log in -> verified email -> limit -> read the upload -> validate the text fields.
router.post(
  "/",
  protect,
  requireVerified,
  createCapsuleLimiter,
  ...uploadPhotos,
  validate(createCapsuleSchema),
  createCapsule
);

router.get("/", protect, listCapsules);
router.get("/:id", protect, getCapsule);
router.delete("/:id", protect, deleteCapsule);

export default router;
