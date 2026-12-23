import { useEffect } from 'react';

export function Modal({
  children,
  onClose,
  eyebrow,
  title,
  size = 'md',
  drawer = false,
  labelledBy,
  className = '',
  hideHeader = false,
}) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const dialogClasses = [
    'bf-dialog',
    drawer ? 'bf-dialog--drawer' : '',
    size === 'wide' ? 'bf-dialog--wide' : '',
    size === 'small' ? 'bf-dialog--small' : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <div
      className={`bf-overlay ${drawer ? 'bf-overlay--drawer' : ''}`}
      onMouseDown={(event) => event.target === event.currentTarget && onClose?.()}
    >
      <section className={dialogClasses} role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
        {!hideHeader && (eyebrow || title) && (
          <header className="bf-dialog-head">
            <div>
              {eyebrow && <span className="bf-eyebrow">{eyebrow}</span>}
              {title && <h2 id={labelledBy}>{title}</h2>}
            </div>
            {onClose && (
              <button type="button" className="bf-btn bf-btn--icon" onClick={onClose} aria-label="Close">
                ×
              </button>
            )}
          </header>
        )}
        {children}
      </section>
    </div>
  );
}
