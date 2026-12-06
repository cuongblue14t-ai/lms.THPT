export default function Pagination({ meta, onPageChange }) {
  if (!meta) return null;
  const { page = 1, limit = 10, total = 0 } = meta;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="pagination-bar">
      <span className="text-muted">
        Trang {page} / {totalPages} (Tổng {total} bản ghi)
      </span>
      <div className="pagination-actions">
        <button
          type="button"
          className="btn-outline"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Trước
        </button>
        <button
          type="button"
          className="btn-outline"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Sau
        </button>
      </div>
    </div>
  );
}
