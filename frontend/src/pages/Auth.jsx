import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getErrorMessage, loginUser, registerUser } from "../api";

export default function Auth({ mode, onAuth }) {
  const isRegister = mode === "register";
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || "/dashboard";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setError("");
  }, [mode]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const data = isRegister
        ? await registerUser({ name, email, password })
        : await loginUser({ email, password });
      onAuth(data.token, data.user);
      navigate(from, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="glass-card stack" style={{ maxWidth: 440, margin: "20px auto 0" }}>
      <div className="stack-sm">
        <span className="eyebrow">
          T<span className="brand-colon">:</span>ME Account
        </span>
        <h1 className="serif" style={{ fontSize: "2rem" }}>
          {isRegister ? "Step into the vault" : "Welcome back"}
        </h1>
      </div>

      <div className="tabs">
        <Link
          to="/login"
          state={location.state}
          className={`tab ${!isRegister ? "active" : ""}`}
          style={{ textDecoration: "none" }}
        >
          Log in
        </Link>
        <Link
          to="/register"
          state={location.state}
          className={`tab ${isRegister ? "active" : ""}`}
          style={{ textDecoration: "none" }}
        >
          Sign up
        </Link>
      </div>

      {error && <div className="error-box">{error}</div>}

      <form onSubmit={handleSubmit} className="stack">
        {isRegister && (
          <div className="field">
            <label htmlFor="name">Name</label>
            <input
              id="name"
              type="text"
              required
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
            />
          </div>
        )}

        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>

        <div className="field">
          <div className="field-head">
            <label htmlFor="password">Password</label>
            {!isRegister && (
              <Link to="/forgot-password" className="hint" style={{ textDecoration: "none" }}>
                Forgot password?
              </Link>
            )}
          </div>
          <input
            id="password"
            type="password"
            required
            minLength={isRegister ? 8 : 1}
            maxLength={72}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={isRegister ? "At least 8 characters" : "Your password"}
          />
        </div>

        <button type="submit" className="btn" disabled={submitting}>
          {submitting
            ? "Please wait..."
            : isRegister
            ? "Create account"
            : "Log in"}
        </button>
      </form>
    </div>
  );
}
