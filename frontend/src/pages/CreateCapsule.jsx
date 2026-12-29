import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createCapsule, getErrorMessage, resendVerification } from "../api";

const MAX_PHOTOS = 5;
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export default function CreateCapsule({ user, onRefreshUser }) {
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [sendTo, setSendTo] = useState("self"); // "self" | "other"
  const [recipientEmail, setRecipientEmail] = useState("");
  const [unlockAt, setUnlockAt] = useState("");
  const [message, setMessage] = useState("");
  const [photos, setPhotos] = useState([]); // [{ file, previewUrl }]
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [verifyState, setVerifyState] = useState({ sending: false, text: "", ok: false });

  const photosRef = useRef(photos);
  photosRef.current = photos;

  useEffect(() => {
    return () => {
      photosRef.current.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    };
  }, []);

  function handleFiles(e) {
    setError("");
    const incoming = Array.from(e.target.files || []);
    e.target.value = "";
    if (incoming.length === 0) return;

    if (photos.length + incoming.length > MAX_PHOTOS) {
      setError(`You can attach up to ${MAX_PHOTOS} photos.`);
      return;
    }

    for (const file of incoming) {
      if (!ALLOWED_TYPES.has(file.type)) {
        setError("Only JPG, PNG, and WebP photos are allowed.");
        return;
      }
      if (file.size > MAX_BYTES) {
        setError("Each photo must be smaller than 5 MB.");
        return;
      }
    }

    const added = incoming.map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setPhotos((prev) => [...prev, ...added]);
  }

  function removePhoto(index) {
    setPhotos((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== index);
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const parsed = new Date(unlockAt);
    if (!unlockAt || Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
      setError("Please choose an unlock date and time in the future.");
      return;
    }

    if (sendTo === "other" && !recipientEmail.trim()) {
      setError("Please enter the recipient's email address.");
      return;
    }

    const formData = new FormData();
    formData.append("title", title.trim());
    formData.append("message", message.trim());
    formData.append("unlockAt", parsed.toISOString());
    if (sendTo === "other" && recipientEmail.trim()) {
      formData.append("recipientEmail", recipientEmail.trim());
    }
    photos.forEach((p) => formData.append("photos", p.file));

    setSubmitting(true);
    try {
      const capsule = await createCapsule(formData);
      navigate(`/capsules/${capsule.id}`);
    } catch (err) {
      if (err.response?.status === 403) {
        onRefreshUser?.();
      }
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSendVerification() {
    setVerifyState({ sending: true, text: "", ok: false });
    try {
      const data = await resendVerification();
      if (data.user) onRefreshUser?.();
      setVerifyState({
        sending: false,
        text: data.message || "Verification email sent.",
        ok: true,
      });
    } catch (err) {
      setVerifyState({ sending: false, text: getErrorMessage(err), ok: false });
    }
  }

  if (!user?.emailVerified) {
    return (
      <div className="glass-card stack" style={{ alignItems: "flex-start" }}>
        <span className="badge locked">
          <span className="badge-dot" />
          Email verification required
        </span>
        <div className="stack-sm">
          <h1 className="serif" style={{ fontSize: "2rem" }}>
            Please verify your email
          </h1>
          <p className="muted">
            Verify <strong>{user?.email}</strong> before creating a time capsule so your
            capsules stay tied to your account.
          </p>
        </div>
        {verifyState.text && (
          <div className={verifyState.ok ? "success-box" : "error-box"} style={{ width: "100%" }}>
            {verifyState.text}
          </div>
        )}
        <div className="nav-links">
          <button
            type="button"
            className="btn"
            onClick={handleSendVerification}
            disabled={verifyState.sending}
          >
            {verifyState.sending ? "Sending..." : "Send verification email"}
          </button>
          <Link to="/dashboard" className="btn btn-ghost">
            ← Back to Vault
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card stack">
      <div className="stack-sm">
        <span className="eyebrow">New Entry</span>
        <h1 className="serif" style={{ fontSize: "2.1rem" }}>
          Seal a Time Capsule
        </h1>
      </div>

      {error && <div className="error-box">{error}</div>}

      <form onSubmit={handleSubmit} className="stack">
        <div className="field">
          <label htmlFor="title">Title</label>
          <input
            id="title"
            type="text"
            required
            maxLength={100}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="A note for tomorrow"
          />
        </div>

        <div className="field">
          <label>Who is this capsule for?</label>
          <div className="tabs" role="radiogroup" aria-label="Capsule recipient">
            <button
              type="button"
              role="radio"
              aria-checked={sendTo === "self"}
              className={`tab ${sendTo === "self" ? "active" : ""}`}
              onClick={() => setSendTo("self")}
            >
              For myself
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={sendTo === "other"}
              className={`tab ${sendTo === "other" ? "active" : ""}`}
              onClick={() => setSendTo("other")}
            >
              Someone else
            </button>
          </div>
          <span className="hint">
            {sendTo === "self"
              ? "Sealed in your vault — we will email you when it unlocks."
              : "They will get an email now and another when the capsule unlocks."}
          </span>
        </div>

        {sendTo === "other" && (
          <div className="field">
            <label htmlFor="recipient">Recipient Email</label>
            <input
              id="recipient"
              type="email"
              required
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="friend@example.com"
            />
          </div>
        )}

        <div className="field">
          <label htmlFor="unlockAt">Unlock Date & Time</label>
          <input
            id="unlockAt"
            type="datetime-local"
            required
            value={unlockAt}
            onChange={(e) => setUnlockAt(e.target.value)}
          />
          <span className="hint">Picked in your local timezone, locked in UTC.</span>
        </div>

        <div className="field">
          <div className="field-head">
            <label htmlFor="message">Message</label>
            <span className="hint">{message.length} / 5000</span>
          </div>
          <textarea
            id="message"
            rows={6}
            required
            maxLength={5000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write something worth waiting for..."
          />
        </div>

        <div className="field">
          <label>Photos (optional, {photos.length}/{MAX_PHOTOS})</label>
          <label className="upload-zone" htmlFor="photos">
            <span style={{ fontWeight: 600 }}>
              {photos.length >= MAX_PHOTOS ? "Maximum 5 photos reached" : "Choose JPG, PNG, or WebP photos"}
            </span>
            <span className="hint">Up to 5 MB per photo</span>
            <input
              id="photos"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleFiles}
              disabled={photos.length >= MAX_PHOTOS}
            />
          </label>
        </div>

        {photos.length > 0 && (
          <div className="photo-grid">
            {photos.map((p, idx) => (
              <div key={p.previewUrl} className="photo-thumb">
                <img src={p.previewUrl} alt={`Selected photo ${idx + 1}`} />
                <button
                  type="button"
                  className="photo-remove"
                  onClick={() => removePhoto(idx)}
                  aria-label="Remove photo"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="row" style={{ paddingTop: 6 }}>
          <button type="submit" className="btn" disabled={submitting}>
            {submitting ? "Sealing..." : "Seal Capsule"}
          </button>
        </div>
      </form>
    </div>
  );
}
