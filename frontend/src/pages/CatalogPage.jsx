import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { apiRequest, getCoverUrl } from "../api/client";
import useCartStore from "../store/cartStore";
import Pagination from "../components/Pagination";

const CATEGORIES = ["Fiction", "Non-Fiction", "Academic", "Comics"];
const FORMATS = ["Hardcover", "Paperback", "E-Book"];

function CatalogPage() {
  const [books, setBooks] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalItems: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [format, setFormat] = useState("");
  const [availability, setAvailability] = useState("all");
  const [page, setPage] = useState(1);

  const addItem = useCartStore((state) => state.addItem);

  const fetchBooks = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        availability,
      });
      if (search.trim()) params.set("search", search.trim());
      if (category) params.set("category", category);
      if (format) params.set("format", format);

      const data = await apiRequest(`/books?${params.toString()}`);
      setBooks(data.books);
      setPagination(data.pagination);
    } catch (err) {
      toast.error(err.message || "Failed to load books");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchBooks, 250);
    return () => clearTimeout(timer);
  }, [search, category, format, availability, page]);

  const handleFilterChange = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearch("");
    setCategory("");
    setFormat("");
    setAvailability("all");
    setPage(1);
  };

  const handleQuickAdd = async (book) => {
    try {
      await addItem(book, book.formats[0], 1);
      toast.success(`Added "${book.title}" (${book.formats[0]}) to cart`);
    } catch (err) {
      toast.error(err.message || "Could not add to cart");
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Book Catalog</h2>
        <span className="muted">Flat rental fee: $5 per book (14-day rental)</span>
      </div>

      <div className="card filters-bar">
        <input
          type="text"
          placeholder="Search by title, author, or description..."
          value={search}
          onChange={handleFilterChange(setSearch)}
        />

        <select value={category} onChange={handleFilterChange(setCategory)}>
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select value={format} onChange={handleFilterChange(setFormat)}>
          <option value="">All Formats</option>
          {FORMATS.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>

        <select value={availability} onChange={handleFilterChange(setAvailability)}>
          <option value="all">All Books</option>
          <option value="available">Available Only</option>
        </select>

        <button type="button" className="btn btn-secondary" onClick={handleResetFilters}>
          Reset
        </button>
      </div>

      {loading ? (
        <p className="muted">Loading books...</p>
      ) : books.length === 0 ? (
        <div className="card">
          <p className="muted">No books match your search or filters.</p>
        </div>
      ) : (
        <>
          <div className="book-grid">
            {books.map((book) => (
              <div key={book._id} className="card book-card">
                <Link to={`/books/${book._id}`}>
                  <img
                    src={getCoverUrl(book.coverImageId)}
                    alt={book.title}
                    className="book-cover"
                  />
                </Link>

                <Link to={`/books/${book._id}`} className="book-title">
                  {book.title}
                </Link>
                <p className="muted">by {book.author}</p>

                <div>
                  <span className="badge">{book.category}</span>
                  <span
                    className={`badge ${book.availableCopies > 0 ? "badge-green" : "badge-red"}`}
                  >
                    {book.availableCopies > 0
                      ? `${book.availableCopies} available`
                      : "Out of stock"}
                  </span>
                </div>

                <p className="muted">Formats: {book.formats.join(", ")}</p>

                <div style={{ marginTop: "auto", display: "flex", gap: "8px", paddingTop: "6px" }}>
                  <Link to={`/books/${book._id}`} className="btn btn-secondary btn-sm">
                    Details
                  </Link>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={book.availableCopies < 1}
                    onClick={() => handleQuickAdd(book)}
                  >
                    Add to Cart
                  </button>
                </div>
              </div>
            ))}
          </div>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}

export default CatalogPage;
