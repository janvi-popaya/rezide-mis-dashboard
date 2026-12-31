"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { SearchIcon } from "@/components/icons";

/**
 * A search field that reloads the page with ?<param>=… as you type (after a short pause), keeping
 * the values in `keep`. Clearing it shows everything again.
 */
export function SearchBox({
  basePath,
  param,
  value,
  keep = {},
  placeholder,
  label
}: {
  basePath: string;
  param: string;
  value: string;
  keep?: Record<string, string | undefined>;
  placeholder: string;
  label: string;
}) {
  const router = useRouter();
  const [text, setText] = useState(value);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const go = (next: string) => {
    clearTimeout(timer.current);
    const query = new URLSearchParams(Object.entries(keep).filter((pair): pair is [string, string] => Boolean(pair[1])));
    if (next.trim()) {
      query.set(param, next.trim());
    }
    const search = query.toString();
    startTransition(() => router.replace(`${basePath}${search ? `?${search}` : ""}`, { scroll: false }));
  };

  const change = (next: string) => {
    setText(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => go(next), 300);
  };

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        go(text);
      }}
      className="relative w-full sm:w-72"
    >
      <SearchIcon className={`pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 ${pending ? "animate-pulse text-ink" : "text-muted"}`} />
      <input
        type="search"
        aria-label={label}
        value={text}
        maxLength={100}
        placeholder={placeholder}
        onChange={(event) => change(event.target.value)}
        className="h-9 w-full rounded-full border border-line bg-white pr-9 pl-9 text-sm text-ink outline-none transition-colors placeholder:text-muted hover:border-muted focus:border-ink focus:ring-1 focus:ring-ink [&::-webkit-search-cancel-button]:hidden"
      />
      {text ? (
        <button type="button" aria-label="Clear search" onClick={() => { setText(""); go(""); }} className="absolute top-1/2 right-2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-page hover:text-ink">
          ×
        </button>
      ) : null}
    </form>
  );
}
