export function PageTitle({ kicker, title, subtitle, action }) {
  return (
    <div className="list-page-head">
      <div>
        <span className="bf-eyebrow">{kicker}</span>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
