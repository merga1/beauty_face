const TONE_MAP = {
  published: 'success',
  active: 'success',
  verified: 'success',
  paid: 'success',
  success: 'success',
  delivered: 'success',
  completed: 'success',
  resolved: 'success',
  pending: 'warning',
  payment_pending: 'warning',
  pilot_waitlist: 'warning',
  requested: 'warning',
  draft: 'warning',
  initializing: 'warning',
  in_review: 'warning',
  new: 'info',
  preparing: 'info',
  dispatched: 'info',
  scheduled: 'info',
  rejected: 'danger',
  suspended: 'danger',
  cancelled: 'danger',
  payment_failed: 'danger',
  failed: 'danger',
  archived: 'danger',
  escalated: 'danger',
};

export function StatusPill({ status, children, tone }) {
  const raw = status ?? children ?? 'unknown';
  const normalized = String(raw).toLowerCase();
  const resolvedTone = tone || TONE_MAP[normalized] || 'neutral';
  const label = String(children ?? raw).replaceAll('_', ' ');
  return (
    <span className={`bf-pill ${resolvedTone !== 'neutral' ? `bf-pill--${resolvedTone}` : ''}`}>
      {label}
    </span>
  );
}
