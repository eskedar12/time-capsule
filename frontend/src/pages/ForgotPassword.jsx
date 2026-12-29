import { useState } from "react";
import { Link } from "react-router-dom";
import { forgotPassword, getErrorMessage } from "../api";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);

    try {
      const data = await forgotPassword(email);
      setMessage(
        data.message || "If an account with that email exists, we sent a password reset link."
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="glass-card stack" style={{ maxWidth: 440, margin: "20px auto 0" }}>
      <div className="stack-sm">
        <span className="eyebrow">Account Recovery</span>
        <h1 className="serif" style={{ fontSize: "2rem" }}>
          Forgot password
        </h1>
        <p className="muted" style={{ fontSize: "0.92rem" }}>
          Enter your email address and we will send you a link to reset your password.
        </p>
      </div>

      {error && <div className="error-box">{error}</div>}
      {message && <div className="success-box">{message}</div>}

      <form onSubmit={handleSubmit} className="stack">
        <div className="field">
          <label htmlFor="forgot-email">Email</label>
          <input
            id="forgot-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>

        <button type="submit" className="btn" disabled={submitting}>
          {submitting ? "Sending..." : "Send reset link"}
        </button>
      </form>

      <p className="hint">
        Remembered it? <Link to="/login">Back to log in</Link>
      </p>
    </div>
  );
}
