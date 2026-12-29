import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  Card,
  ColumnChart,
  DateRangeFilter,
  DonutChart,
  ErrorPanel,
  KpiCard,
  LoadingPanel,
  NotTracked,
  PageHeader,
  PageLinks,
  RangeNotice,
  StatList,
  tableClass,
  tdClass,
  thClass
} from "@/components/ui";
import { PlatformSelect } from "@/components/platform-select";
import { dateTime, monthLabel, nameOrDash, num } from "@/lib/format";
import { misGet } from "@/lib/mis";
import { notTrackedNote, toPlatformChoice } from "@/lib/platform";
import { lastTwelveMonths, requestTime, resolveRange } from "@/lib/range";
import type { SessionReport, UserActivityReport, UserMetrics } from "@/lib/types";

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

const endOfDayLabel = (day: string): string =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

// "2026-01" → "Jan", for the labels under the monthly columns (the year is shown separately).
const shortMonth = (month: string): string =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" }).replace(/^Sept/u, "Sep");

// Plan colours, checked for colour-blind separation; "Not set" is a neutral grey on purpose.
const planColors = { classic: "#2F855A", free: "#C98A2B", custom: "#3B5BDB", notSet: "#A3A3A3" };

export default function UsersPage({ searchParams }: PageProps<"/users">) {
  return (
    <Suspense fallback={<LoadingPanel />}>
      <UsersOverview searchParams={searchParams} />
    </Suspense>
  );
}

async function UsersOverview({ searchParams }: { searchParams: PageProps<"/users">["searchParams"] }) {
  await connection();
  const params = await searchParams;
  const now = requestTime();
  const range = resolveRange({ from: first(params.from), to: first(params.to) }, now);
  const page = Math.max(1, Number(first(params.page)) || 1);
  const platform = toPlatformChoice(first(params.platform));
  // Kept on the date form and the page links, so the choice survives the other filters.
  const keepPlatform = platform === "all" ? undefined : platform;
  // Only Logged in is recorded by platform; the rest is marked as not tracked for Web or App.
  const byPlatform = platform !== "all";
  const rangeEnd = Date.parse(range.to);

  const [asOfEnd, inRange, trend, activity, sessions] = await Promise.all([
    // Totals as they stood at the end of the chosen range.
    misGet<UserMetrics>("/users/summary", { asOf: range.to, role: "owner" }),
    misGet<UserMetrics>("/users/summary", { from: range.from, to: range.to }),
    // The 12 calendar months up to the end of the range.
    misGet<UserMetrics>("/users/summary", lastTwelveMonths(rangeEnd)),
    misGet<UserActivityReport>("/users/activity", { from: range.from, to: range.to, page, limit: 20, role: "owner" }),
    // Logged in = used the web or app in the range, from session events.
    misGet<SessionReport>("/sessions/summary", { from: range.from, to: range.to, role: "owner" })
  ]);

  const asOfLabel = endOfDayLabel(range.toDate);
  const header = (
    <>
      <PageHeader
        title="Users"
        note={`Totals as of ${asOfLabel} · Activity for ${range.label}${byPlatform ? ` · ${platform === "web" ? "Web" : "App"} only` : ""}`}
      >
        <PlatformSelect active={platform} />
        <DateRangeFilter basePath="/users" range={range} keep={{ platform: keepPlatform }} />
      </PageHeader>
      <RangeNotice range={range} />
    </>
  );

  for (const result of [asOfEnd, inRange, trend, activity, sessions]) {
    if (!result.ok) {
      return (
        <>
          {header}
          <ErrorPanel {...result} />
        </>
      );
    }
  }

  if (!asOfEnd.ok || !inRange.ok || !trend.ok || !activity.ok || !sessions.ok) {
    return null;
  }

  const totals = asOfEnd.data;
  const firms = totals.firms ?? { total: 0, byPlanName: {}, newByMonth: [], notRegistered: 0 };
  const plan = (name: string) => firms.byPlanName[name] ?? 0;
  const newFirms = inRange.data.firms?.total ?? 0;
  // Owners who used Rezide in the range, from the web/app session events. Someone who used both
  // counts once under All and once under each of Web and App.
  const web = sessions.data.byPlatform.web.users;
  const app = sessions.data.byPlatform.app.users;
  const loggedIn = platform === "web" ? web : platform === "app" ? app : sessions.data.users;
  const loggedInNote =
    platform === "web" ? "Owners who used the web" : platform === "app" ? "Owners who used the app" : `Owners who used Rezide · Web ${num(web)} · App ${num(app)}`;
  // A number, or "—" when it is not recorded for the chosen platform.
  const shown = (value: number) => (byPlatform ? "—" : num(value));
  const noteOr = (note: string) => (byPlatform ? notTrackedNote : note);
  const registered = totals.onboarding.completed;
  // Firm owners whose account was added for them and who never signed in. People who stopped
  // sign-up before getting a role or a firm are not owners, so they are not counted here.
  const notRegistered = totals.onboarding.notCompleted;
  const months = (trend.data.firms?.newByMonth ?? []).map(({ month, total }, index) => ({
    key: month,
    label: shortMonth(month),
    // The year under the first column and under every January.
    sub: index === 0 || month.endsWith("-01") ? month.slice(0, 4) : undefined,
    fullLabel: monthLabel(month),
    value: total
  }));

  return (
    <>
      {header}
      <div className="grid gap-5">
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard label="Registered firms" value={shown(firms.total)} note={byPlatform ? notTrackedNote : `As of ${asOfLabel}`} />
          <KpiCard label="Classic" value={shown(plan("classic"))} badge="Paid" note={noteOr("Registered firms")} />
          <KpiCard label="Free" value={shown(plan("free"))} note={noteOr("Registered firms")} />
          <KpiCard label="Custom" value={shown(plan("custom"))} badge="Paid" note={noteOr("Registered firms")} />
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card title="Plans" note={`Registered firms by plan, as of ${asOfLabel}`}>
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

          <Card title="New registered firms" note={`By month, the 12 months up to ${asOfLabel}`}>
            {byPlatform ? <NotTracked /> : <ColumnChart columns={months} valueLabel="new firms" />}
          </Card>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          <Card title="Activity" note={range.label === "today" ? "Today" : range.label}>
            <StatList
              items={[
                { label: "New registered firms", value: shown(newFirms), note: noteOr("Firms created in this period") },
                { label: platform === "all" ? "Logged in" : `Logged in, ${platform}`, value: num(loggedIn), note: loggedInNote }
              ]}
            />
          </Card>

          <Card title="Firms" note={`As of ${asOfLabel}`}>
            <StatList
              items={[
                { label: "Registered", value: shown(firms.total), note: noteOr("Finished sign-up") },
                { label: "Not registered", value: shown(firms.notRegistered), note: noteOr("Owner marked, nobody finished sign-up") }
              ]}
            />
          </Card>

          <Card title="Firm owners" note={`As of ${asOfLabel}`}>
            <StatList
              items={[
                { label: "Registered", value: shown(registered), note: noteOr("Finished sign-up") },
                { label: "Not registered", value: shown(notRegistered), note: noteOr("Account added, never signed in") }
              ]}
            />
          </Card>
        </div>

        <Card title="Last login" note={`Firm owners whose last login falls in ${range.label === "today" ? "today" : range.label}`}>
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
                        <Link href={`/users/${user.userId}`} className="font-semibold text-ink hover:underline">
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
            <PageLinks basePath="/users" page={activity.data.pagination.page} totalPages={activity.data.pagination.totalPages} keep={{ from: range.fromDate, to: range.toDate, platform: keepPlatform }} />
          )}
        </Card>
      </div>
    </>
  );
}
