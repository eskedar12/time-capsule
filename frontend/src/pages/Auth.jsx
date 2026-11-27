import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getErrorMessage, loginUser, registerUser } from "../api";

export default function Auth({ mode, onAuth }) {
  const isRegister = mode === "register";
  const navigate = useNavigate();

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
      navigate("/dashboard");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="card stack" style={{ maxWidth: 440, margin: "0 auto" }}>
      <h1>{isRegister ? "Create an account" : "Log in"}</h1>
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
          <label htmlFor="password">Password</label>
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

      <p className="hint">
        {isRegister ? (
          <>
            Already have an account? <Link to="/login">Log in</Link>
          </>
        ) : (
          <>
            Need an account? <Link to="/register">Sign up</Link>
          </>
        )}
      </p>
    </div>
  );
}
