import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getErrorMessage, listCapsules } from "../api";

const TABS = [
  { key: "mine", label: "My Capsules" },
  { key: "sent", label: "Sent" },
  { key: "received", label: "Received" },
];

export default function Dashboard() {
  const [tab, setTab] = useState("mine");
  const [capsules, setCapsules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    listCapsules(tab)
      .then((data) => {
        if (active) setCapsules(data);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tab]);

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

      {loading ? (
        <div className="glass-card muted">Opening vault...</div>
      ) : capsules.length === 0 ? (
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
    </div>
  );
}
