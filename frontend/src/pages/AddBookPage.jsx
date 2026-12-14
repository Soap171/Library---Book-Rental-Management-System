import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { apiRequest } from "../api/client";
import useAuthStore from "../store/authStore";
import { validateBookForm } from "../utils/validators";

const CATEGORIES = ["Fiction", "Non-Fiction", "Academic", "Comics"];
const FORMATS = ["Hardcover", "Paperback", "E-Book"];

function AddBookPage() {
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    author: "",
    description: "",
    category: "Fiction",
    formats: ["Paperback"],
    availableCopies: "3",
  });
  const [coverFile, setCoverFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  if (!user || user.role !== "admin") {
    return (
      <div className="card">
        <h3>Admin Access Required</h3>
        <p className="muted" style={{ marginTop: "6px", marginBottom: "12px" }}>
          Only admin accounts can add new books to the catalog.
        </p>
        {!user && (
          <Link to="/login" className="btn btn-primary">
            Login
          </Link>
        )}
      </div>
    );
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const toggleFormat = (fmt) => {
    setForm((prev) => {
      const exists = prev.formats.includes(fmt);
      const nextFormats = exists
        ? prev.formats.filter((f) => f !== fmt)
        : [...prev.formats, fmt];
      return { ...prev, formats: nextFormats };
    });
    if (errors.formats) setErrors((prev) => ({ ...prev, formats: "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateBookForm({ ...form, coverFile });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("title", form.title.trim());
      fd.append("author", form.author.trim());
      fd.append("description", form.description.trim());
      fd.append("category", form.category);
      fd.append("formats", form.formats.join(","));
      fd.append("availableCopies", form.availableCopies);
      fd.append("cover", coverFile);

      const data = await apiRequest("/books", {
        method: "POST",
        body: fd,
      });

      toast.success(`"${data.book.title}" added to catalog`);
      navigate(`/books/${data.book._id}`);
    } catch (err) {
      toast.error(err.message || "Failed to add book");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card form-card">
      <h2 style={{ marginBottom: "16px" }}>Add New Book</h2>

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label>Title</label>
          <input
            type="text"
            name="title"
            value={form.title}
            onChange={handleChange}
            className={errors.title ? "input-error" : ""}
          />
          {errors.title && <span className="error-text">{errors.title}</span>}
        </div>

        <div className="form-group">
          <label>Author</label>
          <input
            type="text"
            name="author"
            value={form.author}
            onChange={handleChange}
            className={errors.author ? "input-error" : ""}
          />
          {errors.author && <span className="error-text">{errors.author}</span>}
        </div>

        <div className="form-group">
          <label>Description</label>
          <textarea
            rows="3"
            name="description"
            value={form.description}
            onChange={handleChange}
            className={errors.description ? "input-error" : ""}
          />
          {errors.description && <span className="error-text">{errors.description}</span>}
        </div>

        <div className="form-group">
          <label>Category</label>
          <select name="category" value={form.category} onChange={handleChange}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Available Formats</label>
          <div className="checkbox-row">
            {FORMATS.map((fmt) => (
              <label key={fmt} className="checkbox-label">
                <input
                  type="checkbox"
                  checked={form.formats.includes(fmt)}
                  onChange={() => toggleFormat(fmt)}
                />
                {fmt}
              </label>
            ))}
          </div>
          {errors.formats && <span className="error-text">{errors.formats}</span>}
        </div>

        <div className="form-group">
          <label>Available Copies</label>
          <input
            type="number"
            name="availableCopies"
            value={form.availableCopies}
            onChange={handleChange}
            className={errors.availableCopies ? "input-error" : ""}
          />
          {errors.availableCopies && <span className="error-text">{errors.availableCopies}</span>}
        </div>

        <div className="form-group">
          <label>Cover Image</label>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/svg+xml"
            onChange={(e) => {
              setCoverFile(e.target.files?.[0] || null);
              if (errors.coverFile) setErrors((prev) => ({ ...prev, coverFile: "" }));
            }}
          />
          {errors.coverFile && <span className="error-text">{errors.coverFile}</span>}
        </div>

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "Uploading..." : "Add Book"}
        </button>
      </form>
    </div>
  );
}

export default AddBookPage;
