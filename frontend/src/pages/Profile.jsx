import { useEffect, useState } from "react";
import {
  changePassword,
  getErrorMessage,
  listCapsules,
  updateProfile,
} from "../api";

export default function Profile({ user, onUserUpdate, onLogout }) {
  const [name, setName] = useState(user.name);
  const [nameStatus, setNameStatus] = useState({ type: "", text: "" });
  const [savingName, setSavingName] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passStatus, setPassStatus] = useState({ type: "", text: "" });
  const [savingPass, setSavingPass] = useState(false);

  const [stats, setStats] = useState(null);

  useEffect(() => {
    setName(user.name);
  }, [user.name]);

  useEffect(() => {
    let active = true;
    Promise.all([
      listCapsules("mine"),
      listCapsules("sent"),
      listCapsules("received"),
    ])
      .then(([mine, sent, received]) => {
        if (!active) return;
        const all = [...mine, ...sent, ...received];
        setStats({
          mine: mine.length,
          sent: sent.length,
          received: received.length,
          sealed: all.filter((c) => c.isLocked).length,
        });
      })
      .catch(() => {
        if (active) setStats({ mine: 0, sent: 0, received: 0, sealed: 0 });
      });

    return () => {
      active = false;
    };
  }, []);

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

  const initial = (user.name?.trim()?.[0] || "?").toUpperCase();

  return (
    <div className="stack">
      <div className="glass-card stack">
        <div className="row">
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div className="avatar-circle avatar-lg" aria-hidden="true">
              {initial}
            </div>
            <div className="stack-sm">
              <span className="eyebrow">Profile</span>
              <h1 className="serif" style={{ fontSize: "2rem" }}>
                {user.name}
              </h1>
              <p className="muted" style={{ fontSize: "0.92rem" }}>
                {user.email}
                {user.createdAt
                  ? ` · Member since ${new Date(user.createdAt).toLocaleDateString()}`
                  : ""}
              </p>
            </div>
          </div>

          <button type="button" className="btn btn-danger btn-sm" onClick={onLogout}>
            Log out
          </button>
        </div>

        <div className="stats-grid">
          <div className="stat-box">
            <div className="stat-value">{stats ? stats.mine : "—"}</div>
            <div className="stat-label">My Capsules</div>
          </div>
          <div className="stat-box">
            <div className="stat-value">{stats ? stats.sent : "—"}</div>
            <div className="stat-label">Sent</div>
          </div>
          <div className="stat-box">
            <div className="stat-value">{stats ? stats.received : "—"}</div>
            <div className="stat-label">Received</div>
          </div>
          <div className="stat-box">
            <div className="stat-value">{stats ? stats.sealed : "—"}</div>
            <div className="stat-label">Currently Sealed</div>
          </div>
        </div>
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
              <label htmlFor="profile-email">Email</label>
              <input id="profile-email" type="email" value={user.email} disabled />
              <span className="hint">Email cannot be changed.</span>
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
