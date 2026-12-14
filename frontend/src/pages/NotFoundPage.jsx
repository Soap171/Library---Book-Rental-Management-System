import { Link } from "react-router-dom";

function NotFoundPage() {
  return (
    <div className="card form-card" style={{ textAlign: "center", padding: "32px 20px" }}>
      <h1 style={{ fontSize: "3rem", marginBottom: "8px", color: "#1d4ed8" }}>404</h1>
      <h2 style={{ marginBottom: "8px" }}>Page Not Found</h2>
      <p className="muted" style={{ marginBottom: "20px" }}>
        The page you are looking for doesn&apos;t exist or has been moved.
      </p>
      <Link to="/" className="btn btn-primary">
        Back to Catalog
      </Link>
    </div>
  );
}

export default NotFoundPage;
