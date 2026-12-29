import Link from "next/link";
import { LinkPending } from "@/components/link-pending";
import { Tag } from "@/components/ui";
import { duration, nameOrDash, num } from "@/lib/format";
import type { ActivityEntry, ActivityKind } from "@/lib/types";

const timeZone = "Asia/Kolkata";

/** The filter buttons above the list, and the kinds each one asks MIS for. */
export const activityFilters: { key: string; label: string; kinds?: ActivityKind[] }[] = [
  { key: "all", label: "All" },
  { key: "pages", label: "Pages", kinds: ["page_viewed"] },
  { key: "actions", label: "Actions", kinds: ["action", "step"] },
  { key: "leads", label: "Leads", kinds: ["lead_added", "lead_assigned"] },
  { key: "listings", label: "Listings", kinds: ["listing_added", "listing_status_changed"] },
  { key: "uploads", label: "Uploads & broadcasts", kinds: ["lead_upload", "broadcast_sent"] },
  { key: "logins", label: "Logins & sessions", kinds: ["logged_in", "session_started", "session_ended"] }
];

const text = (value: unknown): string | null => (typeof value === "string" && value.length > 0 ? value : null);
const number = (value: unknown): number | null => (typeof value === "number" ? value : null);
const sentence = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1);

/** "leads_list" → "Leads list"; "lead.stage_changed" → "Lead · stage changed". */
const humanize = (code: unknown): string =>
  text(code)
    ?.split(".")
    .map((part, index) => (index === 0 ? sentence(part.replaceAll("_", " ")) : part.replaceAll("_", " ")))
    .join(" · ") ?? "—";

const personName = (value: unknown, self = "themself"): string => {
  if (value === "self") {
    return self;
  }
  if (value === "rezide_team") {
    return "the Rezide team";
  }
  const person = value as { name?: string | null } | null;
  return person ? nameOrDash(person.name) : "someone";
};

const listingLabel = (details: Record<string, unknown>): string =>
  [text(details.listingCode), text(details.name)].filter(Boolean).join(" · ") || "a listing";

const statusWords: Record<string, string> = {
  completed: "completed",
  failed: "failed",
  not_finished: "not finished",
  processing: "processing",
  in_queue: "in queue",
  in_process: "sending",
  unknown: "status unknown"
};

/** What the entry says, in plain words. */
export const describe = ({ kind, details }: ActivityEntry): { title: string; note?: string } => {
  switch (kind) {
    case "logged_in":
      return { title: "Logged in", note: "Rezide keeps only the latest login" };
    case "session_started":
      return { title: "Started a session" };
    case "session_ended":
      return { title: "Ended the session" };
    case "page_viewed": {
      const spent = number(details.durationMs);
      return { title: `Opened ${humanize(details.name)}`, ...(spent === null ? {} : { note: spent < 60_000 ? "Under a minute on the page" : `${duration(spent)} on the page` }) };
    }
    case "step": {
      const step = details.step as { flow?: string; index?: number; status?: string } | undefined;
      return {
        title: `${humanize(step?.flow ?? details.name)}: step ${step?.index ?? "?"} ${step?.status ?? ""}`.trim(),
        ...(text(details.page) ? { note: `on ${humanize(details.page)}` } : {})
      };
    }
    case "action":
      return { title: humanize(details.name), ...(text(details.page) ? { note: `on ${humanize(details.page)}` } : {}) };
    case "lead_added":
      return {
        title: "Added a lead",
        note: details.assignedTo === "self" ? "Assigned to themself" : `Assigned to ${personName(details.assignedTo)}`
      };
    case "lead_assigned":
      return { title: "Was assigned a lead", note: `Added by ${personName(details.addedBy)}` };
    case "listing_added":
      return { title: `Added listing ${listingLabel(details)}` };
    case "listing_status_changed": {
      const reason = text(details.reason);
      return {
        title: `Listing ${listingLabel(details)}: ${text(details.status) ?? "status changed"}`,
        note: `By ${personName(details.changedBy)}${reason ? ` · Reason: ${reason}` : ""}`
      };
    }
    case "lead_upload": {
      const rows = number(details.totalRows);
      const status = text(details.status);
      return {
        title: "Uploaded a lead file",
        note: [rows === null ? null : `${num(rows)} rows`, status ? (statusWords[status] ?? status) : null].filter(Boolean).join(" · ")
      };
    }
    case "broadcast_sent": {
      const audience = number(details.audience);
      const status = text(details.status);
      return {
        title: "Sent a broadcast",
        note: [audience === null ? null : `to ${num(audience)} people`, text(details.channel), status ? (statusWords[status] ?? status) : null]
          .filter(Boolean)
          .join(" · ")
      };
    }
  }
};

const dayOf = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone });
const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone });

/** The entries grouped by India day, newest first. */
export function ActivityList({ items }: { items: ActivityEntry[] }) {
  const days: { day: string; items: ActivityEntry[] }[] = [];

  for (const item of items) {
    const day = dayOf(item.at);
    const last = days.at(-1);
    if (last?.day === day) {
      last.items.push(item);
    } else {
      days.push({ day, items: [item] });
    }
  }

  return (
    <div className="grid gap-5">
      {days.map(({ day, items: dayItems }) => (
        <section key={day}>
          <h3 className="mb-1 border-b border-line pb-1.5 text-xs font-medium tracking-wide text-muted uppercase">{day}</h3>
          <ol>
            {dayItems.map((item, index) => {
              const { title, note } = describe(item);
              return (
                <li key={`${item.at}-${index}`} className="grid grid-cols-[80px_1fr_auto] items-baseline gap-3 border-b border-line/60 py-2 text-sm last:border-b-0">
                  <span className="whitespace-nowrap text-muted tabular-nums">{timeOf(item.at)}</span>
                  <span>
                    <span className="font-medium text-ink">{title}</span>
                    {note ? <span className="block text-xs text-muted">{note}</span> : null}
                  </span>
                  {item.platform ? <Tag>{item.platform === "web" ? "Web" : "App"}</Tag> : <span />}
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}

/** Filter buttons as plain links, keeping the dates. */
export function ActivityFilters({ basePath, active, keep }: { basePath: string; active: string; keep: Record<string, string | undefined> }) {
  return (
    <nav className="mb-4 flex flex-wrap gap-2" aria-label="Activity filter">
      {activityFilters.map(({ key, label }) => {
        const query = new URLSearchParams(Object.entries({ ...keep, show: key === "all" ? undefined : key }).filter((pair): pair is [string, string] => Boolean(pair[1])));
        const href = `${basePath}${query.size > 0 ? `?${query.toString()}` : ""}#activity`;
        return (
          <Link
            key={key}
            href={href}
            aria-current={active === key ? "true" : undefined}
            className={`rounded-chip border px-3 py-1 text-sm ${active === key ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink"}`}
          >
            <LinkPending>{label}</LinkPending>
          </Link>
        );
      })}
    </nav>
  );
}
