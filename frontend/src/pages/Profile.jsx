import { useEffect, useState } from "react";
import { changePassword, getErrorMessage, resendVerification, updateProfile } from "../api";

export default function Profile({ user, onUserUpdate, onLogout }) {
  const [name, setName] = useState(user.name);
  const [nameStatus, setNameStatus] = useState({ type: "", text: "" });
  const [savingName, setSavingName] = useState(false);

  const [verifyStatus, setVerifyStatus] = useState({ sending: false, type: "", text: "" });

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passStatus, setPassStatus] = useState({ type: "", text: "" });
  const [savingPass, setSavingPass] = useState(false);

  useEffect(() => {
    setName(user.name);
  }, [user.name]);

  async function handleNameSubmit(e) {
    e.preventDefault();
    setNameStatus({ type: "", text: "" });
    setSavingName(true);
    try {
      const updated = await updateProfile({ name });
      onUserUpdate(updated);
      setNameStatus({ type: "ok", text: "Name updated." });
    } catch (err) {
      setNameStatus({ type: "err", text: getErrorMessage(err) });
    } finally {
      setSavingName(false);
    }
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    setPassStatus({ type: "", text: "" });

    if (newPassword !== confirmPassword) {
      setPassStatus({ type: "err", text: "New passwords do not match." });
      return;
    }

    setSavingPass(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPassStatus({ type: "ok", text: "Password updated." });
    } catch (err) {
      setPassStatus({ type: "err", text: getErrorMessage(err) });
    } finally {
      setSavingPass(false);
    }
  }

  async function handleResend() {
    setVerifyStatus({ sending: true, type: "", text: "" });
    try {
      const data = await resendVerification();
      setVerifyStatus({ sending: false, type: "ok", text: data.message || "Verification email sent." });
    } catch (err) {
      setVerifyStatus({ sending: false, type: "err", text: getErrorMessage(err) });
    }
  }

  const initial = (user.name?.trim()?.[0] || "?").toUpperCase();

  return (
    <div className="stack">
      <div className="glass-card row">
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div className="avatar-circle avatar-lg" aria-hidden="true">
            {initial}
          </div>
          <div className="stack-sm">
            <span className="eyebrow">Profile</span>
            <h1 className="serif" style={{ fontSize: "2rem" }}>
              {user.name}
            </h1>
          </div>
        </div>

        <button type="button" className="btn btn-danger btn-sm" onClick={onLogout}>
          Log out
        </button>
      </div>

      <div className="two-col">
        <div className="glass-card stack">
          <div className="stack-sm">
            <span className="eyebrow">Account</span>
            <h2 className="serif" style={{ fontSize: "1.6rem" }}>
              Edit Name
            </h2>
          </div>

          {nameStatus.text && (
            <div className={nameStatus.type === "ok" ? "success-box" : "error-box"}>
              {nameStatus.text}
            </div>
          )}

          <form onSubmit={handleNameSubmit} className="stack">
            <div className="field">
              <label htmlFor="profile-name">Display Name</label>
              <input
                id="profile-name"
                type="text"
                required
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="field">
              <div className="field-head">
                <label htmlFor="profile-email">Email</label>
                <span className={`badge ${user.emailVerified ? "unlocked" : "locked"}`}>
                  <span className="badge-dot" />
                  {user.emailVerified ? "Verified" : "Unverified"}
                </span>
              </div>
              <input id="profile-email" type="email" value={user.email} disabled />
              {!user.emailVerified ? (
                <div className="stack-sm">
                  <span className="hint">
                    Verify your email to view capsules sent to you.
                  </span>
                  <div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={handleResend}
                      disabled={verifyStatus.sending}
                    >
                      {verifyStatus.sending ? "Sending..." : "Send verification email"}
                    </button>
                  </div>
                  {verifyStatus.text && (
                    <div className={verifyStatus.type === "ok" ? "success-box" : "error-box"}>
                      {verifyStatus.text}
                    </div>
                  )}
                </div>
              ) : (
                <span className="hint">Email cannot be changed.</span>
              )}
            </div>

            <div>
              <button
                type="submit"
                className="btn"
                disabled={savingName || name.trim() === user.name}
              >
                {savingName ? "Saving..." : "Save Name"}
              </button>
            </div>
          </form>
        </div>

        <div className="glass-card stack">
          <div className="stack-sm">
            <span className="eyebrow">Security</span>
            <h2 className="serif" style={{ fontSize: "1.6rem" }}>
              Change Password
            </h2>
          </div>

          {passStatus.text && (
            <div className={passStatus.type === "ok" ? "success-box" : "error-box"}>
              {passStatus.text}
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} className="stack">
            <div className="field">
              <label htmlFor="current-pass">Current Password</label>
              <input
                id="current-pass"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="new-pass">New Password</label>
              <input
                id="new-pass"
                type="password"
                required
                minLength={8}
                maxLength={72}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
              />
            </div>

            <div className="field">
              <label htmlFor="confirm-pass">Confirm New Password</label>
              <input
                id="confirm-pass"
                type="password"
                required
                minLength={8}
                maxLength={72}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>

            <div>
              <button type="submit" className="btn" disabled={savingPass}>
                {savingPass ? "Updating..." : "Update Password"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
