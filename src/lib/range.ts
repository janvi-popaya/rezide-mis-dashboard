// Date ranges picked as calendar days in India time. A range can be at most 1 year (MIS allows up
// to 366 days, so a year that includes 29 Feb still fits).

const istOffsetMs = 5.5 * 60 * 60 * 1000;
const dayMs = 24 * 60 * 60 * 1000;

export const maximumRangeDays = 366;
export const defaultRangeDays = 30;
/** The earliest day that can be picked. Reports start from 2025; 2022–2024 are not offered. */
export const earliestDay = "2025-01-01";

export interface DateRange {
  /** The picked days, as YYYY-MM-DD in India time (for the date inputs and links). */
  fromDate: string;
  toDate: string;
  /** Today in India time, the latest day that can be picked. */
  today: string;
  /** For titles, e.g. "1 Dec – 23 Dec 2026" or "today". */
  label: string;
  /** Instants sent to MIS: midnight of the first day until the end of the last day (or now). */
  from: string;
  to: string;
  /** Every day of the range, oldest first. */
  days: string[];
  /** Set when the picked dates had to be changed. */
  notice: string | null;
}

const dayText = (at: number): string => new Date(at).toISOString().slice(0, 10);
// Midnight in India of a YYYY-MM-DD day, as a UTC instant.
const istMidnightOf = (day: string): number => Date.parse(`${day}T00:00:00Z`) - istOffsetMs;
const istToday = (now: number): string => dayText(now + istOffsetMs);

const parseDay = (value: string | undefined): string | null =>
  value !== undefined && /^\d{4}-\d{2}-\d{2}$/u.test(value) && dayText(Date.parse(`${value}T00:00:00Z`)) === value
    ? value
    : null;

const addDays = (day: string, count: number): string => dayText(Date.parse(`${day}T00:00:00Z`) + count * dayMs);

// The same day one year away; 29 Feb becomes 28 Feb in a year without it.
const shiftYear = (day: string, years: number): string => {
  const [year, month, date] = day.split("-").map(Number) as [number, number, number];
  const target = Date.UTC(year + years, month - 1, 1);
  const lastDate = new Date(Date.UTC(year + years, month, 0)).getUTCDate();
  return dayText(target + (Math.min(date, lastDate) - 1) * dayMs);
};

/** The earliest From allowed for a To day: 1 year back, e.g. 28 Dec 2026 → 29 Dec 2025. */
export const earliestFromFor = (toDate: string): string => {
  const start = addDays(shiftYear(toDate, -1), 1);
  return start > earliestDay ? start : earliestDay;
};

/** The latest To allowed for a From day: 1 year on, but not after today. */
export const latestToFor = (fromDate: string, today: string): string => {
  const end = addDays(shiftYear(fromDate, 1), -1);
  return end < today ? end : today;
};

const shortDay = (day: string, withYear: boolean): string =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
    timeZone: "UTC"
  });

export const resolveRange = (input: { from?: string; to?: string }, now: number): DateRange => {
  const today = istToday(now);
  let toDate = parseDay(input.to) ?? today;
  let fromDate = parseDay(input.from) ?? addDays(toDate, -(defaultRangeDays - 1));
  let notice: string | null = null;

  if (toDate > today) {
    toDate = today;
  }

  if (fromDate > toDate) {
    [fromDate, toDate] = [toDate, fromDate];
  }

  // Before the first day that can be picked: start at that day instead.
  if (toDate < earliestDay) {
    toDate = earliestDay;
  }
  if (fromDate < earliestDay) {
    fromDate = earliestDay;
    notice = `Reports start from ${shortDay(earliestDay, true)}.`;
  }

  // Typed into the address bar past the pickers' limit: show the year up to the To day.
  if (fromDate < earliestFromFor(toDate)) {
    fromDate = earliestFromFor(toDate);
    notice = `A range can be at most 1 year, so this shows ${shortDay(fromDate, true)} – ${shortDay(toDate, true)}.`;
  }

  const days: string[] = [];
  for (let day = fromDate; day <= toDate; day = addDays(day, 1)) {
    days.push(day);
  }

  const sameYear = fromDate.slice(0, 4) === toDate.slice(0, 4);
  const label =
    fromDate === toDate
      ? fromDate === today
        ? "today"
        : shortDay(fromDate, true)
      : `${shortDay(fromDate, !sameYear)} – ${shortDay(toDate, true)}`;

  return {
    fromDate,
    toDate,
    today,
    label,
    from: new Date(istMidnightOf(fromDate)).toISOString(),
    to: new Date(Math.min(istMidnightOf(toDate) + dayMs, now)).toISOString(),
    days,
    notice
  };
};

// From the first day of the month 11 months ago (India time) until now: 12 calendar months,
// always within the users summary's 366-day limit.
export const lastTwelveMonths = (now: number): { from: string; to: string } => {
  const local = new Date(now + istOffsetMs);
  const firstOfMonth = Date.UTC(local.getUTCFullYear(), local.getUTCMonth() - 11, 1) - istOffsetMs;

  return { from: new Date(firstOfMonth).toISOString(), to: new Date(now).toISOString() };
};

// The time of the current request. Call it only after `await connection()`, so it is read once per
// request and never baked into a prerendered page.
export const requestTime = (): number => Date.now();
