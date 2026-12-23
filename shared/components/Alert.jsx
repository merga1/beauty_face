const ICONS = {
  success: '✓',
  error: '!',
  info: 'ⓘ',
};

export function Alert({ variant = 'info', title, children, onDismiss, action, className = '', role }) {
  const resolvedRole = role || (variant === 'error' ? 'alert' : 'status');
  return (
    <div className={`bf-alert bf-alert--${variant} ${className}`.trim()} role={resolvedRole}>
      <span className="bf-alert-icon" aria-hidden="true">{ICONS[variant] || 'ⓘ'}</span>
      <div className="bf-alert-body">
        {title && <strong>{title}</strong>}
        <div>{children}</div>
      </div>
      {action}
      {onDismiss && (
        <button type="button" className="bf-alert-close" onClick={onDismiss} aria-label="Dismiss">
          ×
        </button>
      )}
    </div>
  );
}
