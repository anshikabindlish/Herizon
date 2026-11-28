const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2027-01-15" → "Jan 15, 2027" (parsed as a calendar date, no timezone shift). Unknown → as-is. */
export function formatDate(iso: string | undefined | null): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  if (!m) return iso || '[date]';
  return `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`;
}

/** "https://www.example.com/x" → "example.com" */
export function sourceHost(url: string): string {
  const m = /^https?:\/\/(?:www\.)?([^/]+)/i.exec(url);
  return m ? m[1] : url;
}
