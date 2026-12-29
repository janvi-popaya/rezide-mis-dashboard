"use client";
// Shown inside a <Link>: a small spinner while the page it opens is loading, so a click is seen at once.
import { useLinkStatus } from "next/link";

export function LinkPending({ children }: { children: React.ReactNode }) {
  const { pending } = useLinkStatus();

  return (
    <span className="inline-flex items-center gap-1.5" aria-busy={pending || undefined}>
      {children}
      {pending ? (
        <span aria-hidden="true" className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : null}
    </span>
  );
}
