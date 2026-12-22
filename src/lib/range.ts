// Date ranges in India time. MIS limits activity reports to 92 days, so the longest preset is 90 days.

const istOffsetMs = 5.5 * 60 * 60 * 1000;
const dayMs = 24 * 60 * 60 * 1000;

export const rangePresets = [
  { key: "today", label: "Today", days: 1 },
  { key: "7d", label: "7 days", days: 7 },
  { key: "30d", label: "30 days", days: 30 },
  { key: "60d", label: "60 days", days: 60 },
  { key: "90d", label: "90 days", days: 90 }
] as const;

export type RangeKey = (typeof rangePresets)[number]["key"];

export const defaultRange: RangeKey = "30d";

export interface DateRange {
  key: RangeKey;
  label: string;
  from: string;
  to: string;
}

// Midnight in India for the day holding `at`, as a UTC instant.
const istMidnight = (at: number): number => Math.floor((at + istOffsetMs) / dayMs) * dayMs - istOffsetMs;

export const resolveRange = (key: string | undefined, now: number): DateRange => {
  const preset = rangePresets.find((item) => item.key === key) ?? rangePresets.find((item) => item.key === defaultRange)!;
  const from = istMidnight(now) - (preset.days - 1) * dayMs;

  return {
    key: preset.key,
    label: preset.key === "today" ? "today" : `the last ${preset.label}`,
    from: new Date(from).toISOString(),
    to: new Date(now).toISOString()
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
