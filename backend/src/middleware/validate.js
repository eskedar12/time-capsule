import { z } from "zod";
import { ApiError } from "../utils/ApiError.js";
import { limits } from "../config/env.js";

// ---------------------------------------------------------------------------
// The middleware. Usage: router.post("/", validate(someSchema), controller)
// Replaces req.body with the cleaned data and drops any fields the schema doesn't know.
// ---------------------------------------------------------------------------
export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});

  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    throw new ApiError(400, errors[0].message, errors);
  }

  req.body = result.data;
  next();
};

// ---------------------------------------------------------------------------
// Schemas: the rules each request body must follow.
// ---------------------------------------------------------------------------
const email = z
  .string({ error: "Email is required" })
  .trim()
  .toLowerCase()
  .email("Enter a valid email address")
  .max(254, "Email is too long");

const nameField = z
  .string({ error: "Name is required" })
  .trim()
  .min(1, "Name is required")
  .max(60, "Name must be at most 60 characters");

const newPasswordField = (label = "Password") =>
  z
    .string({ error: `${label} is required` })
    .min(8, `${label} must be at least 8 characters`)
    .max(72, `${label} must be at most 72 characters`);

export const registerSchema = z.object({
  name: nameField,
  email,
  // bcrypt only uses the first 72 bytes, so longer passwords add nothing.
  password: newPasswordField("Password"),
});

export const loginSchema = z.object({
  email,
  password: z
    .string({ error: "Password is required" })
    .min(1, "Password is required")
    .max(72, "Password is too long"),
});

export const updateNameSchema = z.object({
  name: nameField,
});

export const changePasswordSchema = z.object({
  currentPassword: z
    .string({ error: "Current password is required" })
    .min(1, "Current password is required")
    .max(72, "Password is too long"),
  newPassword: newPasswordField("New password"),
});

export const verifyEmailSchema = z.object({
  token: z
    .string({ error: "Verification token is required" })
    .trim()
    .regex(/^[a-f0-9]{64}$/, "This verification link is invalid or has expired"),
});

export const forgotPasswordSchema = z.object({
  email,
});

export const resetPasswordSchema = z.object({
  token: z
    .string({ error: "Reset token is required" })
    .trim()
    .regex(/^[a-f0-9]{64}$/, "This reset link is invalid or has expired"),
  password: newPasswordField("Password"),
});

const YEAR_MS = 365.25 * 24 * 60 * 60 * 1000;

export const createCapsuleSchema = z.object({
  title: z
    .string({ error: "Title is required" })
    .trim()
    .min(1, "Title is required")
    .max(100, "Title must be at most 100 characters"),

  message: z
    .string({ error: "Message is required" })
    .trim()
    .min(1, "Message is required")
    .max(5000, "Message must be at most 5000 characters"),

  // Must carry a timezone (e.g. "2030-01-01T09:00:00.000Z") so there is no guessing.
  // The browser should send new Date(value).toISOString().
  unlockAt: z.iso
    .datetime({
      offset: true,
      error: "Unlock date must be an ISO date with a timezone, e.g. 2030-01-01T09:00:00Z",
    })
    .transform((value) => new Date(value))
    .refine((date) => date.getTime() > Date.now(), "Unlock date must be in the future")
    .refine(
      (date) => date.getTime() < Date.now() + limits.MAX_YEARS_AHEAD * YEAR_MS,
      `Unlock date must be within ${limits.MAX_YEARS_AHEAD} years`
    ),

  // Optional: leave empty to send the capsule to yourself.
  recipientEmail: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z
      .string()
      .trim()
      .toLowerCase()
      .email("Enter a valid recipient email address")
      .max(254, "Recipient email is too long")
      .optional()
  ),
});
