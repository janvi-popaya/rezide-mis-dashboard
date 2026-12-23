// Date ranges picked as calendar days in India time. MIS limits activity and session reports to 92 days.

const istOffsetMs = 5.5 * 60 * 60 * 1000;
const dayMs = 24 * 60 * 60 * 1000;

export const maximumRangeDays = 92;
export const defaultRangeDays = 30;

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

  const span = Math.round((Date.parse(`${toDate}T00:00:00Z`) - Date.parse(`${fromDate}T00:00:00Z`)) / dayMs) + 1;

  if (span > maximumRangeDays) {
    fromDate = addDays(toDate, -(maximumRangeDays - 1));
    notice = `A range can be at most ${maximumRangeDays} days, so this shows the ${maximumRangeDays} days up to ${shortDay(toDate, true)}.`;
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
