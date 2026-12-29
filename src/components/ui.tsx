import Link from "next/link";
import type { ReactNode } from "react";
import { DateRangePicker } from "@/components/date-range-picker";
import { monthLabel, num, planLabel } from "@/lib/format";
import type { DateRange } from "@/lib/range";
import type { Plan } from "@/lib/types";

export function PageHeader({ title, note, children }: { title: ReactNode; note?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-[26px] leading-tight font-bold tracking-tight text-ink">{title}</h1>
        {note ? <p className="mt-1 text-sm text-muted">{note}</p> : null}
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
    </header>
  );
}

/** A white card with a bold uppercase title, like the Rezide app. `action` sits on the right of the title. */
export function Card({ title, note, action, children, className = "" }: { title?: ReactNode; note?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`flex flex-col rounded-card border border-line bg-white p-6 ${className}`}>
      {title ? (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[13px] font-bold tracking-[0.04em] text-ink uppercase">{title}</h2>
            {note ? <p className="mt-1 text-xs text-muted">{note}</p> : null}
          </div>
          {action}
        </div>
      ) : null}
      <div className="flex flex-1 flex-col">{children}</div>
    </section>
  );
}

/** `stretch` makes a short row of tiles fill the full width instead of leaving space on the right. */
export function Tiles({ children, stretch = false }: { children: ReactNode; stretch?: boolean }) {
  return <div className={`grid ${stretch ? "grid-cols-[repeat(auto-fit,minmax(160px,1fr))]" : "grid-cols-[repeat(auto-fill,minmax(160px,1fr))]"} gap-3`}>{children}</div>;
}

/** One number. Every tile looks the same: label on top, value below, an optional short note. */
export function Tile({ value, label, note }: { value: ReactNode; label: ReactNode; note?: ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-white px-4 py-3.5">
      <div className="text-xs font-medium text-muted">{label}</div>
      <div className="mt-1.5 text-[24px] leading-none font-bold tracking-tight text-ink tabular-nums">{value}</div>
      {note ? <div className="mt-2 text-xs text-muted">{note}</div> : null}
    </div>
  );
}

const planStyles: Record<Plan, string> = {
  paid: "bg-ink text-white border-ink",
  free: "bg-white text-ink border-line",
  not_set: "bg-subtle text-muted border-subtle"
};

export function PlanTag({ plan, planName }: { plan: Plan; planName: string | null }) {
  return (
    <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${planStyles[plan]}`}>
      {planLabel(plan, planName)}
    </span>
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="inline-block rounded-full border border-line bg-subtle px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-ink">{children}</span>;
}

/** The date range as a rounded button that opens From and To (at most 1 year). Other values in `keep` are kept. */
export function DateRangeFilter({ basePath, range, keep = {} }: { basePath: string; range: DateRange; keep?: Record<string, string | undefined> }) {
  return (
    <DateRangePicker
      key={`${range.fromDate}|${range.toDate}`}
      basePath={basePath}
      label={range.label}
      fromDate={range.fromDate}
      toDate={range.toDate}
      today={range.today}
      keep={keep}
    />
  );
}

/** A note under the header when the picked dates had to be changed (e.g. longer than allowed). */
export function RangeNotice({ range }: { range: DateRange }) {
  return range.notice ? <p className="-mt-4 mb-6 text-sm text-muted">{range.notice}</p> : null;
}

/** One bar per month; the value sits at the end of each bar and the tooltip gives the split. */
export function MonthBars({ months }: { months: { month: string; total: number; manager?: number; agent?: number }[] }) {
  const max = Math.max(1, ...months.map(({ total }) => total));

  return (
    <div className="grid gap-1.5" role="list">
      {months.map(({ month, total, manager, agent }) => (
        <div
          key={month}
          role="listitem"
          title={`${monthLabel(month)}: ${total} new${manager === undefined || agent === undefined ? "" : ` (${manager} managers, ${agent} agents)`}`}
          className="grid grid-cols-[84px_1fr_44px] items-center gap-3 rounded-[6px] px-1 py-0.5 text-sm hover:bg-subtle"
        >
          <span className="text-xs text-muted">{monthLabel(month)}</span>
          <span className="h-2.5 rounded-full bg-subtle">
            <span className="block h-2.5 min-w-1 rounded-full bg-ink" style={{ width: `${(total / max) * 100}%` }} />
          </span>
          <span className="text-right font-semibold tabular-nums">{num(total)}</span>
        </div>
      ))}
    </div>
  );
}

export function ErrorPanel({ code, message, status }: { code: string; message: string; status: number }) {
  const loginUrl = process.env.REZIDE_LOGIN_URL;

  return (
    <div className="rounded-card border border-danger/20 bg-danger-bg p-5 text-sm text-danger" role="alert">
      <p className="font-semibold">
        {status === 401 ? "You are not logged in, or your login has expired." : status === 403 ? "You don't have access to this report." : status === 404 ? "Not found, or not visible to you." : "Could not load this report."}
      </p>
      <p className="mt-1">
        {message} <span className="text-danger">({code})</span>
      </p>
      {status === 401 && loginUrl ? (
        <a href={loginUrl} className="mt-3 inline-block font-semibold underline">
          Log in to Rezide
        </a>
      ) : null}
    </div>
  );
}

export function LoadingPanel() {
  return (
    <div className="grid gap-5" aria-busy="true" aria-label="Loading">
      <div className="h-9 w-48 animate-pulse rounded-full bg-subtle" />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((key) => (
          <div key={key} className="h-[118px] animate-pulse rounded-card border border-line bg-white" />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        {[0, 1].map((key) => (
          <div key={key} className="h-72 animate-pulse rounded-card border border-line bg-white" />
        ))}
      </div>
    </div>
  );
}

export function PageLinks({ basePath, page, totalPages, keep = {} }: { basePath: string; page: number; totalPages: number; keep?: Record<string, string | undefined> }) {
  if (totalPages <= 1) {
    return null;
  }

  const href = (target: number) =>
    `${basePath}?${new URLSearchParams(Object.entries({ ...keep, page: String(target) }).filter((entry): entry is [string, string] => Boolean(entry[1]))).toString()}`;
  const linkClass = "inline-flex h-9 items-center rounded-full border border-line bg-white px-4 font-medium transition-colors hover:border-ink/30";

  return (
    <nav className="mt-5 flex items-center justify-between text-sm" aria-label="Pages">
      <span className="text-muted">
        Page {page} of {totalPages}
      </span>
      <span className="flex gap-2">
        {page > 1 ? (
          <Link href={href(page - 1)} scroll={false} className={linkClass}>
            Previous
          </Link>
        ) : null}
        {page < totalPages ? (
          <Link href={href(page + 1)} scroll={false} className={linkClass}>
            Next
          </Link>
        ) : null}
      </span>
    </nav>
  );
}

export const tableClass = "w-full border-collapse text-sm";
export const thClass = "border-b border-line px-3 pb-3 text-left text-xs font-semibold tracking-wide text-muted uppercase whitespace-nowrap first:pl-0 last:pr-0";
export const thNumClass = `${thClass} text-right`;
export const tdClass = "border-b border-line px-3 py-3.5 whitespace-nowrap first:pl-0 last:pr-0";
export const tdNumClass = `${tdClass} text-right tabular-nums`;

const percentOf = (value: number, total: number): string => (total === 0 ? "0%" : `${Math.round((value / total) * 100)}%`);

/** A headline number for the top of a page: bold uppercase label, large value, optional short line. */
export function KpiCard({ label, value, note, badge }: { label: ReactNode; value: ReactNode; note?: ReactNode; badge?: ReactNode }) {
  return (
    <section className="flex flex-col rounded-card border border-line bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[13px] font-bold tracking-[0.04em] text-ink uppercase">{label}</h2>
        {badge ? <span className="rounded-full bg-ink px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap text-white">{badge}</span> : null}
      </div>
      <div className="mt-4 text-[32px] leading-none font-bold tracking-tight text-ink tabular-nums">{value}</div>
      {note ? <div className="mt-2.5 text-xs text-muted">{note}</div> : null}
    </section>
  );
}

/** Numbers in one box, split by thin lines. Reads as one group instead of separate cards. */
export function StatGroup({ items }: { items: { label: ReactNode; value: ReactNode; note?: ReactNode }[] }) {
  return (
    <div className="grid grid-cols-2 divide-line overflow-hidden rounded-xl border border-line md:grid-cols-[repeat(auto-fit,minmax(0,1fr))] md:divide-x">
      {items.map((item, index) => (
        <div key={index} className="border-line px-5 py-4 max-md:border-b max-md:odd:border-r">
          <div className="text-xs font-medium text-muted">{item.label}</div>
          <div className="mt-1.5 text-2xl leading-none font-bold tracking-tight text-ink tabular-nums">{item.value}</div>
          {item.note ? <div className="mt-2 text-xs text-muted">{item.note}</div> : null}
        </div>
      ))}
    </div>
  );
}

/** Rows of a label (with a short line under it) and a number, split by thin lines. */
export function StatList({ items }: { items: { label: ReactNode; value: ReactNode; note?: ReactNode }[] }) {
  return (
    <ul className="-my-3.5 divide-y divide-line">
      {items.map((item, index) => (
        <li key={index} className="flex items-center justify-between gap-4 py-3.5">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-ink">{item.label}</div>
            {item.note ? <div className="mt-0.5 text-xs text-muted">{item.note}</div> : null}
          </div>
          <div className="text-[22px] leading-none font-bold tracking-tight text-ink tabular-nums">{item.value}</div>
        </li>
      ))}
    </ul>
  );
}

/** Rows with a label, a bar for the share of `total`, the count and the percentage. */
export function BarList({ rows, total }: { rows: { label: ReactNode; value: number; note?: ReactNode }[]; total: number }) {
  return (
    <ul className="grid gap-4">
      {rows.map((row, index) => (
        <li key={index} title={`${num(row.value)} of ${num(total)} (${percentOf(row.value, total)})`}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="font-medium text-ink">
              {row.label}
              {row.note ? <span className="ml-2 text-xs font-normal text-muted">{row.note}</span> : null}
            </span>
            <span className="whitespace-nowrap tabular-nums">
              <span className="font-semibold text-ink">{num(row.value)}</span>
              <span className="ml-2 inline-block w-10 text-right text-xs text-muted">{percentOf(row.value, total)}</span>
            </span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-subtle">
            <div className="h-2 min-w-1 rounded-full bg-ink" style={{ width: `${total === 0 ? 0 : (row.value / total) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export { percentOf };

/**
 * A ring split by share, with the total in the middle and a legend that names every slice with its
 * count and share (so nothing depends on colour alone). Hovering a slice dims the others.
 */
export function DonutChart({ segments, total, totalLabel = "Total" }: { segments: { label: string; value: number; color: string; note?: string }[]; total: number; totalLabel?: string }) {
  const size = 200;
  const stroke = 32;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const shown = segments.filter(({ value }) => value > 0);
  // A thin white gap between slices (none when there is only one).
  const gap = shown.length > 1 ? 3 : 0;
  let offset = 0;

  return (
    <div className="flex flex-1 flex-wrap items-center justify-center gap-x-8 gap-y-6">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label={segments.map(({ label, value }) => `${label} ${num(value)}`).join(", ")}
          className="group -rotate-90"
        >
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--color-subtle)" strokeWidth={stroke} />
          {total > 0
            ? shown.map(({ label, value, color }) => {
                const length = (value / total) * circumference;
                const dash = Math.max(length - gap, 0.5);
                const circle = (
                  <circle
                    key={label}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke={color}
                    strokeWidth={stroke}
                    strokeDasharray={`${dash} ${circumference - dash}`}
                    strokeDashoffset={-offset}
                    className="cursor-default transition-opacity duration-150 group-hover:opacity-35 hover:opacity-100!"
                  >
                    <title>{`${label}: ${num(value)} (${percentOf(value, total)})`}</title>
                  </circle>
                );
                offset += length;
                return circle;
              })
            : null}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-sm text-muted">{totalLabel}</span>
          <span className="text-[32px] leading-tight font-bold tracking-tight text-ink tabular-nums">{num(total)}</span>
        </div>
      </div>
      <ul className="grid min-w-[230px] flex-1 gap-4">
        {segments.map(({ label, value, color, note }) => (
          <li key={label} className="flex items-center justify-between gap-4 text-sm whitespace-nowrap">
            <span className="flex items-center gap-2.5">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color }} aria-hidden="true" />
              <span className="text-ink">{label}</span>
              {note ? <span className="text-xs text-muted">{note}</span> : null}
            </span>
            <span className="tabular-nums">
              <span className="font-bold text-ink">{num(value)}</span>
              <span className="ml-2 inline-block w-9 text-right text-xs text-muted">{percentOf(value, total)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * One column per period. The highest and the latest values are labelled; hovering any column shows
 * its value. Columns have 4px rounded tops on a plain baseline.
 */
export function ColumnChart({ columns, valueLabel = "new" }: { columns: { key: string; label: string; sub?: string; fullLabel: string; value: number }[]; valueLabel?: string }) {
  const max = Math.max(1, ...columns.map(({ value }) => value));
  const highest = columns.reduce((best, column, index) => (column.value > (columns[best]?.value ?? -1) ? index : best), 0);
  const latest = columns.length - 1;

  return (
    <div className="flex flex-1 flex-col justify-end" role="img" aria-label={columns.map(({ fullLabel, value }) => `${fullLabel}: ${num(value)} ${valueLabel}`).join(", ")}>
      <div className="flex min-h-56 flex-1 items-end gap-1.5 border-b border-line pt-6 sm:gap-2.5">
        {columns.map(({ key, fullLabel, value }, index) => {
          const labelled = index === highest || index === latest;
          return (
            <div key={key} className="group relative flex h-full flex-1 items-end justify-center" title={`${fullLabel}: ${num(value)} ${valueLabel}`}>
              <div
                className="relative w-full max-w-10 rounded-t-[4px] bg-[#A0577D] transition-colors group-hover:bg-[#7E4263]"
                style={{ height: `${(value / max) * 100}%`, minHeight: value > 0 ? 3 : 0 }}
              >
                <span
                  className={`absolute bottom-full left-1/2 mb-1 -translate-x-1/2 text-xs font-semibold whitespace-nowrap text-ink tabular-nums transition-opacity ${labelled ? "" : "opacity-0 group-hover:opacity-100"}`}
                >
                  {num(value)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-1.5 sm:gap-2.5" aria-hidden="true">
        {columns.map(({ key, label, sub }) => (
          <span key={key} className="flex-1 text-center text-[11px] leading-tight whitespace-nowrap text-muted">
            {label}
            {sub ? <span className="block text-faint">{sub}</span> : null}
          </span>
        ))}
      </div>
    </div>
  );
}

/** In place of a section whose numbers are not recorded for the chosen platform. */
export function NotTracked({ children = "Rezide does not record web or app for this yet. Choose All platforms to see these numbers." }: { children?: ReactNode }) {
  return <p className="flex min-h-40 flex-1 items-center justify-center rounded-xl border border-dashed border-line bg-page px-6 py-8 text-center text-sm text-muted">{children}</p>;
}
