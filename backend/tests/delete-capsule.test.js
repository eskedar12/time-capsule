import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import User from "../src/models/User.js";
import Capsule from "../src/models/Capsule.js";
import cloudinary from "../src/config/cloudinary.js";
import { signToken } from "../src/utils/generateToken.js";

const SENDER_ID = "507f1f77bcf86cd799439011";
const RECIPIENT_ID = "507f1f77bcf86cd799439022";
const STRANGER_ID = "507f1f77bcf86cd799439044";
const CAPSULE_ID = "507f1f77bcf86cd799439033";

const senderUser = {
  _id: SENDER_ID,
  id: SENDER_ID,
  name: "Sender",
  email: "sender@example.com",
  emailVerified: true,
};

const recipientUser = {
  _id: RECIPIENT_ID,
  id: RECIPIENT_ID,
  name: "Recipient",
  email: "recipient@example.com",
  emailVerified: true,
};

const strangerUser = {
  _id: STRANGER_ID,
  id: STRANGER_ID,
  name: "Stranger",
  email: "stranger@example.com",
  emailVerified: true,
};

function makeCapsule({ locked = true } = {}) {
  return {
    _id: CAPSULE_ID,
    sender: SENDER_ID,
    recipientEmail: recipientUser.email,
    unlockAt: new Date(Date.now() + (locked ? 60 * 60 * 1000 : -60 * 1000)),
    photos: [
      { publicId: "time-capsule/sender/photo-1" },
      { publicId: "time-capsule/sender/photo-2" },
    ],
  };
}

describe("DELETE /api/capsules/:id", () => {
  beforeEach(() => {
    vi.spyOn(User, "findById").mockImplementation(async (id) => {
      if (String(id) === SENDER_ID) return senderUser;
      if (String(id) === RECIPIENT_ID) return recipientUser;
      if (String(id) === STRANGER_ID) return strangerUser;
      return null;
    });
  });

  it("requires authentication (401)", async () => {
    const res = await request(app).delete(`/api/capsules/${CAPSULE_ID}`);
    expect(res.status).toBe(401);
  });

  it("returns 404 for malformed capsule ids", async () => {
    const token = signToken(SENDER_ID);
    const res = await request(app)
      .delete("/api/capsules/not-an-id")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(404);
  });

  it("allows the sender to delete a sealed capsule and removes Cloudinary photos", async () => {
    const capsule = makeCapsule({ locked: true });
    vi.spyOn(Capsule, "findById").mockReturnValue({
      select: () => ({ lean: async () => capsule }),
    });
    const deleteOneSpy = vi.spyOn(Capsule, "deleteOne").mockResolvedValue({ deletedCount: 1 });
    const cloudinarySpy = vi.spyOn(cloudinary.api, "delete_resources").mockResolvedValue({});

    const token = signToken(SENDER_ID);
    const res = await request(app)
      .delete(`/api/capsules/${CAPSULE_ID}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/deleted/i);
    expect(deleteOneSpy).toHaveBeenCalledWith({ _id: CAPSULE_ID, sender: SENDER_ID });
    expect(cloudinarySpy).toHaveBeenCalledWith(
      ["time-capsule/sender/photo-1", "time-capsule/sender/photo-2"],
      { type: "authenticated", resource_type: "image" }
    );
  });

  it("allows the sender to delete an unlocked capsule", async () => {
    const capsule = makeCapsule({ locked: false });
    capsule.photos = [];
    vi.spyOn(Capsule, "findById").mockReturnValue({
      select: () => ({ lean: async () => capsule }),
    });
    const deleteOneSpy = vi.spyOn(Capsule, "deleteOne").mockResolvedValue({ deletedCount: 1 });
    const cloudinarySpy = vi.spyOn(cloudinary.api, "delete_resources").mockResolvedValue({});

    const token = signToken(SENDER_ID);
    const res = await request(app)
      .delete(`/api/capsules/${CAPSULE_ID}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(deleteOneSpy).toHaveBeenCalledTimes(1);
    expect(cloudinarySpy).not.toHaveBeenCalled();
  });

  it("refuses deletion by the recipient (403) without deleting anything", async () => {
    const capsule = makeCapsule({ locked: false });
    vi.spyOn(Capsule, "findById").mockReturnValue({
      select: () => ({ lean: async () => capsule }),
    });
    const deleteOneSpy = vi.spyOn(Capsule, "deleteOne").mockResolvedValue({ deletedCount: 1 });
    const cloudinarySpy = vi.spyOn(cloudinary.api, "delete_resources").mockResolvedValue({});

    const token = signToken(RECIPIENT_ID);
    const res = await request(app)
      .delete(`/api/capsules/${CAPSULE_ID}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(deleteOneSpy).not.toHaveBeenCalled();
    expect(cloudinarySpy).not.toHaveBeenCalled();
  });

  it("returns 404 when a stranger tries to delete a capsule", async () => {
    const capsule = makeCapsule({ locked: true });
    vi.spyOn(Capsule, "findById").mockReturnValue({
      select: () => ({ lean: async () => capsule }),
    });
    const deleteOneSpy = vi.spyOn(Capsule, "deleteOne").mockResolvedValue({ deletedCount: 1 });

    const token = signToken(STRANGER_ID);
    const res = await request(app)
      .delete(`/api/capsules/${CAPSULE_ID}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(404);
    expect(deleteOneSpy).not.toHaveBeenCalled();
  });
});
