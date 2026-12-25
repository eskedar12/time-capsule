import { Router } from "express";
import {
  register,
  login,
  me,
  verifyEmail,
  resendVerification,
  updateProfile,
  changePassword,
} from "../controllers/auth.controller.js";
import { protect } from "../middleware/auth.js";
import {
  validate,
  registerSchema,
  loginSchema,
  verifyEmailSchema,
  updateNameSchema,
  changePasswordSchema,
} from "../middleware/validate.js";
import {
  loginLimiter,
  registerLimiter,
  verifyEmailLimiter,
  resendVerificationLimiter,
} from "../middleware/rateLimiter.js";

const router = Router();

router.post("/register", registerLimiter, validate(registerSchema), register);
router.post("/login", loginLimiter, validate(loginSchema), login);
router.post("/verify-email", verifyEmailLimiter, validate(verifyEmailSchema), verifyEmail);
router.post("/resend-verification", protect, resendVerificationLimiter, resendVerification);
router.get("/me", protect, me);
router.patch("/me", protect, validate(updateNameSchema), updateProfile);
router.patch("/password", protect, validate(changePasswordSchema), changePassword);

export default router;
