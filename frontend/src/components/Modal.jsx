import { useEffect, useId } from 'react';

/**
 * Centered dialog overlay so Create and Edit forms always open visibly in view.
 */
export default function Modal({ title, onClose, children }) {
  const titleId = useId();

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <section className="card modal-card" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="page-header modal-header">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="btn-outline" onClick={onClose}>
            Đóng
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
