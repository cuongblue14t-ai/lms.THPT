export function LoadingState({ message = 'Đang tải dữ liệu...' }) {
  return (
    <div className="state-box" role="status">
      <div className="spinner" aria-hidden="true" />
      <p className="text-muted">{message}</p>
    </div>
  );
}

export function EmptyState({ message = 'Chưa có dữ liệu', actionLabel, onAction }) {
  return (
    <div className="state-box">
      <p className="text-muted">{message}</p>
      {actionLabel && onAction && (
        <button type="button" className="btn-primary" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ErrorState({ message = 'Không thể tải dữ liệu.', onRetry }) {
  return (
    <div className="state-box" role="alert">
      <p style={{ color: 'var(--color-danger)' }}>{message}</p>
      {onRetry && (
        <button type="button" className="btn-primary" onClick={onRetry}>
          Thử lại
        </button>
      )}
    </div>
  );
}
