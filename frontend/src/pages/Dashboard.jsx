import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { deleteCapsule, getErrorMessage, listCapsules, resendVerification } from "../api";
import ConfirmModal from "../components/ConfirmModal";

const TABS = [
  { key: "mine", label: "My Capsules" },
  { key: "sent", label: "Sent" },
  { key: "received", label: "Received" },
];

export default function Dashboard({ user, onRefreshUser }) {
  const [tab, setTab] = useState("mine");
  const [capsules, setCapsules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [resendState, setResendState] = useState({ sending: false, text: "", ok: false });

  const needsVerification = !user?.emailVerified;
  const blockedReceived = tab === "received" && needsVerification;

  useEffect(() => {
    setCapsules([]);

    if (blockedReceived) {
      setLoading(false);
      setError("");
      onRefreshUser?.();
      return;
    }

    let active = true;
    setLoading(true);
    setError("");

    listCapsules(tab)
      .then((data) => {
        if (active) setCapsules(data);
      })
      .catch((err) => {
        if (!active) return;
        setCapsules([]);
        if (err.response?.status === 403) {
          onRefreshUser?.();
        }
        setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tab, blockedReceived]);

  async function handleResend() {
    setResendState({ sending: true, text: "", ok: false });
    try {
      const data = await resendVerification();
      if (data.user) onRefreshUser?.();
      setResendState({ sending: false, text: data.message || "Verification email sent.", ok: true });
    } catch (err) {
      setResendState({ sending: false, text: getErrorMessage(err), ok: false });
    }
  }

  function handleDeleteClick(e, capsule) {
    e.preventDefault();
    e.stopPropagation();
    setConfirmTarget(capsule);
  }

  async function confirmDelete() {
    if (!confirmTarget) return;
    const target = confirmTarget;
    setError("");
    setDeletingId(target.id);
    try {
      await deleteCapsule(target.id);
      setCapsules((prev) => prev.filter((item) => item.id !== target.id));
      setConfirmTarget(null);
    } catch (err) {
      setError(getErrorMessage(err));
      setConfirmTarget(null);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="stack">
      <div className="row">
        <div className="stack-sm">
          <span className="eyebrow">Your Vault</span>
          <h1 className="serif" style={{ fontSize: "2.1rem" }}>
            Time Capsules
          </h1>
        </div>
        <Link to="/create" className="btn">
          + Seal Capsule
        </Link>
      </div>

      {needsVerification && (
        <div className="glass-card stack" style={{ padding: "18px 22px" }}>
          <div className="row">
            <div className="stack-sm">
              <strong>Verify your email to unlock Received capsules</strong>
              <span className="hint">
                Confirm <strong>{user?.email}</strong> to view capsules sent to you.
              </span>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleResend}
              disabled={resendState.sending}
            >
              {resendState.sending ? "Sending..." : "Send verification email"}
            </button>
          </div>
          {resendState.text && (
            <div className={resendState.ok ? "success-box" : "error-box"}>
              {resendState.text}
            </div>
          )}
        </div>
      )}

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={`tab ${tab === t.key ? "active" : ""}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <div className="error-box">{error}</div>}

      {blockedReceived ? (
        <div className="glass-card stack" style={{ alignItems: "flex-start" }}>
          <span className="badge locked">
            <span className="badge-dot" />
            Email verification required
          </span>
          <p className="muted">
            Verify <strong>{user?.email}</strong> first so we know capsules sent to this address belong to you.
          </p>
          <button
            type="button"
            className="btn"
            onClick={handleResend}
            disabled={resendState.sending}
          >
            {resendState.sending ? "Sending..." : "Send verification email"}
          </button>
        </div>
      ) : loading ? (
        <div className="glass-card muted">Opening vault...</div>
      ) : error ? null : capsules.length === 0 ? (
        <div className="glass-card stack" style={{ alignItems: "flex-start" }}>
          <p className="muted">No capsules in this collection yet.</p>
          <Link to="/create" className="btn btn-ghost">
            Seal your first capsule
          </Link>
        </div>
      ) : (
        <div className="capsule-grid">
          {capsules.map((c) => (
            <Link key={c.id} to={`/capsules/${c.id}`} className="capsule-card">
              <div className="stack-sm">
                <div className="row">
                  <span className={`badge ${c.isLocked ? "locked" : "unlocked"}`}>
                    <span className="badge-dot" />
                    {c.isLocked ? "Sealed" : "Unlocked"}
                  </span>
                  {c.isSender && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={(e) => handleDeleteClick(e, c)}
                      disabled={deletingId === c.id}
                    >
                      {deletingId === c.id ? "Deleting..." : "Delete"}
                    </button>
                  )}
                </div>
                <h3 style={{ fontSize: "1.15rem", marginTop: 4 }}>{c.title}</h3>
              </div>

              <div className="stack-sm muted" style={{ fontSize: "0.86rem" }}>
                <span>
                  {tab === "sent"
                    ? `To ${c.recipientEmail}`
                    : tab === "received"
                    ? `From ${c.senderName}`
                    : "To yourself"}
                </span>
                <span>
                  {c.isLocked ? "Opens " : "Opened "}
                  {new Date(c.unlockAt).toLocaleString()}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmTarget)}
        title="Delete capsule?"
        message={
          confirmTarget
            ? `Are you sure you want to permanently delete "${confirmTarget.title}"? This cannot be undone.`
            : ""
        }
        confirmLabel="Delete"
        busy={Boolean(deletingId)}
        onConfirm={confirmDelete}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
}
