import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getErrorMessage, verifyEmail } from "../api";

export default function VerifyEmail({ user, onVerified }) {
  const { token } = useParams();
  const [status, setStatus] = useState("loading"); // "loading" | "ok" | "err"
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    setStatus("loading");

    verifyEmail(token)
      .then((data) => {
        if (!active) return;
        setStatus("ok");
        setMessage(data.message || "Email verified successfully.");
        if (data.user) onVerified?.(data.user);
      })
      .catch((err) => {
        if (!active) return;
        setStatus("err");
        setMessage(getErrorMessage(err));
      });

    return () => {
      active = false;
    };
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
            Verification failed
          </h1>
          <div className="error-box">{message}</div>
          <p className="muted">
            {user
              ? "You can request a fresh verification link from your Vault or Profile."
              : "Log in to your account to request a new verification link."}
          </p>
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
