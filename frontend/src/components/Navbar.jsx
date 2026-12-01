import { Link } from "react-router-dom";

export default function Navbar({ user, onLogout }) {
  return (
    <div className="navbar-wrap">
      <header className="navbar">
        <Link to={user ? "/dashboard" : "/"} className="brand">
          <span>
            T<span className="brand-colon">:</span>ME
          </span>
        </Link>

        <nav className="nav-links">
          {user ? (
            <>
              <span className="nav-user">{user.name}</span>
              <Link to="/dashboard" className="btn btn-ghost btn-sm">
                Vault
              </Link>
              <Link to="/create" className="btn btn-sm">
                + Seal Capsule
              </Link>
              <button type="button" className="btn btn-ghost btn-sm" onClick={onLogout}>
                Log out
              </button>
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
