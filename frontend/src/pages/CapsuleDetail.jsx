import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getCapsule, getErrorMessage, openCapsuleByToken } from "../api";
import Countdown from "../components/Countdown";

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
    return <div className="card muted">Loading capsule...</div>;
  }

  if (error || !capsule) {
    return (
      <div className="card stack">
        <div className="error-box">{error || "Capsule not found."}</div>
        <div>
          <Link to={publicView ? "/" : "/dashboard"} className="btn btn-secondary">
            Go back
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="card stack">
      <div className="row">
        <h1>{capsule.title}</h1>
        <span className={`badge ${capsule.isLocked ? "locked" : "unlocked"}`}>
          {capsule.isLocked ? "Sealed" : "Unlocked"}
        </span>
      </div>

      <div className="muted" style={{ fontSize: "0.92rem" }}>
        From <strong>{capsule.senderName}</strong>
        {capsule.isSender && capsule.recipientEmail ? (
          <>
            {" "}
            to <strong>{capsule.recipientEmail}</strong>
          </>
        ) : null}
        {" · "}
        {capsule.isLocked ? "Unlocks on " : "Unlocked on "}
        {new Date(capsule.unlockAt).toLocaleString()}
      </div>

      {capsule.isLocked ? (
        <div className="stack">
          <p className="muted">
            This capsule is still sealed. Its message and photos stay locked on the server
            until the timer reaches zero.
          </p>
          <Countdown
            unlockAt={capsule.unlockAt}
            serverTime={capsule.serverTime}
            onReached={load}
          />
        </div>
      ) : (
        <div className="stack">
          <div className="message-body">{capsule.message}</div>

          {capsule.photos?.length > 0 && (
            <div className="stack">
              <h3>Photos</h3>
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

      {!publicView && (
        <div>
          <Link to="/dashboard" className="btn btn-secondary">
            ← Back to Dashboard
          </Link>
        </div>
      )}
    </div>
  );
}
