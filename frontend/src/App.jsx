import { useCallback, useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { getMe } from "./api";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import CreateCapsule from "./pages/CreateCapsule";
import CapsuleDetail from "./pages/CapsuleDetail";
import Profile from "./pages/Profile";
import VerifyEmail from "./pages/VerifyEmail";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

function Protected({ user, checking, children }) {
  const location = useLocation();
  if (checking) return <div className="glass-card muted">Checking session...</div>;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return children;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(() => Boolean(localStorage.getItem("token")));

  useEffect(() => {
    if (!localStorage.getItem("token")) return;
    getMe()
      .then((u) => setUser(u))
      .catch(() => {
        localStorage.removeItem("token");
        setUser(null);
      })
      .finally(() => setChecking(false));
  }, []);

  const refreshUser = useCallback(() => {
    if (!localStorage.getItem("token")) return;
    getMe()
      .then((u) => setUser(u))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user || user.emailVerified) return;
    window.addEventListener("focus", refreshUser);
    return () => window.removeEventListener("focus", refreshUser);
  }, [user?.emailVerified, refreshUser]);

  function handleAuth(token, authedUser) {
    localStorage.setItem("token", token);
    setUser(authedUser);
  }

  function handleLogout() {
    localStorage.removeItem("token");
    setUser(null);
  }

  function handleVerified(verifiedUser) {
    setUser((prev) => (prev && prev.id === verifiedUser.id ? verifiedUser : prev));
  }

  return (
    <>
      <Navbar user={user} />
      <main className="container">
        <Routes>
          <Route path="/" element={<Home user={user} />} />
          <Route
            path="/login"
            element={user ? <Navigate to="/dashboard" replace /> : <Auth mode="login" onAuth={handleAuth} />}
          />
          <Route
            path="/register"
            element={user ? <Navigate to="/dashboard" replace /> : <Auth mode="register" onAuth={handleAuth} />}
          />
          <Route
            path="/dashboard"
            element={
              <Protected user={user} checking={checking}>
                <Dashboard user={user} onRefreshUser={refreshUser} />
              </Protected>
            }
          />
          <Route
            path="/create"
            element={
              <Protected user={user} checking={checking}>
                <CreateCapsule user={user} onRefreshUser={refreshUser} />
              </Protected>
            }
          />
          <Route
            path="/capsules/:id"
            element={
              <Protected user={user} checking={checking}>
                <CapsuleDetail />
              </Protected>
            }
          />
          <Route
            path="/profile"
            element={
              <Protected user={user} checking={checking}>
                <Profile user={user} onUserUpdate={setUser} onLogout={handleLogout} />
              </Protected>
            }
          />
          <Route
            path="/open/:token"
            element={
              <Protected user={user} checking={checking}>
                <CapsuleDetail publicView />
              </Protected>
            }
          />
          <Route
            path="/verify-email/:token"
            element={<VerifyEmail user={user} onVerified={handleVerified} />}
          />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route
            path="/reset-password/:token"
            element={<ResetPassword onResetDone={handleLogout} />}
          />
          <Route
            path="*"
            element={
              <div className="glass-card">
                <h1 className="serif">Page not found</h1>
              </div>
            }
          />
        </Routes>
      </main>
    </>
  );
}
