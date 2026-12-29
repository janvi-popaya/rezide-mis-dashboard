"use client";

import { useState } from "react";
import { earliestDay, earliestFromFor, latestToFor } from "@/lib/range";

const inputClass =
  "h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink outline-none focus:border-ink focus:ring-1 focus:ring-ink";

/**
 * From and To day pickers that allow at most 1 year: picking one limits the other, so a longer
 * range cannot be chosen (the browser also refuses to submit one that was typed in).
 */
export function DateInputs({ fromDate, toDate, today }: { fromDate: string; toDate: string; today: string }) {
  const [from, setFrom] = useState(fromDate);
  const [to, setTo] = useState(toDate);

  return (
    <>
      <label className="grid gap-1.5 text-xs font-medium text-muted">
        From
        <input
          type="date"
          name="from"
          value={from}
          min={to ? earliestFromFor(to) : earliestDay}
          max={to || today}
          required
          onChange={(event) => setFrom(event.target.value)}
          className={inputClass}
        />
      </label>
      <label className="grid gap-1.5 text-xs font-medium text-muted">
        To
        <input
          type="date"
          name="to"
          value={to}
          min={from > earliestDay ? from : earliestDay}
          max={from ? latestToFor(from, today) : today}
          required
          onChange={(event) => setTo(event.target.value)}
          className={inputClass}
        />
      </label>
    </>
  );
}
