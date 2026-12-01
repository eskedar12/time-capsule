import { Link } from "react-router-dom";
import HourglassMark from "../components/HourglassMark";

export default function Home({ user }) {
  return (
    <div className="glass-card hero-grid">
      <div className="stack">
        <span className="eyebrow">Digital Time Capsule</span>
        <div className="wordmark-hero">
          T<span className="brand-colon">:</span>ME
        </div>
        <h1 className="serif" style={{ fontSize: "2.1rem" }}>
          Letters held by the clock until the exact moment arrives.
        </h1>
        <p className="muted">
          Write a message, seal up to five photographs inside, and pick a future date.
          Nothing leaves the vault until the sand runs out.
        </p>

        <div className="nav-links" style={{ paddingTop: 6 }}>
          {user ? (
            <>
              <Link to="/create" className="btn">
                Seal a Capsule
              </Link>
              <Link to="/dashboard" className="btn btn-ghost">
                Open Vault
              </Link>
            </>
          ) : (
            <>
              <Link to="/register" className="btn">
                Start a Capsule
              </Link>
              <Link to="/login" className="btn btn-ghost">
                Log in
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="hero-visual">
        <HourglassMark size={175} animated />
        <span className="hint" style={{ marginTop: 10 }}>
          Server-locked until unlock time
        </span>
      </div>
    </div>
  );
}
