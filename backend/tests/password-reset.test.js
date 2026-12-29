import crypto from "node:crypto";
import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import User from "../src/models/User.js";
import { signToken } from "../src/utils/generateToken.js";

const USER_ID = "507f1f77bcf86cd799439011";
const sha256 = (value) => crypto.createHash("sha256").update(value).digest("hex");

describe("Password reset", () => {
  let user;
  let sentEmails;

  beforeEach(() => {
    sentEmails = [];
    user = {
      _id: USER_ID,
      id: USER_ID,
      name: "Eskedar",
      email: "eskedar@example.com",
      password: "old-hashed-password",
      emailVerified: false,
      emailVerifyTokenHash: "old-verify-hash",
      emailVerifyExpiresAt: new Date(Date.now() + 3600_000),
      passwordResetTokenHash: null,
      passwordResetExpiresAt: null,
      tokenVersion: 0,
      createdAt: new Date(),
      async save() {
        return this;
      },
    };

    vi.spyOn(User, "findById").mockImplementation(async (id) =>
      String(id) === USER_ID ? user : null
    );

    vi.spyOn(User, "findOne").mockImplementation(async (query) => {
      if (query?.email) {
        return query.email === user.email ? user : null;
      }
      if (query?.passwordResetTokenHash) {
        const hashMatches = user.passwordResetTokenHash === query.passwordResetTokenHash;
        const minDate = query.passwordResetExpiresAt?.$gt;
        const notExpired = minDate ? user.passwordResetExpiresAt > minDate : true;
        return hashMatches && notExpired ? user : null;
      }
      return null;
    });

    // Capture console output when EMAIL_API_KEY is unset in tests
    vi.spyOn(console, "log").mockImplementation((...args) => {
      sentEmails.push(args.join(" "));
    });
  });

  it("returns the same message whether or not the email exists, and stores only a hashed 30m token", async () => {
    const unknownRes = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "nobody@example.com" });
    expect(unknownRes.status).toBe(200);
    expect(user.passwordResetTokenHash).toBeNull();
    expect(sentEmails).toHaveLength(0);

    const before = Date.now();
    const knownRes = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: user.email });
    expect(knownRes.status).toBe(200);
    expect(knownRes.body.message).toBe(unknownRes.body.message);

    // Extract raw token from email text
    expect(sentEmails).toHaveLength(1);
    const match = sentEmails[0].match(/\/reset-password\/([a-f0-9]{64})/);
    expect(match).not.toBeNull();
    const rawToken = match[1];

    // Stored token must be the SHA-256 hash, never the raw token
    expect(user.passwordResetTokenHash).toBe(sha256(rawToken));
    expect(user.passwordResetTokenHash).not.toBe(rawToken);

    // Expiry must be ~30 minutes ahead
    const ttlMs = user.passwordResetExpiresAt.getTime() - before;
    expect(ttlMs).toBeGreaterThan(29 * 60 * 1000);
    expect(ttlMs).toBeLessThan(31 * 60 * 1000);
  });

  it("rejects invalid and expired reset tokens (400)", async () => {
    const expiredToken = "a".repeat(64);
    user.passwordResetTokenHash = sha256(expiredToken);
    user.passwordResetExpiresAt = new Date(Date.now() - 1000);

    const expiredRes = await request(app)
      .post("/api/auth/reset-password")
      .send({ token: expiredToken, password: "newpassword123" });
    expect(expiredRes.status).toBe(400);
    expect(user.password).toBe("old-hashed-password");
    expect(user.emailVerified).toBe(false);
    expect(user.tokenVersion).toBe(0);

    const invalidRes = await request(app)
      .post("/api/auth/reset-password")
      .send({ token: "b".repeat(64), password: "newpassword123" });
    expect(invalidRes.status).toBe(400);
  });

  it("resets password, verifies email, invalidates old JWTs, and allows the token only once", async () => {
    const oldJwt = signToken(USER_ID, 0);

    // Confirm old JWT works before reset
    const beforeResetMe = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${oldJwt}`);
    expect(beforeResetMe.status).toBe(200);

    const rawToken = "c".repeat(64);
    user.passwordResetTokenHash = sha256(rawToken);
    user.passwordResetExpiresAt = new Date(Date.now() + 30 * 60 * 1000);

    const resetRes = await request(app)
      .post("/api/auth/reset-password")
      .send({ token: rawToken, password: "brandnewpassword123" });
    expect(resetRes.status).toBe(200);

    expect(user.password).toBe("brandnewpassword123");
    expect(user.emailVerified).toBe(true);
    expect(user.emailVerifyTokenHash).toBeNull();
    expect(user.emailVerifyExpiresAt).toBeNull();
    expect(user.passwordResetTokenHash).toBeNull();
    expect(user.passwordResetExpiresAt).toBeNull();
    expect(user.tokenVersion).toBe(1);

    // Old JWT must now be rejected with 401
    const afterResetMe = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${oldJwt}`);
    expect(afterResetMe.status).toBe(401);

    // Fresh JWT with updated tokenVersion must work
    const newJwt = signToken(USER_ID, user.tokenVersion);
    const newMe = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${newJwt}`);
    expect(newMe.status).toBe(200);

    // Reusing the same reset token must fail (single use)
    const reuseRes = await request(app)
      .post("/api/auth/reset-password")
      .send({ token: rawToken, password: "anotherpassword123" });
    expect(reuseRes.status).toBe(400);
  });
});
