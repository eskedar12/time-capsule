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
        <h1>Your Capsules</h1>
        <Link to="/create" className="btn">
          + New Capsule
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
        <div className="card muted">Loading capsules...</div>
      ) : capsules.length === 0 ? (
        <div className="card stack">
          <p className="muted">No capsules here yet.</p>
          <div>
            <Link to="/create" className="btn btn-secondary">
              Create your first capsule
            </Link>
          </div>
        </div>
      ) : (
        <div className="stack">
          {capsules.map((c) => (
            <Link key={c.id} to={`/capsules/${c.id}`} className="capsule-card stack">
              <div className="row">
                <h3>{c.title}</h3>
                <span className={`badge ${c.isLocked ? "locked" : "unlocked"}`}>
                  {c.isLocked ? "Sealed" : "Unlocked"}
                </span>
              </div>
              <div className="row muted" style={{ fontSize: "0.9rem" }}>
                <span>
                  {tab === "sent"
                    ? `To: ${c.recipientEmail}`
                    : tab === "received"
                    ? `From: ${c.senderName}`
                    : "To: Yourself"}
                </span>
                <span>
                  {c.isLocked ? "Unlocks " : "Unlocked "}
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
