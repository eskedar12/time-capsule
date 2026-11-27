import { Link } from "react-router-dom";

export default function Home({ user }) {
  return (
    <div className="card stack">
      <h1>Seal a message for the future.</h1>
      <p className="muted">
        Write a note, attach up to 5 photos, and pick an unlock date. The server keeps it
        sealed until that moment arrives, then emails the recipient a link to open it.
      </p>

      <div className="nav-links">
        {user ? (
          <>
            <Link to="/dashboard" className="btn">
              Go to Dashboard
            </Link>
            <Link to="/create" className="btn btn-secondary">
              Create a Capsule
            </Link>
          </>
        ) : (
          <>
            <Link to="/register" className="btn">
              Create an Account
            </Link>
            <Link to="/login" className="btn btn-secondary">
              Log in
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
