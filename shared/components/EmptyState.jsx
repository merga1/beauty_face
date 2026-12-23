export function EmptyState({ icon = '♡', title, description, action, className = '' }) {
  return (
    <div className={`bf-empty ${className}`.trim()}>
      <span className="bf-empty-icon" aria-hidden="true">{icon}</span>
      {title && <h3>{title}</h3>}
      {description && <p>{description}</p>}
      {action}
    </div>
  );
}
