import { Link } from "react-router-dom";

export default function Navbar({ user, onLogout }) {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={user ? "/dashboard" : "/"} className="brand">
          Time Capsule
        </Link>

        <nav className="nav-links">
          {user ? (
            <>
              <span className="nav-user">Hi, {user.name}</span>
              <Link to="/dashboard" className="btn btn-secondary">
                Dashboard
              </Link>
              <Link to="/create" className="btn">
                New Capsule
              </Link>
              <button type="button" className="btn btn-secondary" onClick={onLogout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-secondary">
                Log in
              </Link>
              <Link to="/register" className="btn">
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
