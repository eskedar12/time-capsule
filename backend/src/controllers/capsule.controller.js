import Capsule from "../models/Capsule.js";
import { ApiError } from "../utils/ApiError.js";
import { uploadImages, deleteImages } from "../services/upload.service.js";
import { sendCapsuleReceivedEmail } from "../services/email.service.js";
import {
  canAccess,
  presentCapsule,
  presentSummary,
} from "../services/capsule.service.js";

const OBJECT_ID = /^[a-f0-9]{24}$/i;
const ACCESS_TOKEN = /^[a-f0-9]{64}$/;

// POST /api/capsules
export async function createCapsule(req, res) {
  const { title, message, unlockAt, recipientEmail } = req.body;
  const to = recipientEmail || req.user.email; // no recipient means "to myself"

  const uploaded = await uploadImages(req.files ?? [], `time-capsule/${req.user.id}`);

  let capsule;
  try {
    capsule = await Capsule.create({
      title,
      message,
      unlockAt,
      sender: req.user._id,
      recipientEmail: to,
      photos: uploaded,
    });
  } catch (error) {
    // Don't leave orphaned photos on Cloudinary if saving failed.
    await deleteImages(uploaded.map((photo) => photo.publicId));
    throw error;
  }

  // Heads-up email for someone else. Best effort: a failure must not undo the capsule.
  if (to !== req.user.email) {
    sendCapsuleReceivedEmail({
      to,
      senderName: req.user.name,
      title,
      unlockAt: capsule.unlockAt,
      token: capsule.accessToken,
    }).catch((error) =>
      console.error("Could not send 'capsule received' email:", error.message)
    );
  }

  await capsule.populate("sender", "name");
  res.status(201).json({ capsule: presentSummary(capsule.toObject(), req.user.id) });
}

// GET /api/capsules?type=mine|sent|received
export async function listCapsules(req, res) {
  const type = req.query.type ?? "mine";
  const { _id: id, email } = req.user;

  const filters = {
    mine: { sender: id, recipientEmail: email }, // to myself
    sent: { sender: id, recipientEmail: { $ne: email } }, // to other people
    received: { recipientEmail: email, sender: { $ne: id } }, // from other people
  };

  if (typeof type !== "string" || !Object.hasOwn(filters, type)) {
    throw new ApiError(400, "type must be mine, sent or received");
  }

  // Prevent unverified accounts from listing capsules addressed to someone else's email.
  if (type === "received" && !req.user.emailVerified) {
    throw new ApiError(403, "Verify your email address to view received capsules");
  }

  const capsules = await Capsule.find(filters[type])
    .sort({ unlockAt: 1 })
    .limit(200)
    .populate("sender", "name")
    .lean();

  res.json({
    capsules: capsules.map((capsule) => presentSummary(capsule, req.user.id)),
  });
}

// GET /api/capsules/:id
export async function getCapsule(req, res) {
  if (!OBJECT_ID.test(req.params.id)) throw new ApiError(404, "Capsule not found");

  const capsule = await Capsule.findById(req.params.id)
    .populate("sender", "name")
    .lean();

  // Same answer for "doesn't exist" and "not yours", so ids can't be probed.
  if (!capsule || !canAccess(capsule, req.user)) {
    throw new ApiError(404, "Capsule not found");
  }

  res.json({ capsule: await presentCapsule(capsule, req.user.id) });
}

// GET /api/capsules/open/:token  (link in the email; requires login + verified recipient)
export async function openByToken(req, res) {
  if (!ACCESS_TOKEN.test(req.params.token)) {
    throw new ApiError(404, "Capsule not found");
  }

  const capsule = await Capsule.findOne({ accessToken: req.params.token })
    .populate("sender", "name")
    .lean();
  if (!capsule) throw new ApiError(404, "Capsule not found");

  const senderId = capsule.sender?._id ?? capsule.sender;
  const isSender = String(senderId) === String(req.user._id);
  const isRecipient = capsule.recipientEmail === req.user.email;

  if (!isSender && !isRecipient) {
    throw new ApiError(404, "Capsule not found");
  }
  if (!isSender && !req.user.emailVerified) {
    throw new ApiError(403, "Verify your email address to open this capsule");
  }

  res.json({ capsule: await presentCapsule(capsule, req.user.id) });
}

// DELETE /api/capsules/:id  (sender only; works at any time, removes photos from Cloudinary)
export async function deleteCapsule(req, res) {
  if (!OBJECT_ID.test(req.params.id)) throw new ApiError(404, "Capsule not found");

  const capsule = await Capsule.findById(req.params.id)
    .select("+photos")
    .lean();

  if (!capsule) throw new ApiError(404, "Capsule not found");

  const isSender = String(capsule.sender) === String(req.user._id);
  if (!isSender) {
    const isVerifiedRecipient =
      Boolean(req.user.emailVerified) && capsule.recipientEmail === req.user.email;
    if (isVerifiedRecipient) {
      throw new ApiError(403, "Only the sender can delete this capsule");
    }
    throw new ApiError(404, "Capsule not found");
  }

  const deleted = await Capsule.deleteOne({
    _id: capsule._id,
    sender: req.user._id,
  });
  if (deleted.deletedCount === 0) {
    throw new ApiError(404, "Capsule not found");
  }

  const publicIds = (capsule.photos ?? []).map((photo) => photo.publicId);
  await deleteImages(publicIds);

  res.json({ message: "Capsule deleted" });
}
