import Link from "next/link";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import {
  Card,
  ColumnChart,
  DateRangeFilter,
  DonutChart,
  ErrorPanel,
  KpiCard,
  NotTracked,
  PageHeader,
  PageLinks,
  PlanTag,
  StatGroup,
  tableClass,
  tdClass,
  thClass
} from "@/components/ui";
// Platform dropdown hidden for now: the page shows web and app together. Bring it back with the
// <PlatformSelect> line in the header below.
// import { PlatformSelect } from "@/components/platform-select";
import { SearchIcon } from "@/components/icons";
import { SearchBox } from "@/components/search-box";
import { UsersSkeleton } from "@/components/skeletons";
import { date, dateTime, monthLabel, nameOrDash, num } from "@/lib/format";
import { personHref, usersViewQuery } from "@/lib/back";
import { misGet } from "@/lib/mis";
import { notTrackedNote, toPlatformChoice } from "@/lib/platform";
import { lastTwelveMonths, requestTime, resolveRange } from "@/lib/range";
import { showSessionData } from "@/lib/tracking";
import type { NewFirm, NewFirmsReport, Plan, SessionReport, UserActivityReport, UserMetrics } from "@/lib/types";

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
const pageOf = (value: string | string[] | undefined) => Math.max(1, Number(first(value)) || 1);

// "2026-01" → "Jan", for the labels under the monthly columns (the year is shown separately).
const shortMonth = (month: string): string =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" }).replace(/^Sept/u, "Sep");

// Plan colours, checked for colour-blind separation; "Not set" is a neutral grey on purpose.
const planColors = { classic: "#2F855A", free: "#C98A2B", custom: "#3B5BDB", notSet: "#A3A3A3" };
// Running is green and ended is grey, like the dots in the new firms list.
const subscriptionColors = { active: "#2F855A", expired: "#A3A3A3", none: "#D4D4D4" };

const split = ({ trial, paid }: { trial: number; paid: number }) => `Trial ${num(trial)} · Paid ${num(paid)}`;

const planOf = (planName: string | null): Plan => (planName === null ? "not_set" : planName === "free" ? "free" : "paid");

// Rezide sets far-future expiry dates (31 Dec 2099) on plans that do not end.
const neverEnds = (iso: string) => new Date(iso).getUTCFullYear() >= 2099;

/** A heading that starts the part of the page that follows the date range, with its filters. */
function PeriodHeader({ children }: { children: ReactNode }) {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-8">
      <h2 className="text-lg leading-tight font-bold tracking-tight text-ink">Selected period</h2>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

/** Running or ended at the moment the page loads, from the firm's expiry date. */
function SubscriptionCell({ firm, now }: { firm: NewFirm; now: number }) {
  const kind = firm.subscription === "trial" ? "Trial" : firm.subscription === "paid" ? "Paid" : "—";

  if (firm.expiryDate === null) {
    return <span className="text-muted">{kind}</span>;
  }

  const running = Date.parse(firm.expiryDate) > now;

  return (
    <span className="inline-flex items-center gap-2">
      <span className={`size-2 rounded-full ${running ? "bg-[#2F855A]" : "bg-[#A3A3A3]"}`} aria-hidden="true" />
      <span className="font-medium text-ink">{kind}</span>
      <span className="text-muted">
        {running ? (neverEnds(firm.expiryDate) ? "· no end date" : `· until ${date(firm.expiryDate)}`) : `· ended ${date(firm.expiryDate)}`}
      </span>
    </span>
  );
}

export default function UsersPage({ searchParams }: PageProps<"/users">) {
  return (
    <Suspense fallback={<UsersSkeleton />}>
      <UsersOverview searchParams={searchParams} />
    </Suspense>
  );
}

async function UsersOverview({ searchParams }: { searchParams: PageProps<"/users">["searchParams"] }) {
  await connection();
  const params = await searchParams;
  const now = requestTime();
  const range = resolveRange({ from: first(params.from), to: first(params.to) }, now);
  // Each list has its own page number in the address.
  const loginPage = pageOf(params.page);
  const firmsPage = pageOf(params.firmsPage);
  // Search in the new registered firms list: part of a firm or owner name.
  const firmsSearch = (first(params.firmsSearch) ?? "").trim().slice(0, 100);
  const keepSearch = firmsSearch || undefined;
  const firmsPerPage = 10;
  // Web/App filter hidden for now, so every number includes both. Later: toPlatformChoice(first(params.platform)).
  const platform = toPlatformChoice(undefined);
  // Kept on the date form and the page links, so the choice survives the other filters.
  const keepPlatform = platform === "all" ? undefined : platform;
  // Only Logged in is recorded by platform; the rest is marked as not tracked for Web or App.
  const byPlatform = platform !== "all";
  const keepRange = { from: range.fromDate, to: range.toDate, platform: keepPlatform };
  // Person links remember this view, so "← Users" on the person page comes back to it.
  const back = usersViewQuery({ ...keepRange, page: loginPage > 1 ? String(loginPage) : undefined, firmsPage: firmsPage > 1 ? String(firmsPage) : undefined, firmsSearch: keepSearch });

  // Session events are test data for now, so Logged in shows 0 unless SHOW_SESSION_DATA is set.
  const withSessions = showSessionData();
  const [allTime, trend, inRange, newFirms, activity, sessions] = await Promise.all([
    // Fixed: every registered firm, and the 12 months up to today.
    misGet<UserMetrics>("/users/summary", {}),
    misGet<UserMetrics>("/users/summary", lastTwelveMonths(now)),
    // The chosen range: firms registered in it, with their plans and subscriptions.
    misGet<UserMetrics>("/users/summary", { from: range.from, to: range.to }),
    misGet<NewFirmsReport>("/users/new-firms", { from: range.from, to: range.to, page: firmsPage, limit: firmsPerPage, search: keepSearch }),
    misGet<UserActivityReport>("/users/activity", { from: range.from, to: range.to, page: loginPage, limit: 10, role: "owner" }),
    // Logged in = used the web or app in the range, from session events.
    withSessions ? misGet<SessionReport>("/sessions/summary", { from: range.from, to: range.to, role: "owner" }) : null
  ]);

  const header = (
    <PageHeader title="Users">
      {/* <PlatformSelect active={platform} /> */}
    </PageHeader>
  );

  for (const result of [allTime, trend, inRange, newFirms, activity, sessions]) {
    if (result !== null && !result.ok) {
      return (
        <>
          {header}
          <ErrorPanel {...result} />
        </>
      );
    }
  }

  if (!allTime.ok || !trend.ok || !inRange.ok || !newFirms.ok || !activity.ok || (sessions !== null && !sessions.ok)) {
    return null;
  }

  // A number, or "—" when it is not recorded for the chosen platform.
  const shown = (value: number) => (byPlatform ? "—" : num(value));
  const noteOr = (note: string) => (byPlatform ? notTrackedNote : note);
  const todayLabel = date(new Date(now).toISOString());

  // Fixed totals: every registered firm, by plan.
  const allFirms = allTime.data.firms ?? { total: 0, byPlanName: {} as Record<string, number> };
  const allPlan = (name: string) => allFirms.byPlanName[name] ?? 0;
  const months = (trend.data.firms?.newByMonth ?? []).map(({ month, total }, index) => ({
    key: month,
    label: shortMonth(month),
    // The year under the first column and under every January.
    sub: index === 0 || month.endsWith("-01") ? month.slice(0, 4) : undefined,
    fullLabel: monthLabel(month),
    value: total
  }));

  // The chosen range: the firms registered (created) in it, by plan and by subscription at the end
  // of the range. Both add up to the same number of firms.
  const period = range.label === "today" ? "today" : range.label;
  const inPeriod = period === "today" ? "today" : `in ${period}`;
  const firms = inRange.data.firms ?? { total: 0, notRegistered: 0, byPlanName: {} as Record<string, number>, subscriptions: null };
  // While searching, the firms list keeps the size of the full list for this period (one page at
  // most), so the page does not shrink and jump as the results change.
  const keptRows = firmsSearch ? Math.min(firmsPerPage, firms.total) : 0;
  const keepPageSpace = Boolean(firmsSearch) && firms.total > firmsPerPage;
  const plan = (name: string) => firms.byPlanName[name] ?? 0;
  const noFirms = { firms: 0, owners: 0, trial: 0, paid: 0 };
  const subscriptions = {
    active: firms.subscriptions?.active ?? noFirms,
    expired: firms.subscriptions?.expired ?? noFirms,
    none: firms.subscriptions?.none ?? noFirms
  };
  // Owners who used Rezide in the range, from the web/app session events (0 while they are not
  // shown). Someone who used both counts once under All and once under each of Web and App.
  const web = sessions?.data.byPlatform.web.users ?? 0;
  const app = sessions?.data.byPlatform.app.users ?? 0;
  const loggedIn = platform === "web" ? web : platform === "app" ? app : (sessions?.data.users ?? 0);
  const loggedInNote = platform === "web" ? "Owners who used the web" : platform === "app" ? "Owners who used the app" : `Owners · Web ${num(web)} · App ${num(app)}`;

  return (
    <>
      {header}
      <div className="grid grid-cols-1 gap-5">
        {/* Fixed: totals up to now, whatever the date range. */}
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard label="Registered firms" value={shown(allFirms.total)} />
          <KpiCard label="Classic" value={shown(allPlan("classic"))} badge="Paid" />
          <KpiCard label="Free" value={shown(allPlan("free"))} />
          <KpiCard label="Custom" value={shown(allPlan("custom"))} badge="Paid" />
        </div>

        <Card title="New registered firms" note={`By month, the 12 months up to ${todayLabel}`}>
          {byPlatform ? <NotTracked /> : <ColumnChart columns={months} valueLabel="new firms" />}
        </Card>

        {/* Everything below follows the date range. */}
        <PeriodHeader>
          <DateRangeFilter basePath="/users" range={range} keep={{ platform: keepPlatform, firmsSearch: keepSearch }} />
        </PeriodHeader>
        {range.notice ? <p className="-mt-2 text-sm text-muted">{range.notice}</p> : null}

        <Card title="Activity">
          <StatGroup
            items={[
              { label: "New registered firms", value: shown(firms.total), note: noteOr("Firm status complete") },
              { label: "Not registered", value: shown(firms.notRegistered), note: noteOr("Firm status draft: account not created") },
              { label: platform === "all" ? "Logged in" : `Logged in, ${platform}`, value: num(loggedIn), note: loggedInNote }
            ]}
          />
        </Card>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card title="Plans" note={`Firms registered ${inPeriod}, by plan`}>
            {byPlatform ? (
              <NotTracked />
            ) : (
              <DonutChart
                total={firms.total}
                totalLabel="Firms"
                segments={[
                  { label: "Classic", value: plan("classic"), color: planColors.classic, note: "Paid" },
                  { label: "Free", value: plan("free"), color: planColors.free },
                  { label: "Custom", value: plan("custom"), color: planColors.custom, note: "Paid" },
                  { label: "Not set", value: plan("not_set"), color: planColors.notSet, note: "No plan in Rezide" }
                ]}
              />
            )}
          </Card>

          <Card title="Subscriptions" note={`Firms registered ${inPeriod}, by expiry date`}>
            {byPlatform ? (
              <NotTracked />
            ) : (
              <DonutChart
                total={firms.total}
                totalLabel="Firms"
                segments={[
                  { label: "Active", value: subscriptions.active.firms, color: subscriptionColors.active, note: split(subscriptions.active) },
                  { label: "Expired", value: subscriptions.expired.firms, color: subscriptionColors.expired, note: split(subscriptions.expired) },
                  // Every registered firm has an expiry date today; shown only if one ever has none.
                  ...(subscriptions.none.firms > 0 ? [{ label: "No expiry date", value: subscriptions.none.firms, color: subscriptionColors.none }] : [])
                ]}
              />
            )}
          </Card>
        </div>

        <Card
          title="New registered firms"
          action={
            byPlatform ? null : (
              <SearchBox
                basePath="/users"
                param="firmsSearch"
                value={firmsSearch}
                keep={{ ...keepRange, page: loginPage > 1 ? String(loginPage) : undefined }}
                placeholder="Search firm or owner"
                label="Search new registered firms by firm or owner name"
              />
            )
          }
        >
          {byPlatform ? (
            <NotTracked />
          ) : newFirms.data.firms.length === 0 && !firmsSearch ? (
            <p className="text-sm text-muted">No firm registered during this period.</p>
          ) : newFirms.data.firms.length === 0 ? (
            // Nothing matches the search: a short card with the message in the middle.
            <div className="flex min-h-44 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-line px-6 py-10 text-center">
              <span className="grid size-10 place-items-center rounded-full bg-subtle text-muted">
                <SearchIcon />
              </span>
              <p className="text-sm font-semibold text-ink">No matching firms</p>
              <p className="max-w-md text-sm text-muted">No firm or owner matching “{firmsSearch}” registered during this period. Check the spelling or try another name.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              {/* Fixed column widths, so the columns do not move as the rows change. */}
              {/* Subscription and Registered get room for their longest text ("ended 20 Sept 2026",
                  "20 Aug 2026, 01:57 pm"); the names share the rest and end in "…" when too long. */}
              <table className={`${tableClass} min-w-[900px] table-fixed`}>
                <colgroup>
                  <col className="w-[21%]" />
                  <col className="w-[21%]" />
                  <col className="w-[12%]" />
                  <col className="w-[25%]" />
                  <col className="w-[21%]" />
                </colgroup>
                <thead>
                  <tr>
                    <th className={thClass}>Firm</th>
                    <th className={thClass}>Owner</th>
                    <th className={thClass}>Plan</th>
                    <th className={thClass}>Subscription</th>
                    <th className={`${thClass} text-right`}>Registered</th>
                  </tr>
                </thead>
                <tbody>
                  {newFirms.data.firms.map((firm) => (
                    <tr key={firm.firmId} className="transition-colors hover:bg-page">
                      <td className={`${tdClass} truncate font-semibold text-ink`} title={firm.firmName ?? undefined}>
                        {firm.firmName ?? "(no firm name)"}
                      </td>
                      <td className={`${tdClass} truncate text-muted`} title={firm.ownerNames.join(", ") || undefined}>
                        {firm.ownerNames.length > 0 ? firm.ownerNames.join(", ") : "—"}
                      </td>
                      <td className={tdClass}>
                        <PlanTag plan={planOf(firm.planName)} planName={firm.planName} />
                      </td>
                      <td className={`${tdClass} truncate`}>
                        <SubscriptionCell firm={firm} now={now} />
                      </td>
                      <td className={`${tdClass} truncate text-right tabular-nums`}>{dateTime(firm.registeredAt)}</td>
                    </tr>
                  ))}
                  {/* While searching, empty rows keep the card as tall as the full list, so the page does not jump. */}
                  {Array.from({ length: Math.max(0, keptRows - newFirms.data.firms.length) }, (_, index) => (
                    <tr key={`filler-${index}`} aria-hidden="true">
                      <td className={`${tdClass} border-transparent`} colSpan={4}>
                        <span className="invisible">
                          <PlanTag plan="free" planName="free" />
                        </span>
                      </td>
                      <td className={`${tdClass} border-transparent`} />
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {byPlatform ? null : newFirms.data.pagination.totalPages <= 1 && keepPageSpace && newFirms.data.firms.length > 0 ? (
            // The full list has pages; keep their space while a search fits on one page.
            <div aria-hidden="true" inert className="invisible">
              <PageLinks basePath="/users" page={1} totalPages={2} />
            </div>
          ) : (
            <PageLinks basePath="/users" param="firmsPage" page={newFirms.data.pagination.page} totalPages={newFirms.data.pagination.totalPages} keep={{ ...keepRange, page: loginPage > 1 ? String(loginPage) : undefined, firmsSearch: keepSearch }} />
          )}
        </Card>

        <Card title="Last login" note={`Firm owners whose last login falls ${period === "today" ? "today" : `in ${period}`}`}>
          {byPlatform ? (
            <NotTracked />
          ) : activity.data.activeUsers.length === 0 ? (
            <p className="text-sm text-muted">No owner logged in during this period.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className={tableClass}>
                <thead>
                  <tr>
                    <th className={thClass}>Name</th>
                    <th className={thClass}>Firm</th>
                    <th className={`${thClass} text-right`}>Last login</th>
                  </tr>
                </thead>
                <tbody>
                  {activity.data.activeUsers.map((user) => (
                    <tr key={user.userId} className="transition-colors hover:bg-page">
                      <td className={tdClass}>
                        <Link href={personHref(user.userId, back)} className="font-semibold text-ink hover:underline">
                          {nameOrDash(user.name)}
                        </Link>
                      </td>
                      <td className={`${tdClass} text-muted`}>{user.firmId ? (user.firmName ?? "(no firm name)") : "—"}</td>
                      <td className={`${tdClass} text-right tabular-nums`}>{dateTime(user.lastLoginAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {byPlatform ? null : (
            <PageLinks basePath="/users" page={activity.data.pagination.page} totalPages={activity.data.pagination.totalPages} keep={{ ...keepRange, firmsPage: firmsPage > 1 ? String(firmsPage) : undefined, firmsSearch: keepSearch }} />
          )}
        </Card>
      </div>
    </>
  );
}
