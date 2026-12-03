import { Link, useLocation } from "react-router-dom";

export default function Navbar({ user }) {
  const { pathname } = useLocation();
  const initial = (user?.name?.trim()?.[0] || "?").toUpperCase();

  return (
    <div className="navbar-wrap">
      <header className="navbar">
        <Link to="/" className="brand">
          <span>
            T<span className="brand-colon">:</span>ME
          </span>
        </Link>

        <nav className="nav-links">
          {user ? (
            <>
              <Link to="/dashboard" className="btn btn-ghost btn-sm">
                Vault
              </Link>
              <Link to="/create" className="btn btn-sm">
                + Seal Capsule
              </Link>
              <Link
                to="/profile"
                className={`profile-pill ${pathname === "/profile" ? "active" : ""}`}
                title="Open profile"
              >
                <span className="avatar-circle" aria-hidden="true">
                  {initial}
                </span>
                <span>{user.name}</span>
              </Link>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">
                Log in
              </Link>
              <Link to="/register" className="btn btn-sm">
                Get started
              </Link>
            </>
          )}
        </nav>
      </header>
    </div>
  );
}
