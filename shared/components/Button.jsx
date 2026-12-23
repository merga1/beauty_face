export function Button({
  variant = 'primary',
  size = 'md',
  full = false,
  loading = false,
  arrow = false,
  className = '',
  children,
  disabled,
  type = 'button',
  ...rest
}) {
  const classes = [
    'bf-btn',
    `bf-btn--${variant}`,
    size === 'sm' ? 'bf-btn--sm' : '',
    full ? 'bf-btn--full' : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <button type={type} className={classes} disabled={disabled || loading} {...rest}>
      {loading && <span className="bf-btn-spinner" aria-hidden="true" />}
      <span>{children}</span>
      {arrow && !loading && <span className="bf-btn-arrow" aria-hidden="true">→</span>}
    </button>
  );
}
