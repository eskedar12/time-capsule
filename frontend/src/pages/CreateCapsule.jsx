import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createCapsule, getErrorMessage } from "../api";

const MAX_PHOTOS = 5;
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export default function CreateCapsule() {
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [unlockAt, setUnlockAt] = useState("");
  const [message, setMessage] = useState("");
  const [photos, setPhotos] = useState([]); // [{ file, previewUrl }]
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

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

    const formData = new FormData();
    formData.append("title", title.trim());
    formData.append("message", message.trim());
    formData.append("unlockAt", parsed.toISOString());
    if (recipientEmail.trim()) {
      formData.append("recipientEmail", recipientEmail.trim());
    }
    photos.forEach((p) => formData.append("photos", p.file));

    setSubmitting(true);
    try {
      const capsule = await createCapsule(formData);
      navigate(`/capsules/${capsule.id}`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="card stack">
      <h1>Create a Time Capsule</h1>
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
            placeholder="A note for 2030"
          />
        </div>

        <div className="field">
          <label htmlFor="recipient">Recipient Email (optional)</label>
          <input
            id="recipient"
            type="email"
            value={recipientEmail}
            onChange={(e) => setRecipientEmail(e.target.value)}
            placeholder="Leave blank to send to yourself"
          />
          <span className="hint">
            They will get an email now and another when the capsule unlocks.
          </span>
        </div>

        <div className="field">
          <label htmlFor="unlockAt">Unlock Date & Time</label>
          <input
            id="unlockAt"
            type="datetime-local"
            required
            value={unlockAt}
            onChange={(e) => setUnlockAt(e.target.value)}
          />
          <span className="hint">Uses your local timezone and saves in UTC.</span>
        </div>

        <div className="field">
          <label htmlFor="message">Message</label>
          <textarea
            id="message"
            rows={6}
            required
            maxLength={5000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write something to open later..."
          />
        </div>

        <div className="field">
          <label htmlFor="photos">Photos (optional, up to 5)</label>
          <input
            id="photos"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={handleFiles}
            disabled={photos.length >= MAX_PHOTOS}
          />
          <span className="hint">JPG, PNG, or WebP, max 5 MB each.</span>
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

        <div className="row">
          <button type="submit" className="btn" disabled={submitting}>
            {submitting ? "Sealing capsule..." : "Seal Capsule"}
          </button>
        </div>
      </form>
    </div>
  );
}
