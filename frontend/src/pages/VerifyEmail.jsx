import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getErrorMessage, verifyEmail } from "../api";

export default function VerifyEmail({ user, onVerified }) {
  const { token } = useParams();
  const [status, setStatus] = useState("loading"); // "loading" | "ok" | "err"
  const [message, setMessage] = useState("");
  const attemptedTokenRef = useRef(null);

  useEffect(() => {
    // Prevent React StrictMode's double effect in dev from consuming the token twice.
    if (attemptedTokenRef.current === token) return;
    attemptedTokenRef.current = token;

    if (user?.emailVerified) {
      setStatus("ok");
      setMessage("Your email is already verified.");
      return;
    }

    setStatus("loading");

    verifyEmail(token)
      .then((data) => {
        setStatus("ok");
        setMessage(data.message || "Email verified successfully.");
        if (data.user) onVerified?.(data.user);
      })
      .catch((err) => {
        setStatus("err");
        setMessage(getErrorMessage(err));
      });
  }, [token]);

  return (
    <div className="glass-card stack" style={{ maxWidth: 480, margin: "20px auto 0" }}>
      <span className="eyebrow">Email Verification</span>

      {status === "loading" && (
        <>
          <h1 className="serif" style={{ fontSize: "2rem" }}>
            Verifying your email...
          </h1>
          <p className="muted">Please wait a moment.</p>
        </>
      )}

      {status === "ok" && (
        <>
          <h1 className="serif" style={{ fontSize: "2rem" }}>
            Email verified
          </h1>
          <div className="success-box">{message}</div>
          <p className="muted">
            You can now view capsules sent to your email address in your Vault.
          </p>
          <div>
            <Link to={user ? "/dashboard" : "/login"} className="btn">
              {user ? "Open Vault" : "Log in"}
            </Link>
          </div>
        </>
      )}

      {status === "err" && (
        <>
          <h1 className="serif" style={{ fontSize: "2rem" }}>
            Link already used or expired
          </h1>
          <div className="error-box">
            This verification link was already used or has expired.
          </div>
          <p className="muted">
            {user
              ? "If your email isn't verified yet, you can send a fresh link from your Vault or Profile."
              : "If you already verified your email, try logging in. Otherwise, log in to send a new link."}
          </p>
          <p className="hint">{message}</p>
          <div>
            <Link to={user ? "/dashboard" : "/login"} className="btn btn-ghost">
              {user ? "Go to Vault" : "Log in"}
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
