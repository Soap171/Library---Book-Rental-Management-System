import { Navigate } from "react-router-dom";
import useAuthStore from "../store/authStore";

export function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading } = useAuthStore();

  // wait for session check before redirecting on refresh
  if (loading) {
    return <p className="muted">Checking session...</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (adminOnly && user.role !== "admin") {
    return (
      <div className="card">
        <h3>403 - Access Denied</h3>
        <p className="muted" style={{ marginTop: "6px" }}>
          You do not have admin permission to view this page.
        </p>
      </div>
    );
  }

  return children;
}

export function GuestRoute({ children }) {
  const { user, loading } = useAuthStore();

  if (loading) {
    return <p className="muted">Checking session...</p>;
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return children;
}
