import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import Capsule from "../models/Capsule.js";
import User from "../models/User.js";
import { sendPasswordResetEmail, sendVerificationEmail } from "../services/email.service.js";
import { ApiError } from "../utils/ApiError.js";
import { signToken } from "../utils/generateToken.js";

// Used so a login for an unknown email takes as long as one for a real email.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);
const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 30 * 60 * 1000;

const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

function issueVerificationToken(user) {
  const rawToken = crypto.randomBytes(32).toString("hex");
  user.emailVerifyTokenHash = hashToken(rawToken);
  user.emailVerifyExpiresAt = new Date(Date.now() + VERIFICATION_TTL_MS);
  return rawToken;
}

const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  emailVerified: Boolean(user.emailVerified),
  createdAt: user.createdAt,
});

export async function register(req, res) {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.emailVerified !== false) {
      throw new ApiError(409, "An account with this email already exists");
    }
    if (await Capsule.exists({ sender: existing._id })) {
      throw new ApiError(409, "An account with this email already exists");
    }
    // Replace unverified accounts with a brand-new _id so any prior JWT is invalidated.
    const removed = await User.deleteOne({
      _id: existing._id,
      emailVerified: false,
    });
    if (removed.deletedCount === 0) {
      throw new ApiError(409, "An account with this email already exists");
    }
  }

  const user = new User({ name, email, password, emailVerified: false });
  const verifyToken = issueVerificationToken(user);
  await user.save();

  // Best effort on signup: await so it completes before response; user can still send again from app.
  try {
    await sendVerificationEmail({
      to: user.email,
      name: user.name,
      token: verifyToken,
    });
  } catch (error) {
    console.error("Could not send verification email:", error.message);
  }

  res.status(201).json({
    token: signToken(user._id, user.tokenVersion),
    user: publicUser(user),
  });
}

export async function login(req, res) {
  const { email, password } = req.body;

  // password is hidden by default, so ask for it explicitly.
  const user = await User.findOne({ email }).select("+password");

  let valid = false;
  if (user) {
    valid = await user.comparePassword(password);
  } else {
    await bcrypt.compare(password, DUMMY_HASH);
  }

  // Same message either way, so attackers can't learn which emails are registered.
  if (!valid) throw new ApiError(401, "Invalid email or password");

  res.json({
    token: signToken(user._id, user.tokenVersion),
    user: publicUser(user),
  });
}

export function me(req, res) {
  res.json({ user: publicUser(req.user) });
}

export async function verifyEmail(req, res) {
  const tokenHash = hashToken(req.body.token);
  const user = await User.findOne({
    emailVerifyTokenHash: tokenHash,
    emailVerifyExpiresAt: { $gt: new Date() },
  });

  if (!user) {
    throw new ApiError(400, "This verification link is invalid or has expired");
  }

  user.emailVerified = true;
  user.emailVerifyTokenHash = null;
  user.emailVerifyExpiresAt = null;
  await user.save();

  res.json({ message: "Email verified successfully", user: publicUser(user) });
}

export async function resendVerification(req, res) {
  if (req.user.emailVerified) {
    return res.json({
      message: "Your email is already verified",
      user: publicUser(req.user),
    });
  }

  const verifyToken = issueVerificationToken(req.user);
  await req.user.save();

  await sendVerificationEmail({
    to: req.user.email,
    name: req.user.name,
    token: verifyToken,
  });

  res.json({ message: "Verification email sent" });
}

export async function updateProfile(req, res) {
  req.user.name = req.body.name;
  await req.user.save();
  res.json({ user: publicUser(req.user) });
}

export async function forgotPassword(req, res) {
  const genericMessage =
    "If an account with that email exists, we sent a password reset link.";
  const user = await User.findOne({ email: req.body.email });

  if (user) {
    const rawToken = crypto.randomBytes(32).toString("hex");
    user.passwordResetTokenHash = hashToken(rawToken);
    user.passwordResetExpiresAt = new Date(Date.now() + RESET_TTL_MS);
    await user.save();

    try {
      await sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        token: rawToken,
      });
    } catch (error) {
      console.error("Could not send password reset email:", error.message);
    }
  }

  res.json({ message: genericMessage });
}

export async function resetPassword(req, res) {
  const tokenHash = hashToken(req.body.token);
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpiresAt: { $gt: new Date() },
  });

  if (!user) {
    throw new ApiError(400, "This reset link is invalid or has expired");
  }

  user.password = req.body.password;
  user.passwordResetTokenHash = null;
  user.passwordResetExpiresAt = null;
  user.emailVerified = true;
  user.emailVerifyTokenHash = null;
  user.emailVerifyExpiresAt = null;
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();

  res.json({ message: "Password reset successfully. Please log in with your new password." });
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select("+password");

  if (!user || !(await user.comparePassword(currentPassword))) {
    throw new ApiError(401, "Current password is incorrect");
  }
  if (currentPassword === newPassword) {
    throw new ApiError(400, "New password must be different from your current password");
  }

  user.password = newPassword;
  await user.save();
  res.json({ message: "Password updated successfully" });
}
