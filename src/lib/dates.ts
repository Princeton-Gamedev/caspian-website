import type { ClubEvent } from '../data/types';

/** Parse "YYYY-MM-DD" as a local date (avoids the UTC off-by-one). */
export function parseISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function startOfToday(): Date {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}

export function splitEvents(all: ClubEvent[]) {
  const today = startOfToday().getTime();
  const upcoming: ClubEvent[] = [];
  const past: ClubEvent[] = [];
  for (const e of all) {
    const end = e.endDate ?? e.date;
    if (!end || parseISODate(end).getTime() >= today) upcoming.push(e);
    else past.push(e);
  }
  // Dated events first (soonest first), then TBA in file order.
  upcoming.sort((a, b) => {
    if (!a.date && !b.date) return 0;
    if (!a.date) return 1;
    if (!b.date) return -1;
    return parseISODate(a.date).getTime() - parseISODate(b.date).getTime();
  });
  past.sort((a, b) => parseISODate(b.date!).getTime() - parseISODate(a.date!).getTime());
  return { upcoming, past };
}

export function formatDateParts(iso: string | null) {
  if (!iso) return { day: '—', month: 'TBA', weekday: 'Date to be announced', year: '' };
  const d = parseISODate(iso);
  return {
    day: String(d.getDate()).padStart(2, '0'),
    month: d.toLocaleString('en-US', { month: 'short' }),
    weekday: d.toLocaleString('en-US', { weekday: 'long' }),
    year: String(d.getFullYear()),
  };
}

export function formatLongDate(iso: string): string {
  return parseISODate(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

/** Resolve a path in /public relative to the deployed base URL. */
export function asset(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return import.meta.env.BASE_URL + path.replace(/^\//, '');
}
