function Pagination({ page, totalPages, totalItems, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null;

  const pages = [];
  for (let i = 1; i <= totalPages; i++) {
    pages.push(i);
  }

  return (
    <div className="pagination">
      <button
        type="button"
        className="btn btn-secondary"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        Prev
      </button>

      <div className="pagination-numbers">
        {pages.map((num) => (
          <button
            key={num}
            type="button"
            className={`btn ${num === page ? "btn-primary" : "btn-secondary"}`}
            onClick={() => onPageChange(num)}
          >
            {num}
          </button>
        ))}
      </div>

      <button
        type="button"
        className="btn btn-secondary"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Next
      </button>

      {typeof totalItems === "number" && (
        <span className="pagination-info">
          Page {page} of {totalPages} ({totalItems} total)
        </span>
      )}
    </div>
  );
}

export default Pagination;
