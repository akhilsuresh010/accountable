// Money, dates and other display formats (spec 3.2).
import { differenceInCalendarDays, format, parseISO } from 'date-fns';

const whole = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});
const withCents = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
});

/** `$48,500`, with cents only when there are some. */
export function money(cents: number): string {
  return cents % 100 === 0 ? whole.format(cents / 100) : withCents.format(cents / 100);
}

/** `$1.6M`, `$905K`: only for chart axes and chart labels. */
export function shortMoney(cents: number): string {
  const dollars = cents / 100;
  const trim = (n: number) => String(Number(n.toFixed(1)));
  if (Math.abs(dollars) >= 1_000_000) return `$${trim(dollars / 1_000_000)}M`;
  if (Math.abs(dollars) >= 1_000) return `$${trim(dollars / 1_000)}K`;
  return `$${Math.round(dollars)}`;
}

/** What someone typed into a value field, in cents. Empty is null, nonsense is NaN. */
export function parseMoney(text: string): number | null {
  const cleaned = text.replace(/[$,\s]/g, '');
  if (cleaned === '') return null;
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return Number.NaN;
  return Math.round(Number(cleaned) * 100);
}

export const percent = (n: number) => `${n}%`;

const toDate = (value: string) => parseISO(value.length === 10 ? `${value}T00:00:00` : value);

/** `12 Mar 2026` */
export function formatDate(value: string | null | undefined): string {
  return value ? format(toDate(value), 'd MMM yyyy') : '';
}

/** `12 Mar` */
export function shortDate(value: string | null | undefined): string {
  return value ? format(toDate(value), 'd MMM') : '';
}

/** `Tuesday, 1 December 2026` */
export function longDate(value: string): string {
  return format(toDate(value), 'EEEE, d MMMM yyyy');
}

export function timeOfDay(value: string): string {
  return format(toDate(value), 'HH:mm');
}

export function daysBetween(from: string, to: string): number {
  return differenceInCalendarDays(toDate(to), toDate(from));
}

/** "Today", "Yesterday", or the date. */
export function dayHeading(value: string, today: string): string {
  const diff = daysBetween(value, today);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return formatDate(value);
}

/** "3 days overdue", "1 day overdue" */
export function overdueText(followUp: string, today: string): string {
  const days = daysBetween(followUp, today);
  return `${days} ${days === 1 ? 'day' : 'days'} overdue`;
}

/** How a follow-up reads on a pill: overdue, "Today", or its date. */
export function dueLabel(followUp: string, today: string): string {
  const days = daysBetween(followUp, today);
  if (days > 0) return overdueText(followUp, today);
  if (days === 0) return 'Today';
  return shortDate(followUp);
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}
