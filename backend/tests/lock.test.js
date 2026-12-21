import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import User from "../src/models/User.js";
import Capsule from "../src/models/Capsule.js";
import { signToken } from "../src/utils/generateToken.js";
import { isLocked, presentSummary, presentCapsule } from "../src/services/capsule.service.js";

const OWNER_ID = "507f1f77bcf86cd799439011";
const OTHER_ID = "507f1f77bcf86cd799439022";
const CAPSULE_ID = "507f1f77bcf86cd799439033";
const ACCESS_TOKEN = "a".repeat(64);

const ownerUser = {
  _id: OWNER_ID,
  id: OWNER_ID,
  name: "Eskedar",
  email: "owner@example.com",
  emailVerified: true,
};

const strangerUser = {
  _id: OTHER_ID,
  id: OTHER_ID,
  name: "Stranger",
  email: "stranger@example.com",
  emailVerified: true,
};

function makeCapsule({ locked = true, sender = ownerUser, recipientEmail = "recipient@example.com" } = {}) {
  const unlockAt = new Date(Date.now() + (locked ? 60 * 60 * 1000 : -60 * 1000));
  return {
    _id: CAPSULE_ID,
    title: "Future Note",
    sender: { _id: sender._id, name: sender.name },
    recipientEmail,
    unlockAt,
    createdAt: new Date(Date.now() - 120 * 1000),
    accessToken: ACCESS_TOKEN,
    message: "Top secret message that must stay hidden while locked",
    photos: [{ publicId: "time-capsule/owner/photo-1" }],
  };
}

function mockCapsuleQueries(capsule) {
  // Summary queries intentionally exclude +message +photos +accessToken
  const summaryDoc = {
    _id: capsule._id,
    title: capsule.title,
    sender: capsule.sender,
    recipientEmail: capsule.recipientEmail,
    unlockAt: capsule.unlockAt,
    createdAt: capsule.createdAt,
  };

  vi.spyOn(Capsule, "find").mockReturnValue({
    sort: () => ({
      limit: () => ({
        populate: () => ({
          lean: async () => [summaryDoc],
        }),
      }),
    }),
  });

  const findByIdSpy = vi.spyOn(Capsule, "findById").mockImplementation(() => ({
    populate: () => ({
      lean: async () => summaryDoc,
    }),
    select: () => ({
      lean: async () => ({
        _id: capsule._id,
        message: capsule.message,
        photos: capsule.photos,
      }),
    }),
  }));

  vi.spyOn(Capsule, "findOne").mockImplementation(() => ({
    populate: () => ({
      lean: async () => summaryDoc,
    }),
  }));

  return { findByIdSpy };
}

describe("Capsule lock enforcement", () => {
  beforeEach(() => {
    vi.spyOn(User, "findById").mockImplementation(async (id) => {
      if (String(id) === OWNER_ID) return ownerUser;
      if (String(id) === OTHER_ID) return strangerUser;
      return null;
    });
  });

  it("never returns message, photos, or accessToken for a locked capsule (GET /api/capsules/:id)", async () => {
    const lockedCapsule = makeCapsule({ locked: true });
    const { findByIdSpy } = mockCapsuleQueries(lockedCapsule);

    const token = signToken(OWNER_ID);
    const res = await request(app)
      .get(`/api/capsules/${CAPSULE_ID}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.capsule.isLocked).toBe(true);
    expect(res.body.capsule.title).toBe("Future Note");
    expect(res.body.capsule).not.toHaveProperty("message");
    expect(res.body.capsule).not.toHaveProperty("photos");
    expect(res.body.capsule).not.toHaveProperty("accessToken");
    // Ensure content query (+message +photos) was never even executed while locked
    expect(findByIdSpy).toHaveBeenCalledTimes(1);
  });

  it("never returns message or photos for a locked capsule via email token (GET /api/capsules/open/:token)", async () => {
    const lockedCapsule = makeCapsule({ locked: true, recipientEmail: strangerUser.email });
    mockCapsuleQueries(lockedCapsule);

    const token = signToken(OTHER_ID);
    const res = await request(app)
      .get(`/api/capsules/open/${ACCESS_TOKEN}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.capsule.isLocked).toBe(true);
    expect(res.body.capsule).not.toHaveProperty("message");
    expect(res.body.capsule).not.toHaveProperty("photos");
    expect(res.body.capsule).not.toHaveProperty("accessToken");
  });

  it("never includes message or photos in capsule list responses, even when unlocked (GET /api/capsules)", async () => {
    const unlockedCapsule = makeCapsule({ locked: false, recipientEmail: ownerUser.email });
    mockCapsuleQueries(unlockedCapsule);

    const token = signToken(OWNER_ID);
    const res = await request(app)
      .get("/api/capsules?type=mine")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.capsules).toHaveLength(1);
    expect(res.body.capsules[0].isLocked).toBe(false);
    expect(res.body.capsules[0]).not.toHaveProperty("message");
    expect(res.body.capsules[0]).not.toHaveProperty("photos");
    expect(res.body.capsules[0]).not.toHaveProperty("accessToken");
  });

  it("reveals message and signed photo URLs only after unlockAt has passed", async () => {
    const unlockedCapsule = makeCapsule({ locked: false });
    mockCapsuleQueries(unlockedCapsule);

    const token = signToken(OWNER_ID);
    const res = await request(app)
      .get(`/api/capsules/${CAPSULE_ID}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.capsule.isLocked).toBe(false);
    expect(res.body.capsule.message).toBe("Top secret message that must stay hidden while locked");
    expect(res.body.capsule.photos).toHaveLength(1);
    expect(res.body.capsule.photos[0].url).toContain("/image/authenticated/");
    expect(res.body.capsule).not.toHaveProperty("accessToken");
  });

  it("returns 404 when a non-sender/non-recipient tries to read a capsule", async () => {
    const lockedCapsule = makeCapsule({ locked: false, recipientEmail: "someone-else@example.com" });
    mockCapsuleQueries(lockedCapsule);

    const token = signToken(OTHER_ID);
    const res = await request(app)
      .get(`/api/capsules/${CAPSULE_ID}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(404);
  });

  it("service-layer isLocked & presentCapsule drop locked fields even if passed in memory", async () => {
    const lockedCapsule = makeCapsule({ locked: true });
    expect(isLocked(lockedCapsule)).toBe(true);

    const summary = presentSummary(lockedCapsule, OWNER_ID);
    expect(summary).not.toHaveProperty("message");
    expect(summary).not.toHaveProperty("photos");

    const view = await presentCapsule(lockedCapsule, OWNER_ID);
    expect(view.isLocked).toBe(true);
    expect(view).not.toHaveProperty("message");
    expect(view).not.toHaveProperty("photos");
  });
});
