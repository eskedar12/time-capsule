import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { getMe } from "./api";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import CreateCapsule from "./pages/CreateCapsule";
import CapsuleDetail from "./pages/CapsuleDetail";
import Profile from "./pages/Profile";

function Protected({ user, checking, children }) {
  if (checking) return <div className="glass-card muted">Checking session...</div>;
  if (!user) return <Navigate to="/login" replace />;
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

  function handleAuth(token, authedUser) {
    localStorage.setItem("token", token);
    setUser(authedUser);
  }

  function handleLogout() {
    localStorage.removeItem("token");
    setUser(null);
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
                <Dashboard />
              </Protected>
            }
          />
          <Route
            path="/create"
            element={
              <Protected user={user} checking={checking}>
                <CreateCapsule />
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
          <Route path="/open/:token" element={<CapsuleDetail publicView />} />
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
