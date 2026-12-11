const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const dateTime = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export const formatPrice = (value) => currency.format(value ?? 0);

export const formatDate = (value) => (value ? dateTime.format(new Date(value)) : '—');

export const isPast = (value) => new Date(value).getTime() <= Date.now();

/** Human friendly "in 3 days" style label. */
export function relativeDay(value) {
  const diff = new Date(value).getTime() - Date.now();
  if (diff <= 0) return 'Started';
  const days = Math.floor(diff / 86400000);
  if (days >= 1) return `In ${days} day${days === 1 ? '' : 's'}`;
  const hours = Math.max(1, Math.floor(diff / 3600000));
  return `In ${hours} hour${hours === 1 ? '' : 's'}`;
}

/** Convert an ISO date to the value expected by <input type="datetime-local">. */
export function toLocalInput(value) {
  const d = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
