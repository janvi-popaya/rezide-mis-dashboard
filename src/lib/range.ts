// Date ranges picked as calendar days in India time. Rezide data starts in November 2023, so any
// range from 1 Nov 2023 up to today can be picked (MIS allows the same).

const istOffsetMs = 5.5 * 60 * 60 * 1000;
const dayMs = 24 * 60 * 60 * 1000;

// Pages open on today; a longer range is picked when needed.
export const defaultRangeDays = 1;
/** The earliest day that can be picked: Rezide data starts in November 2023. */
export const earliestDay = "2023-11-01";

export interface DateRange {
  /** The picked days, as YYYY-MM-DD in India time (for the date inputs and links). */
  fromDate: string;
  toDate: string;
  /** Today in India time, the latest day that can be picked. */
  today: string;
  /** For titles, e.g. "1 Dec – 23 Dec 2026" or "today". */
  label: string;
  /** The preset the days match, e.g. "Last 7 days", or null for a custom range (for the date button). */
  presetLabel: string | null;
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

// The same day some months away; a day the month lacks becomes its last day, e.g. 31 May → 30 Apr.
const shiftMonths = (day: string, months: number): string => {
  const [year, month, date] = day.split("-").map(Number) as [number, number, number];
  const lastDate = new Date(Date.UTC(year, month - 1 + months + 1, 0)).getUTCDate();
  return dayText(Date.UTC(year, month - 1 + months, Math.min(date, lastDate)));
};

export interface RangePreset {
  key: string;
  label: string;
  fromDate: string;
  toDate: string;
}

/** The ready-made ranges in the date dropdown, each ending today (never before 1 Nov 2023). */
export const rangePresets = (today: string): RangePreset[] =>
  [
    { key: "today", label: "Today", fromDate: today },
    { key: "7d", label: "Last 7 days", fromDate: addDays(today, -6) },
    { key: "1m", label: "Last 1 month", fromDate: addDays(shiftMonths(today, -1), 1) },
    { key: "3m", label: "Last 3 months", fromDate: addDays(shiftMonths(today, -3), 1) },
    { key: "6m", label: "Last 6 months", fromDate: addDays(shiftMonths(today, -6), 1) },
    { key: "12m", label: "Last 12 months", fromDate: addDays(shiftMonths(today, -12), 1) }
  ].map((preset) => ({ ...preset, fromDate: preset.fromDate < earliestDay ? earliestDay : preset.fromDate, toDate: today }));

/** The preset these days match, if any. */
export const presetOf = (fromDate: string, toDate: string, today: string): RangePreset | undefined =>
  rangePresets(today).find((preset) => preset.fromDate === fromDate && preset.toDate === toDate);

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
    presetLabel: presetOf(fromDate, toDate, today)?.label ?? null,
    from: new Date(istMidnightOf(fromDate)).toISOString(),
    to: new Date(Math.min(istMidnightOf(toDate) + dayMs, now)).toISOString(),
    days,
    notice
  };
};

// From the first day of the month 11 months ago (India time) until now: 12 calendar months,
// for the new registered firms chart.
export const lastTwelveMonths = (now: number): { from: string; to: string } => {
  const local = new Date(now + istOffsetMs);
  const firstOfMonth = Date.UTC(local.getUTCFullYear(), local.getUTCMonth() - 11, 1) - istOffsetMs;

  return { from: new Date(firstOfMonth).toISOString(), to: new Date(now).toISOString() };
};

// The time of the current request. Call it only after `await connection()`, so it is read once per
// request and never baked into a prerendered page.
export const requestTime = (): number => Date.now();
