import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getCapsule, getErrorMessage, openCapsuleByToken } from "../api";
import Countdown from "../components/Countdown";
import HourglassMark from "../components/HourglassMark";

export default function CapsuleDetail({ publicView = false }) {
  const { id, token } = useParams();
  const [capsule, setCapsule] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const data = publicView
        ? await openCapsuleByToken(token)
        : await getCapsule(id);
      setCapsule(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id, token, publicView]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  if (loading) {
    return <div className="glass-card muted">Checking capsule...</div>;
  }

  if (error || !capsule) {
    return (
      <div className="glass-card stack">
        <div className="error-box">{error || "Capsule not found."}</div>
        <div>
          <Link to={publicView ? "/" : "/dashboard"} className="btn btn-ghost">
            Go back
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
        {!publicView && (
          <Link to="/dashboard" className="btn btn-ghost btn-sm">
            ← Vault
          </Link>
        )}
      </div>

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
    </div>
  );
}
