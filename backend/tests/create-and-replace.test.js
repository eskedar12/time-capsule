import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import User from "../src/models/User.js";
import Capsule from "../src/models/Capsule.js";
import { signToken } from "../src/utils/generateToken.js";

const UNVERIFIED_ID = "507f1f77bcf86cd799439011";
const VERIFIED_ID = "507f1f77bcf86cd799439022";
const OLD_USER_ID = "507f1f77bcf86cd799439033";
const UNVERIFIED_WITH_CAPSULE_ID = "507f1f77bcf86cd799439044";

describe("Verified capsule creation & unverified signup replacement", () => {
  let users;
  let nextId;

  beforeEach(() => {
    nextId = 1;
    users = new Map([
      [
        "unverified@example.com",
        {
          _id: UNVERIFIED_ID,
          id: UNVERIFIED_ID,
          name: "Unverified User",
          email: "unverified@example.com",
          emailVerified: false,
          createdAt: new Date(),
        },
      ],
      [
        "verified@example.com",
        {
          _id: VERIFIED_ID,
          id: VERIFIED_ID,
          name: "Verified User",
          email: "verified@example.com",
          emailVerified: true,
          createdAt: new Date(),
        },
      ],
      [
        "legacy@example.com",
        {
          _id: OLD_USER_ID,
          id: OLD_USER_ID,
          name: "Legacy User",
          email: "legacy@example.com",
          // No emailVerified field (pre-migration document)
          createdAt: new Date(),
        },
      ],
      [
        "hascapsule@example.com",
        {
          _id: UNVERIFIED_WITH_CAPSULE_ID,
          id: UNVERIFIED_WITH_CAPSULE_ID,
          name: "Early Unverified User",
          email: "hascapsule@example.com",
          emailVerified: false,
          createdAt: new Date(),
        },
      ],
    ]);

    vi.spyOn(User, "findById").mockImplementation(async (id) => {
      for (const u of users.values()) {
        if (String(u._id) === String(id)) return u;
      }
      return null;
    });

    vi.spyOn(User, "findOne").mockImplementation(async ({ email }) => users.get(email) ?? null);

    vi.spyOn(User, "deleteOne").mockImplementation(async ({ _id, emailVerified }) => {
      for (const [email, u] of users.entries()) {
        if (String(u._id) === String(_id) && u.emailVerified === emailVerified) {
          users.delete(email);
          return { deletedCount: 1 };
        }
      }
      return { deletedCount: 0 };
    });

    vi.spyOn(User.prototype, "save").mockImplementation(async function () {
      const newId = `507f1f77bcf86cd7994390a${nextId++}`;
      this._id = newId;
      this.id = newId;
      this.createdAt = new Date();
      users.set(this.email, {
        _id: newId,
        id: newId,
        name: this.name,
        email: this.email,
        emailVerified: this.emailVerified,
        createdAt: this.createdAt,
      });
      return this;
    });

    vi.spyOn(Capsule, "exists").mockImplementation(async ({ sender }) =>
      String(sender) === UNVERIFIED_WITH_CAPSULE_ID ? { _id: "507f1f77bcf86cd799439088" } : null
    );

    vi.spyOn(Capsule, "create").mockImplementation(async (data) => ({
      ...data,
      _id: "507f1f77bcf86cd799439099",
      createdAt: new Date(),
      async populate() {
        this.sender = { _id: data.sender, name: "Verified User" };
        return this;
      },
      toObject() {
        return { ...this };
      },
    }));
  });

  it("blocks an unverified user from creating a capsule with 403", async () => {
    const token = signToken(UNVERIFIED_ID);
    const res = await request(app)
      .post("/api/capsules")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Blocked",
        message: "Should not save",
        unlockAt: new Date(Date.now() + 3600_000).toISOString(),
      });

    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/verify your email/i);
    expect(Capsule.create).not.toHaveBeenCalled();
  });

  it("allows a verified user to create a capsule (201)", async () => {
    const token = signToken(VERIFIED_ID);
    const res = await request(app)
      .post("/api/capsules")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Allowed",
        message: "Saved cleanly",
        unlockAt: new Date(Date.now() + 3600_000).toISOString(),
      });

    expect(res.status).toBe(201);
    expect(res.body.capsule.title).toBe("Allowed");
    expect(Capsule.create).toHaveBeenCalledTimes(1);
  });

  it("replaces an existing unverified account on signup with a new user id", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Real Owner",
      email: "unverified@example.com",
      password: "newpassword123",
    });

    expect(res.status).toBe(201);
    expect(res.body.user.name).toBe("Real Owner");
    expect(res.body.user.emailVerified).toBe(false);
    expect(res.body.user.id).not.toBe(UNVERIFIED_ID);
    expect(User.deleteOne).toHaveBeenCalledWith({
      _id: UNVERIFIED_ID,
      emailVerified: false,
    });
  });

  it("does not replace an already verified account on signup (409)", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Attacker",
      email: "verified@example.com",
      password: "password123",
    });

    expect(res.status).toBe(409);
    expect(User.deleteOne).not.toHaveBeenCalled();
    expect(users.get("verified@example.com").name).toBe("Verified User");
  });

  it("does not replace an old account missing emailVerified on signup (409)", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Attacker",
      email: "legacy@example.com",
      password: "password123",
    });

    expect(res.status).toBe(409);
    expect(User.deleteOne).not.toHaveBeenCalled();
    expect(users.get("legacy@example.com").name).toBe("Legacy User");
  });

  it("does not replace an unverified account that already owns capsules (409)", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "New Signup",
      email: "hascapsule@example.com",
      password: "password123",
    });

    expect(res.status).toBe(409);
    expect(Capsule.exists).toHaveBeenCalledWith({ sender: UNVERIFIED_WITH_CAPSULE_ID });
    expect(User.deleteOne).not.toHaveBeenCalled();
    expect(users.get("hascapsule@example.com").name).toBe("Early Unverified User");
  });
});
