import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { apiRequest } from "../api/client";
import { validateResetPassword } from "../utils/validators";

function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState({ password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateResetPassword(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest(`/auth/reset-password/${token}`, {
        method: "POST",
        body: JSON.stringify({ password: form.password }),
      });
      toast.success(data.message || "Password reset successful!");
      navigate("/login");
    } catch (err) {
      toast.error(err.message || "Reset link is invalid or expired");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card form-card">
      <h2 style={{ marginBottom: "10px" }}>Reset Password</h2>
      <p className="muted" style={{ marginBottom: "16px" }}>
        Enter your new password below.
      </p>

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label>New Password</label>
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={handleChange}
            className={errors.password ? "input-error" : ""}
            placeholder="At least 6 characters"
          />
          {errors.password && <span className="error-text">{errors.password}</span>}
        </div>

        <div className="form-group">
          <label>Confirm New Password</label>
          <input
            type="password"
            name="confirmPassword"
            value={form.confirmPassword}
            onChange={handleChange}
            className={errors.confirmPassword ? "input-error" : ""}
            placeholder="Re-enter new password"
          />
          {errors.confirmPassword && <span className="error-text">{errors.confirmPassword}</span>}
        </div>

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "Updating..." : "Reset Password"}
        </button>
      </form>

      <p className="muted" style={{ marginTop: "14px" }}>
        <Link to="/login">Back to Login</Link>
      </p>
    </div>
  );
}

export default ResetPasswordPage;
