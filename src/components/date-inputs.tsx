"use client";

import { useState } from "react";
import { CalendarIcon } from "@/components/icons";
import { earliestDay, presetOf, rangePresets } from "@/lib/range";

// From and To boxes like a date input, but each opens our own calendar instead of the browser's, so
// only days from 1 Nov 2023 up to today are offered (the browser's calendar lists years such as 2022
// that have no data). Days are YYYY-MM-DD strings.

const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const weekDays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const pad = (value: number): string => String(value).padStart(2, "0");
const dayOf = (year: number, month: number, date: number): string => `${year}-${pad(month + 1)}-${pad(date)}`;
const monthKey = (year: number, month: number): number => year * 12 + month;
const monthKeyOf = (day: string): number => monthKey(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1);

const longDay = (day: string): string =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const navClass =
  "grid size-8 place-items-center rounded-full text-lg text-ink transition-colors hover:bg-page disabled:cursor-not-allowed disabled:text-line disabled:hover:bg-transparent";
const selectClass = "h-8 rounded-lg border border-line bg-white px-2 text-sm font-medium text-ink outline-none focus:border-ink";

type Field = "from" | "to";

/** One month of days; only days from `min` to `max` can be picked. The chosen range is shaded. */
function Calendar({ value, min, max, from, to, onPick }: { value: string; min: string; max: string; from: string; to: string; onPick: (day: string) => void }) {
  const firstKey = monthKeyOf(min);
  const lastKey = monthKeyOf(max);
  const [viewKey, setViewKey] = useState(() => Math.min(lastKey, Math.max(firstKey, monthKeyOf(value))));
  const show = (key: number) => setViewKey(Math.min(lastKey, Math.max(firstKey, key)));

  const year = Math.floor(viewKey / 12);
  const month = viewKey % 12;
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const leadingBlanks = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const firstYear = Math.floor(firstKey / 12);
  const years = Array.from({ length: Math.floor(lastKey / 12) - firstYear + 1 }, (_, index) => firstYear + index);

  return (
    <div className="grid gap-3 rounded-lg border border-line p-3">
      <div className="flex items-center justify-between gap-2">
        <button type="button" aria-label="Previous month" disabled={viewKey <= firstKey} onClick={() => show(viewKey - 1)} className={navClass}>
          ‹
        </button>
        <div className="flex gap-2">
          <select aria-label="Month" value={month} onChange={(event) => show(monthKey(year, Number(event.target.value)))} className={selectClass}>
            {monthNames.map((name, index) => {
              const key = monthKey(year, index);
              return (
                <option key={name} value={index} disabled={key < firstKey || key > lastKey}>
                  {name}
                </option>
              );
            })}
          </select>
          <select aria-label="Year" value={year} onChange={(event) => show(monthKey(Number(event.target.value), month))} className={selectClass}>
            {years.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
        <button type="button" aria-label="Next month" disabled={viewKey >= lastKey} onClick={() => show(viewKey + 1)} className={navClass}>
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 gap-y-1 text-center text-sm">
        {weekDays.map((name) => (
          <span key={name} className="pb-1 text-xs font-medium text-muted">
            {name}
          </span>
        ))}
        {Array.from({ length: leadingBlanks }, (_, index) => (
          <span key={`blank-${index}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, index) => {
          const day = dayOf(year, month, index + 1);
          const disabled = day < min || day > max;
          const chosen = day === value;
          const edge = day === from || day === to;
          const inside = day > from && day < to;
          return (
            <button
              key={day}
              type="button"
              disabled={disabled}
              aria-pressed={chosen}
              aria-label={longDay(day)}
              onClick={() => onPick(day)}
              className={`mx-auto grid size-9 place-items-center rounded-full transition-colors ${
                chosen
                  ? "bg-ink font-semibold text-white"
                  : edge
                    ? "bg-subtle font-semibold text-ink ring-1 ring-ink"
                    : inside
                      ? "bg-subtle text-ink"
                      : disabled
                        ? "cursor-not-allowed text-line"
                        : "text-ink hover:bg-page"
              }`}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** From and To boxes; clicking one opens its calendar below them. The days are sent as from and to. */
export function DateInputs({ fromDate, toDate, today }: { fromDate: string; toDate: string; today: string }) {
  const [from, setFrom] = useState(fromDate);
  const [to, setTo] = useState(toDate);
  const [open, setOpen] = useState<Field | null>(null);
  // "Custom range" stays chosen once picked, even if the days happen to match a preset.
  const [custom, setCustom] = useState(false);
  const presets = rangePresets(today);
  const preset = custom ? "custom" : (presetOf(from, to, today)?.key ?? "custom");

  const choosePreset = (key: string) => {
    const chosen = presets.find((option) => option.key === key);
    if (chosen === undefined) {
      setCustom(true);
      setOpen("from");
      return;
    }
    setCustom(false);
    setFrom(chosen.fromDate);
    setTo(chosen.toDate);
    setOpen(null);
  };

  const box = (field: Field, label: string, value: string) => (
    <div className="grid gap-1.5 text-xs font-medium text-muted">
      {label}
      <button
        type="button"
        aria-expanded={open === field}
        onClick={() => setOpen((current) => (current === field ? null : field))}
        className={`flex h-10 w-full items-center gap-2 rounded-lg border bg-white px-3 text-left text-sm text-ink transition-colors ${
          open === field ? "border-ink ring-1 ring-ink" : "border-line hover:border-muted"
        }`}
      >
        <CalendarIcon className="shrink-0 text-muted" />
        <span className="flex-1 whitespace-nowrap">{longDay(value)}</span>
      </button>
    </div>
  );

  return (
    <div className="col-span-2 grid gap-3">
      <input type="hidden" name="from" value={from} />
      <input type="hidden" name="to" value={to} />
      <label className="grid gap-1.5 text-xs font-medium text-muted">
        Range
        <select
          value={preset}
          onChange={(event) => choosePreset(event.target.value)}
          className="h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink outline-none transition-colors hover:border-muted focus:border-ink focus:ring-1 focus:ring-ink"
        >
          {presets.map((option) => (
            <option key={option.key} value={option.key}>
              {option.label}
            </option>
          ))}
          <option value="custom">Custom range</option>
        </select>
      </label>
      {preset !== "custom" ? (
        <p className="-mt-1 text-xs text-muted">
          {from === to ? longDay(from) : `${longDay(from)} – ${longDay(to)}`}
        </p>
      ) : null}
      {/* From and To are only offered for a custom range; a preset sets them itself. */}
      {preset === "custom" ? (
        <div className="grid grid-cols-2 gap-3">
          {box("from", "From", from)}
          {box("to", "To", to)}
        </div>
      ) : null}
      {preset !== "custom" ? null : open === "from" ? (
        <Calendar key="from" value={from} min={earliestDay} max={to} from={from} to={to} onPick={(day) => { setCustom(true); setFrom(day); setOpen(null); }} />
      ) : open === "to" ? (
        <Calendar key="to" value={to} min={from} max={today} from={from} to={to} onPick={(day) => { setCustom(true); setTo(day); setOpen(null); }} />
      ) : null}
    </div>
  );
}
