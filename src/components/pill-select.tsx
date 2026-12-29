"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "@/components/icons";

/** The rounded filter button used across the page (dropdowns and the date range). */
export const pillClass =
  "inline-flex h-9 items-center gap-2 rounded-full border border-line bg-white pr-3 pl-4 text-sm font-medium text-ink transition-colors hover:border-ink/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-60 aria-expanded:border-ink/40";

/** Closes a popup on a click outside it or on Escape. */
export const useDismiss = (open: boolean, close: () => void) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointer = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) {
        close();
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  return ref;
};

/** A rounded dropdown with a check next to the chosen option, like the Rezide app's filters. */
export function PillSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled = false
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const listId = useId();
  const current = options.find((option) => option.value === value);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`${label}: ${current?.label ?? ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        disabled={disabled}
        onClick={() => setOpen((wasOpen) => !wasOpen)}
        className={pillClass}
      >
        {current?.label}
        <ChevronDown className={`text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open ? (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className="absolute right-0 z-30 mt-2 min-w-44 rounded-xl border border-line bg-white p-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.10)]"
        >
          {options.map((option) => {
            const selected = option.value === value;
            return (
              <li key={option.value} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    if (!selected) {
                      onChange(option.value);
                    }
                  }}
                  className={`flex w-full items-center justify-between gap-6 rounded-lg px-3 py-2 text-left text-sm text-ink ${selected ? "bg-subtle font-medium" : "hover:bg-subtle"}`}
                >
                  {option.label}
                  {selected ? <Check /> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
