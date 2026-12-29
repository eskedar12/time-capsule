import { Router } from "express";
import {
  register,
  login,
  me,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  updateProfile,
  changePassword,
} from "../controllers/auth.controller.js";
import { protect } from "../middleware/auth.js";
import {
  validate,
  registerSchema,
  loginSchema,
  verifyEmailSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  updateNameSchema,
  changePasswordSchema,
} from "../middleware/validate.js";
import {
  loginLimiter,
  registerLimiter,
  verifyEmailLimiter,
  resendVerificationLimiter,
  forgotPasswordLimiter,
  resetPasswordLimiter,
} from "../middleware/rateLimiter.js";

const router = Router();

router.post("/register", registerLimiter, validate(registerSchema), register);
router.post("/login", loginLimiter, validate(loginSchema), login);
router.post("/forgot-password", forgotPasswordLimiter, validate(forgotPasswordSchema), forgotPassword);
router.post("/reset-password", resetPasswordLimiter, validate(resetPasswordSchema), resetPassword);
router.post("/verify-email", verifyEmailLimiter, validate(verifyEmailSchema), verifyEmail);
router.post("/resend-verification", protect, resendVerificationLimiter, resendVerification);
router.get("/me", protect, me);
router.patch("/me", protect, validate(updateNameSchema), updateProfile);
router.patch("/password", protect, validate(changePasswordSchema), changePassword);

export default router;
