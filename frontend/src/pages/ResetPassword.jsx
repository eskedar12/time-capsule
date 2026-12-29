import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getErrorMessage, resetPassword } from "../api";

export default function ResetPassword({ onResetDone }) {
  const { token } = useParams();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const data = await resetPassword(token, password);
      setDone(true);
      setMessage(data.message || "Password reset successfully. Please log in with your new password.");
      onResetDone?.();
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
          Reset password
        </h1>
      </div>

      {done ? (
        <div className="stack">
          <div className="success-box">{message}</div>
          <div>
            <Link to="/login" className="btn">
              Log in
            </Link>
          </div>
        </div>
      ) : (
        <>
          {error && <div className="error-box">{error}</div>}

          <form onSubmit={handleSubmit} className="stack">
            <div className="field">
              <label htmlFor="reset-password">New Password</label>
              <input
                id="reset-password"
                type="password"
                required
                minLength={8}
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
              />
            </div>

            <div className="field">
              <label htmlFor="reset-confirm">Confirm New Password</label>
              <input
                id="reset-confirm"
                type="password"
                required
                minLength={8}
                maxLength={72}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>

            <button type="submit" className="btn" disabled={submitting}>
              {submitting ? "Updating..." : "Reset password"}
            </button>
          </form>

          <p className="hint">
            Need a new link? <Link to="/forgot-password">Request another reset email</Link>
          </p>
        </>
      )}
    </div>
  );
}
