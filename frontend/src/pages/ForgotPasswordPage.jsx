import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { apiRequest } from "../api/client";
import { validateForgotPassword } from "../utils/validators";

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateForgotPassword({ email });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setResult(data);
      toast.success("Password reset instructions sent!");
    } catch (err) {
      toast.error(err.message || "Could not send reset email");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card form-card">
      <h2 style={{ marginBottom: "10px" }}>Forgot Password</h2>
      <p className="muted" style={{ marginBottom: "16px" }}>
        Enter your registered email and we&apos;ll send you a link to reset your password.
      </p>

      {result && (
        <div className="notice-box">
          <div>{result.message}</div>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label>Email</label>
          <input
            type="email"
            name="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors({});
            }}
            className={errors.email ? "input-error" : ""}
            placeholder="you@example.com"
          />
          {errors.email && <span className="error-text">{errors.email}</span>}
        </div>

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "Sending..." : "Send Reset Link"}
        </button>
      </form>

      <p className="muted" style={{ marginTop: "14px" }}>
        Remembered your password? <Link to="/login">Back to Login</Link>
      </p>
    </div>
  );
}

export default ForgotPasswordPage;
