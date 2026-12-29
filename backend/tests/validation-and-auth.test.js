import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import User from "../src/models/User.js";
import { signToken } from "../src/utils/generateToken.js";

const USER_ID = "507f1f77bcf86cd799439011";

const mockUser = {
  _id: USER_ID,
  id: USER_ID,
  name: "Eskedar",
  email: "eskedar@example.com",
  emailVerified: true,
};

describe("Auth guards & capsule validation", () => {
  beforeEach(() => {
    vi.spyOn(User, "findById").mockImplementation(async (id) =>
      String(id) === USER_ID ? mockUser : null
    );
  });

  it("rejects missing or invalid Bearer tokens with 401", async () => {
    const noAuthMe = await request(app).get("/api/auth/me");
    expect(noAuthMe.status).toBe(401);

    const badJwtList = await request(app)
      .get("/api/capsules")
      .set("Authorization", "Bearer not.a.real.jwt");
    expect(badJwtList.status).toBe(401);

    const noAuthCreate = await request(app).post("/api/capsules").send({});
    expect(noAuthCreate.status).toBe(401);
  });

  it("rejects invalid unlockAt dates (past, missing timezone, >50 years)", async () => {
    const token = signToken(USER_ID);

    const pastRes = await request(app)
      .post("/api/capsules")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Too Late",
        message: "Past date",
        unlockAt: new Date(Date.now() - 60_000).toISOString(),
      });
    expect(pastRes.status).toBe(400);
    expect(pastRes.body.message).toMatch(/future/i);

    const noTzRes = await request(app)
      .post("/api/capsules")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "No TZ",
        message: "Missing offset",
        unlockAt: "2030-01-01T09:00:00",
      });
    expect(noTzRes.status).toBe(400);

    const farFutureRes = await request(app)
      .post("/api/capsules")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Too Far",
        message: "Over limit",
        unlockAt: new Date(Date.now() + 51 * 365.25 * 24 * 60 * 60 * 1000).toISOString(),
      });
    expect(farFutureRes.status).toBe(400);
  });

  it("rejects spoofed image magic bytes on multipart upload", async () => {
    const token = signToken(USER_ID);

    const spoofedRes = await request(app)
      .post("/api/capsules")
      .set("Authorization", `Bearer ${token}`)
      .field("title", "Fake Image")
      .field("message", "Hello")
      .field("unlockAt", new Date(Date.now() + 3600_000).toISOString())
      .attach("photos", Buffer.from("not-really-a-png"), {
        filename: "fake.png",
        contentType: "image/png",
      });

    expect(spoofedRes.status).toBe(400);
    expect(spoofedRes.body.message).toMatch(/not a valid JPG, PNG or WebP/i);
  });

  it("rejects invalid capsule list type and malformed ids/tokens", async () => {
    const token = signToken(USER_ID);

    const badType = await request(app)
      .get("/api/capsules?type=invalid")
      .set("Authorization", `Bearer ${token}`);
    expect(badType.status).toBe(400);

    const badId = await request(app)
      .get("/api/capsules/not-an-object-id")
      .set("Authorization", `Bearer ${token}`);
    expect(badId.status).toBe(404);

    const badToken = await request(app).get("/api/capsules/open/short-token");
    expect(badToken.status).toBe(401);
  });
});
