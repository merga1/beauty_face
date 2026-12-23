import { AnimatedNumber } from '@shared/components';

export function MetricCard({ label, value, note, accent = '', delay = 0 }) {
  return (
    <article
      className={`metric-card ${accent}`}
      style={{ '--stagger-delay': `${delay}ms` }}
    >
      <span className="metric-label">{label}</span>
      <strong className="metric-value">
        <AnimatedNumber value={value} />
      </strong>
      <small className="metric-note">{note}</small>
    </article>
  );
}
