import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  deleteCapsule,
  getCapsule,
  getErrorMessage,
  openCapsuleByToken,
  resendVerification,
} from "../api";
import Countdown from "../components/Countdown";
import HourglassMark from "../components/HourglassMark";
import ConfirmModal from "../components/ConfirmModal";

export default function CapsuleDetail({ publicView = false }) {
  const { id, token } = useParams();
  const navigate = useNavigate();
  const [capsule, setCapsule] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resendState, setResendState] = useState({ sending: false, text: "", ok: false });

  const load = useCallback(async () => {
    setError("");
    setNeedsVerification(false);
    try {
      const data = publicView
        ? await openCapsuleByToken(token)
        : await getCapsule(id);
      setCapsule(data);
    } catch (err) {
      if (err.response?.status === 403) {
        setNeedsVerification(true);
      }
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id, token, publicView]);

  async function handleResend() {
    setResendState({ sending: true, text: "", ok: false });
    try {
      const data = await resendVerification();
      setResendState({ sending: false, text: data.message || "Verification email sent.", ok: true });
    } catch (err) {
      setResendState({ sending: false, text: getErrorMessage(err), ok: false });
    }
  }

  async function confirmDelete() {
    setDeleteError("");
    setDeleting(true);
    try {
      await deleteCapsule(capsule.id);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setDeleteError(getErrorMessage(err));
      setConfirmOpen(false);
      setDeleting(false);
    }
  }

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  if (loading) {
    return <div className="glass-card muted">Checking capsule...</div>;
  }

  if (error || !capsule) {
    return (
      <div className="glass-card stack" style={{ alignItems: "flex-start" }}>
        {needsVerification && (
          <span className="badge locked">
            <span className="badge-dot" />
            Email verification required
          </span>
        )}
        <div className="error-box" style={{ width: "100%" }}>
          {error || "Capsule not found."}
        </div>
        {resendState.text && (
          <div className={resendState.ok ? "success-box" : "error-box"} style={{ width: "100%" }}>
            {resendState.text}
          </div>
        )}
        <div className="nav-links">
          {needsVerification && (
            <button
              type="button"
              className="btn"
              onClick={handleResend}
              disabled={resendState.sending}
            >
              {resendState.sending ? "Sending..." : "Send verification email"}
            </button>
          )}
          <Link to="/dashboard" className="btn btn-ghost">
            Go to Vault
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card stack">
      <div className="row">
        <span className={`badge ${capsule.isLocked ? "locked" : "unlocked"}`}>
          <span className="badge-dot" />
          {capsule.isLocked ? "Sealed" : "Unlocked"}
        </span>
        <div className="nav-links">
          {capsule.isSender && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => setConfirmOpen(true)}
              disabled={deleting}
            >
              {deleting ? "Deleting..." : "Delete"}
            </button>
          )}
          {!publicView && (
            <Link to="/dashboard" className="btn btn-ghost btn-sm">
              ← Vault
            </Link>
          )}
        </div>
      </div>

      {deleteError && <div className="error-box">{deleteError}</div>}

      <div className="stack-sm">
        <h1 className="serif" style={{ fontSize: "2.2rem" }}>
          {capsule.title}
        </h1>
        <div className="muted" style={{ fontSize: "0.92rem" }}>
          From <strong>{capsule.senderName}</strong>
          {capsule.isSender && capsule.recipientEmail ? (
            <>
              {" "}
              to <strong>{capsule.recipientEmail}</strong>
            </>
          ) : null}
          {" · "}
          {capsule.isLocked ? "Opens " : "Opened "}
          {new Date(capsule.unlockAt).toLocaleString()}
        </div>
      </div>

      {capsule.isLocked ? (
        <div className="chamber">
          <HourglassMark size={110} animated />
          <p className="muted" style={{ maxWidth: 440 }}>
            This capsule is still sealed. Its message and photos stay locked on the server
            until the clock reaches zero.
          </p>
          <Countdown
            unlockAt={capsule.unlockAt}
            serverTime={capsule.serverTime}
            onReached={load}
          />
        </div>
      ) : (
        <div className="stack">
          <div className="letter-box">{capsule.message}</div>

          {capsule.photos?.length > 0 && (
            <div className="stack-sm">
              <span className="eyebrow">Enclosed Photos</span>
              <div className="photo-grid">
                {capsule.photos.map((photo, idx) => (
                  <a
                    key={photo.url}
                    href={photo.url}
                    target="_blank"
                    rel="noreferrer"
                    className="photo-thumb"
                  >
                    <img src={photo.url} alt={`Capsule photo ${idx + 1}`} />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmModal
        open={confirmOpen}
        title="Delete capsule?"
        message={`Are you sure you want to permanently delete "${capsule.title}"? This cannot be undone.`}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
