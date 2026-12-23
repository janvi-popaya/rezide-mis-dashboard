import Link from "next/link";
import type { ReactNode } from "react";
import Form from "next/form";
import { monthLabel, num, planLabel } from "@/lib/format";
import type { DateRange } from "@/lib/range";
import type { Plan } from "@/lib/types";

export function PageHeader({ title, note, children }: { title: ReactNode; note?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
        {note ? <p className="mt-1 text-sm text-muted">{note}</p> : null}
      </div>
      {children}
    </header>
  );
}

export function Card({ title, note, children, className = "" }: { title?: ReactNode; note?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-card border border-line bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] ${className}`}>
      {title ? <h2 className="text-sm font-semibold tracking-tight text-ink">{title}</h2> : null}
      {note ? <p className="mt-1 mb-5 text-xs text-muted">{note}</p> : title ? <div className="mb-5" /> : null}
      {children}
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
    <div className="rounded-control border border-line bg-white px-4 py-3.5">
      <div className="text-xs font-medium text-muted">{label}</div>
      <div className="mt-1.5 text-[26px] leading-none font-semibold tracking-tight text-ink tabular-nums">{value}</div>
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
    <span className={`inline-block rounded-chip border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${planStyles[plan]}`}>
      {planLabel(plan, planName)}
    </span>
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="inline-block rounded-chip border border-line bg-subtle px-2 py-0.5 text-xs font-medium whitespace-nowrap text-ink">{children}</span>;
}

/** Range tabs as plain links, so they work without JavaScript and keep the other URL params. */
/** From and To day pickers. Submitting reloads the page with ?from=…&to=… (other values in `keep` are kept). */
export function DateRangeFilter({ basePath, range, keep = {} }: { basePath: string; range: DateRange; keep?: Record<string, string | undefined> }) {
  const inputClass =
    "rounded-control border border-line bg-white px-2.5 py-1.5 text-sm text-ink outline-none focus:border-ink focus:ring-1 focus:ring-ink";

  return (
    <Form action={basePath} className="flex flex-wrap items-end gap-2" aria-label="Date range">
      {Object.entries(keep).map(([name, value]) => (value ? <input key={name} type="hidden" name={name} value={value} /> : null))}
      <label className="grid gap-1 text-xs font-medium text-muted">
        From
        <input type="date" name="from" defaultValue={range.fromDate} max={range.today} required className={inputClass} />
      </label>
      <label className="grid gap-1 text-xs font-medium text-muted">
        To
        <input type="date" name="to" defaultValue={range.toDate} max={range.today} required className={inputClass} />
      </label>
      <button type="submit" className="rounded-control bg-ink px-4 py-1.5 text-sm font-medium text-white hover:bg-ink-soft">
        Apply
      </button>
    </Form>
  );
}

/** A note under the header when the picked dates had to be changed (e.g. longer than allowed). */
export function RangeNotice({ range }: { range: DateRange }) {
  return range.notice ? <p className="-mt-3 mb-5 text-sm text-muted">{range.notice}</p> : null;
}

/** One bar per month; the value sits at the end of each bar and the tooltip gives the split. */
export function MonthBars({ months }: { months: { month: string; total: number; manager: number; agent: number }[] }) {
  const max = Math.max(1, ...months.map(({ total }) => total));

  return (
    <div className="grid gap-1.5" role="list">
      {months.map(({ month, total, manager, agent }) => (
        <div
          key={month}
          role="listitem"
          title={`${monthLabel(month)}: ${total} new (${manager} managers, ${agent} agents)`}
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
    <div className="grid gap-4" aria-busy="true" aria-label="Loading">
      {[0, 1, 2].map((key) => (
        <div key={key} className="h-36 animate-pulse rounded-card border border-line bg-white" />
      ))}
    </div>
  );
}

export function PageLinks({ basePath, page, totalPages, keep = {} }: { basePath: string; page: number; totalPages: number; keep?: Record<string, string | undefined> }) {
  if (totalPages <= 1) {
    return null;
  }

  const href = (target: number) =>
    `${basePath}?${new URLSearchParams(Object.entries({ ...keep, page: String(target) }).filter((entry): entry is [string, string] => Boolean(entry[1]))).toString()}`;

  return (
    <nav className="mt-4 flex items-center justify-between text-sm" aria-label="Pages">
      <span className="text-muted">
        Page {page} of {totalPages}
      </span>
      <span className="flex gap-2">
        {page > 1 ? (
          <Link href={href(page - 1)} className="rounded-control border border-line bg-white px-3 py-1.5 font-medium transition-colors hover:bg-subtle">
            Previous
          </Link>
        ) : null}
        {page < totalPages ? (
          <Link href={href(page + 1)} className="rounded-control border border-line bg-white px-3 py-1.5 font-medium transition-colors hover:bg-subtle">
            Next
          </Link>
        ) : null}
      </span>
    </nav>
  );
}

export const tableClass = "w-full border-collapse text-sm";
export const thClass = "border-b border-line bg-page px-3 py-2.5 text-left text-xs font-medium tracking-wide text-muted uppercase whitespace-nowrap";
export const thNumClass = `${thClass} text-right`;
export const tdClass = "border-b border-line px-3 py-3 whitespace-nowrap";
export const tdNumClass = `${tdClass} text-right tabular-nums`;

