/** Formats whole dollars: 12000 → "$12,000", -6000 → "−$6,000". Avoids Intl for Hermes safety. */
export function formatMoney(n: number, opts: { sign?: boolean } = {}): string {
  const r = Math.round(n);
  const digits = String(Math.abs(r)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const sign = r < 0 ? '−' : opts.sign && r > 0 ? '+' : '';
  return `${sign}$${digits}`;
}

/** 6 → "6 months", 1 → "1 month", 6.5 → "6.5 months" */
export function formatMonths(m: number): string {
  if (!Number.isFinite(m)) return 'no end date';
  const v = Math.round(m * 10) / 10;
  return `${v} ${v === 1 ? 'month' : 'months'}`;
}
