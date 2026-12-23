export function formatCurrencyEtb(cents) {
  return new Intl.NumberFormat('en-ET', {
    style: 'currency',
    currency: 'ETB',
    maximumFractionDigits: 0,
  }).format(Number(cents || 0) / 100);
}

export function formatDateTime(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-ET', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export function formatDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-ET', {
    dateStyle: 'long',
  }).format(new Date(value));
}

export function normalizeApiBase(rawBase = '') {
  return String(rawBase).trim().replace(/\/+$/, '');
}
