import crypto from "node:crypto";
import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import User from "../src/models/User.js";
import Capsule from "../src/models/Capsule.js";
import { signToken } from "../src/utils/generateToken.js";

const RECIPIENT_ID = "507f1f77bcf86cd799439011";
const SENDER_ID = "507f1f77bcf86cd799439022";
const CAPSULE_ID = "507f1f77bcf86cd799439033";
const ACCESS_TOKEN = "b".repeat(64);
const VALID_VERIFY_TOKEN = "c".repeat(64);
const EXPIRED_VERIFY_TOKEN = "e".repeat(64);

const sha256 = (value) => crypto.createHash("sha256").update(value).digest("hex");

describe("Email verification", () => {
  let currentUser;
  let receivedCapsule;

  beforeEach(() => {
    currentUser = {
      _id: RECIPIENT_ID,
      id: RECIPIENT_ID,
      name: "Recipient",
      email: "recipient@example.com",
      emailVerified: false,
      emailVerifyTokenHash: sha256(VALID_VERIFY_TOKEN),
      emailVerifyExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
      async save() {
        return this;
      },
    };

    receivedCapsule = {
      _id: CAPSULE_ID,
      title: "Unlocked Note",
      sender: { _id: SENDER_ID, name: "Sender" },
      recipientEmail: "recipient@example.com",
      unlockAt: new Date(Date.now() - 60 * 1000),
      createdAt: new Date(Date.now() - 120 * 1000),
      message: "You verified your email!",
      photos: [],
    };

    vi.spyOn(User, "findById").mockImplementation(async (id) =>
      String(id) === RECIPIENT_ID ? currentUser : null
    );

    vi.spyOn(User, "findOne").mockImplementation(async (query) => {
      if (!query?.emailVerifyTokenHash) return null;
      const hashMatches = currentUser.emailVerifyTokenHash === query.emailVerifyTokenHash;
      const minDate = query.emailVerifyExpiresAt?.$gt;
      const notExpired = minDate ? currentUser.emailVerifyExpiresAt > minDate : true;
      return hashMatches && notExpired ? currentUser : null;
    });

    vi.spyOn(Capsule, "find").mockReturnValue({
      sort: () => ({
        limit: () => ({
          populate: () => ({
            lean: async () => [receivedCapsule],
          }),
        }),
      }),
    });

    vi.spyOn(Capsule, "findById").mockReturnValue({
      populate: () => ({
        lean: async () => receivedCapsule,
      }),
      select: () => ({
        lean: async () => receivedCapsule,
      }),
    });

    vi.spyOn(Capsule, "findOne").mockReturnValue({
      populate: () => ({
        lean: async () => receivedCapsule,
      }),
    });
  });

  it("returns 403 when an unverified user lists received capsules (mine still works)", async () => {
    const token = signToken(RECIPIENT_ID);

    const receivedRes = await request(app)
      .get("/api/capsules?type=received")
      .set("Authorization", `Bearer ${token}`);
    expect(receivedRes.status).toBe(403);

    const mineRes = await request(app)
      .get("/api/capsules?type=mine")
      .set("Authorization", `Bearer ${token}`);
    expect(mineRes.status).toBe(200);
  });

  it("blocks an unverified user from opening a received capsule by id or email link", async () => {
    const token = signToken(RECIPIENT_ID);

    const byIdRes = await request(app)
      .get(`/api/capsules/${CAPSULE_ID}`)
      .set("Authorization", `Bearer ${token}`);
    expect(byIdRes.status).toBe(404);

    const noAuthOpenRes = await request(app).get(`/api/capsules/open/${ACCESS_TOKEN}`);
    expect(noAuthOpenRes.status).toBe(401);

    const unverifiedOpenRes = await request(app)
      .get(`/api/capsules/open/${ACCESS_TOKEN}`)
      .set("Authorization", `Bearer ${token}`);
    expect(unverifiedOpenRes.status).toBe(403);
  });

  it("verifies email with a valid token and unlocks received capsules", async () => {
    const token = signToken(RECIPIENT_ID);

    const verifyRes = await request(app)
      .post("/api/auth/verify-email")
      .send({ token: VALID_VERIFY_TOKEN });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.user.emailVerified).toBe(true);
    expect(currentUser.emailVerified).toBe(true);
    expect(currentUser.emailVerifyTokenHash).toBeNull();
    expect(currentUser.emailVerifyExpiresAt).toBeNull();

    const listRes = await request(app)
      .get("/api/capsules?type=received")
      .set("Authorization", `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.capsules).toHaveLength(1);

    const byIdRes = await request(app)
      .get(`/api/capsules/${CAPSULE_ID}`)
      .set("Authorization", `Bearer ${token}`);
    expect(byIdRes.status).toBe(200);
    expect(byIdRes.body.capsule.message).toBe("You verified your email!");

    const byTokenRes = await request(app)
      .get(`/api/capsules/open/${ACCESS_TOKEN}`)
      .set("Authorization", `Bearer ${token}`);
    expect(byTokenRes.status).toBe(200);
    expect(byTokenRes.body.capsule.message).toBe("You verified your email!");
  });

  it("rejects an expired verification token and keeps the user unverified", async () => {
    currentUser.emailVerifyTokenHash = sha256(EXPIRED_VERIFY_TOKEN);
    currentUser.emailVerifyExpiresAt = new Date(Date.now() - 60 * 1000);

    const verifyRes = await request(app)
      .post("/api/auth/verify-email")
      .send({ token: EXPIRED_VERIFY_TOKEN });
    expect(verifyRes.status).toBe(400);
    expect(currentUser.emailVerified).toBe(false);

    const token = signToken(RECIPIENT_ID);
    const listRes = await request(app)
      .get("/api/capsules?type=received")
      .set("Authorization", `Bearer ${token}`);
    expect(listRes.status).toBe(403);
  });

  it("rejects an invalid verification token", async () => {
    const verifyRes = await request(app)
      .post("/api/auth/verify-email")
      .send({ token: "d".repeat(64) });
    expect(verifyRes.status).toBe(400);
    expect(currentUser.emailVerified).toBe(false);
  });
});
