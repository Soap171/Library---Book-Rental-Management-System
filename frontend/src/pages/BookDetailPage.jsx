import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import toast from "react-hot-toast";
import { apiRequest, getCoverUrl } from "../api/client";
import useCartStore from "../store/cartStore";

function BookDetailPage() {
  const { id } = useParams();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedFormat, setSelectedFormat] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");

  const addItem = useCartStore((state) => state.addItem);

  useEffect(() => {
    const loadBook = async () => {
      setLoading(true);
      try {
        const data = await apiRequest(`/books/${id}`);
        setBook(data.book);
        setSelectedFormat(data.book.formats[0] || "");
      } catch (err) {
        toast.error(err.message || "Book not found");
      } finally {
        setLoading(false);
      }
    };
    loadBook();
  }, [id]);

  const handleAddToCart = async (e) => {
    e.preventDefault();
    setError("");

    const qty = parseInt(quantity, 10);
    if (!selectedFormat) {
      setError("Please select a format");
      return;
    }
    if (Number.isNaN(qty) || qty < 1) {
      setError("Quantity must be at least 1");
      return;
    }
    if (qty > book.availableCopies) {
      setError(`Only ${book.availableCopies} copies are available`);
      return;
    }

    try {
      await addItem(book, selectedFormat, qty);
      toast.success(`Added ${qty} x "${book.title}" (${selectedFormat}) to cart`);
    } catch (err) {
      toast.error(err.message || "Failed to add to cart");
    }
  };

  if (loading) return <p className="muted">Loading book details...</p>;
  if (!book) {
    return (
      <div className="card">
        <p>Book not found.</p>
        <Link to="/" className="btn btn-secondary" style={{ marginTop: "12px" }}>
          Back to Catalog
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Link to="/" className="muted" style={{ display: "inline-block", marginBottom: "14px" }}>
        &larr; Back to Catalog
      </Link>

      <div className="card detail-grid">
        <img
          src={getCoverUrl(book.coverImageId)}
          alt={book.title}
          className="detail-cover"
        />

        <div>
          <h2>{book.title}</h2>
          <p className="muted" style={{ marginBottom: "10px" }}>
            by {book.author}
          </p>

          <div style={{ marginBottom: "14px" }}>
            <span className="badge">{book.category}</span>
            <span className={`badge ${book.availableCopies > 0 ? "badge-green" : "badge-red"}`}>
              {book.availableCopies > 0
                ? `${book.availableCopies} copies available`
                : "Out of stock"}
            </span>
          </div>

          <p style={{ marginBottom: "18px" }}>{book.description}</p>
          <p style={{ marginBottom: "18px" }}>
            <strong>Rental Fee:</strong> $5.00 per copy (14 days)
          </p>

          <form onSubmit={handleAddToCart} noValidate style={{ maxWidth: "300px" }}>
            <div className="form-group">
              <label>Format</label>
              <select
                value={selectedFormat}
                onChange={(e) => setSelectedFormat(e.target.value)}
                disabled={book.availableCopies < 1}
              >
                {book.formats.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Quantity</label>
              <input
                type="number"
                min="1"
                max={book.availableCopies || 1}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                disabled={book.availableCopies < 1}
              />
            </div>

            {error && <span className="error-text" style={{ marginBottom: "10px" }}>{error}</span>}

            <button
              type="submit"
              className="btn btn-primary"
              disabled={book.availableCopies < 1}
            >
              {book.availableCopies > 0 ? "Add to Rental Cart" : "Out of Stock"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default BookDetailPage;
