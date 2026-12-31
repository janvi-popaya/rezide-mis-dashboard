"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { DateInputs } from "@/components/date-inputs";
import { CalendarIcon, ChevronDown } from "@/components/icons";
import { pillClass, useDismiss } from "@/components/pill-select";

/**
 * The chosen dates as one rounded button; it opens a small panel with a Range dropdown (Today, Last 7
 * days, last 1, 3, 6 or 12 months, or Custom range); From and To (any range from 1 Nov 2023 up to
 * today) appear only for Custom range. Apply reloads the page with ?from=…&to=…, keeping the values in `keep`.
 */
export function DateRangePicker({
  basePath,
  label,
  fromDate,
  toDate,
  today,
  keep = {}
}: {
  basePath: string;
  label: string;
  fromDate: string;
  toDate: string;
  today: string;
  keep?: Record<string, string | undefined>;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const ref = useDismiss(open, () => setOpen(false));

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Date range: ${label}`}
        disabled={pending}
        onClick={() => setOpen((wasOpen) => !wasOpen)}
        className={pillClass}
      >
        <CalendarIcon className="text-muted" />
        <span className="first-letter:uppercase">{label}</span>
        <ChevronDown className={`text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open ? (
        <form
          role="dialog"
          aria-label="Choose dates"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const query = new URLSearchParams(Object.entries(keep).filter((pair): pair is [string, string] => Boolean(pair[1])));
            query.set("from", String(data.get("from")));
            query.set("to", String(data.get("to")));
            setOpen(false);
            startTransition(() => router.push(`${basePath}?${query.toString()}`, { scroll: false }));
          }}
          className="absolute right-0 z-30 mt-2 w-[340px] rounded-xl border border-line bg-white p-4 shadow-[0_12px_32px_rgba(0,0,0,0.10)]"
        >
          <div className="grid grid-cols-2 gap-3">
            <DateInputs fromDate={fromDate} toDate={toDate} today={today} />
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="h-9 rounded-full px-4 text-sm font-medium text-muted hover:text-ink">
              Cancel
            </button>
            <button type="submit" className="h-9 rounded-full bg-ink px-5 text-sm font-medium text-white hover:bg-ink-soft">
              Apply
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
