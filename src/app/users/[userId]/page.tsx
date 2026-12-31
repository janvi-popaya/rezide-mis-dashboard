import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ActivityFilters, ActivityList, activityFilters } from "@/components/activity";
import { LinkPending } from "@/components/link-pending";
import { PersonSkeleton } from "@/components/skeletons";
import { Card, DateRangeFilter, ErrorPanel, PageHeader, PlanTag, Tag, Tile, Tiles } from "@/components/ui";
import { date, dateTime, duration, nameOrDash, num, percent, roleLabel } from "@/lib/format";
import { personHref, readBack } from "@/lib/back";
import { misGet } from "@/lib/mis";
import { showSessionData } from "@/lib/tracking";
import { requestTime, resolveRange } from "@/lib/range";
import type { ActivityPage, UserDetailReport } from "@/lib/types";

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default function UserPage({ params, searchParams }: PageProps<"/users/[userId]">) {
  return (
    <Suspense fallback={<PersonSkeleton />}>
      <UserDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function UserDetail({
  params,
  searchParams
}: {
  params: PageProps<"/users/[userId]">["params"];
  searchParams: PageProps<"/users/[userId]">["searchParams"];
}) {
  await connection();
  const [{ userId }, query] = await Promise.all([params, searchParams]);
  const range = resolveRange({ from: first(query.from), to: first(query.to) }, requestTime());

  const show = activityFilters.find(({ key }) => key === first(query.show)) ?? activityFilters[0]!;
  const cursor = first(query.cursor);

  // All-time numbers for the profile; sessions and activity are only read for a date range. They
  // come from session events, which are test data for now: not read unless SHOW_SESSION_DATA is set.
  const withSessions = showSessionData();
  const [allTime, inRange, activity] = await Promise.all([
    misGet<UserDetailReport>(`/users/${userId}`),
    withSessions ? misGet<UserDetailReport>(`/users/${userId}`, { from: range.from, to: range.to }) : null,
    withSessions
      ? misGet<ActivityPage>(`/users/${userId}/activity`, {
          from: range.from,
          to: range.to,
          limit: 50,
          kinds: show.kinds?.join(","),
          cursor
        })
      : null
  ]);
  // The Users view this page was opened from, kept on every link so "← Users" returns to it.
  const back = readBack(first(query.back));
  const keep = { from: first(query.from), to: first(query.to), back: back || undefined };

  if (!allTime.ok) {
    return (
      <>
        <PageHeader title="Person" />
        <ErrorPanel {...allTime} />
      </>
    );
  }

  const { user, listings, leads, leadUploads, broadcasts, directReports } = allTime.data;
  const sessions = inRange?.ok ? inRange.data.sessions : null;
  // Stages that could not be matched all come back as "unknown stage"; show them as one row.
  const stageTotals = new Map<string, number>();
  for (const { stage, count } of leads.byStage) {
    stageTotals.set(stage, (stageTotals.get(stage) ?? 0) + count);
  }
  const stages = [...stageTotals].map(([stage, count]) => ({ stage, count })).sort((left, right) => right.count - left.count);
  const stageMax = Math.max(1, ...stages.map(({ count }) => count));

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href={back ? `/users?${back}` : "/users"} className="text-ink hover:underline">
          ← Users
        </Link>
      </p>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            {nameOrDash(user.name)} <Tag>{roleLabel(user.role, user.isOwner)}</Tag> <PlanTag plan={user.plan} planName={user.planName} />
          </span>
        }
      />
      <div className="grid gap-5">
        <Card>
          <dl className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-x-6 gap-y-3 text-sm">
            <div>
              <dt className="text-muted">Firm</dt>
              <dd className="font-semibold">{user.firmName ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-muted">Reports to</dt>
              <dd className="font-semibold">
                {user.reportsTo?.userId ? (
                  <Link href={personHref(user.reportsTo.userId, back)} className="text-ink hover:underline">
                    {nameOrDash(user.reportsTo.name)}
                  </Link>
                ) : (
                  (user.reportsTo?.name ?? "—")
                )}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Last login</dt>
              <dd className="font-semibold">{user.lastLoginAt ? dateTime(user.lastLoginAt) : "Never logged in"}</dd>
            </div>
            <div>
              <dt className="text-muted">Joined</dt>
              <dd className="font-semibold">{date(user.createdAt)}</dd>
            </div>
            <div className="col-span-full">
              <dt className="text-muted">Team ({directReports.length})</dt>
              <dd className="font-semibold">
                {directReports.length === 0
                  ? "No one reports to them"
                  : directReports.map((person, index) => (
                      <span key={person.userId}>
                        {index > 0 ? ", " : ""}
                        <Link href={personHref(person.userId, back)} className="text-ink hover:underline">
                          {nameOrDash(person.name)}
                        </Link>
                      </span>
                    ))}
              </dd>
            </div>
          </dl>
        </Card>

        <div className="grid gap-5 xl:grid-cols-2">
          <Card title="Listings">
            <Tiles>
              <Tile value={num(listings.total)} label="Total" />
              <Tile value={num(listings.approved)} label="Approved" />
              <Tile value={num(listings.pending)} label="Pending" />
              <Tile value={num(listings.rejected)} label="Rejected" />
              <Tile value={num(listings.other)} label="Other" note="Draft, delisted, in process" />
            </Tiles>
          </Card>

          <Card title="Lead uploads">
            <Tiles>
              <Tile value={num(leadUploads.uploads)} label="Files" />
              <Tile value={num(leadUploads.totalLeads)} label="Leads in files" />
              <Tile value={num(leadUploads.completed)} label="Completed" />
              <Tile value={num(leadUploads.processing)} label="Processing" />
              <Tile value={num(leadUploads.failed)} label="Failed" />
            </Tiles>
          </Card>
        </div>

        <Card title="Leads">
          <Tiles>
            <Tile value={num(leads.assigned)} label="Assigned" />
            <Tile value={num(leads.converted)} label="Converted" note="Stage Won or Closed" />
            <Tile value={percent(leads.conversionRatePercent)} label="Conversion rate" />
            <Tile value={num(broadcasts.total)} label="Broadcasts sent" />
          </Tiles>
          {stages.length > 0 ? (
            <div className="mt-5 grid gap-1.5">
              {stages.map(({ stage, count }) => (
                <div key={stage} className="grid grid-cols-[160px_1fr_56px] items-center gap-3 text-sm" title={`${stage}: ${count}`}>
                  <span className="truncate text-muted">{stage}</span>
                  <span className="h-2.5 rounded-full bg-subtle">
                    <span className="block h-2.5 min-w-1 rounded-full bg-ink" style={{ width: `${(count / stageMax) * 100}%` }} />
                  </span>
                  <span className="text-right font-semibold tabular-nums">{num(count)}</span>
                </div>
              ))}
            </div>
          ) : null}
        </Card>

        <Card
          title={
            <span className="flex flex-wrap items-center justify-between gap-3">
              <span>Time spent, {range.label}</span>
              <DateRangeFilter basePath={`/users/${userId}`} range={range} keep={{ back: back || undefined }} />
            </span>
          }
          >
          {inRange !== null && !inRange.ok ? (
            <ErrorPanel {...inRange} />
          ) : sessions === null || sessions.total === 0 ? (
            <p className="text-sm text-muted">No sessions recorded in this period.</p>
          ) : (
            <Tiles>
              <Tile value={duration(sessions.totalDurationMs)} label="Time spent" />
              <Tile value={num(sessions.total)} label="Sessions" />
              <Tile value={duration(sessions.averageDurationMs)} label="Average session" />
              <Tile value={num(sessions.byPlatform.web.total)} label="Web sessions" note={duration(sessions.byPlatform.web.totalDurationMs)} />
              <Tile value={num(sessions.byPlatform.app.total)} label="App sessions" note={duration(sessions.byPlatform.app.totalDurationMs)} />
            </Tiles>
          )}
        </Card>

        <Card title={<span id="activity">Activity, {range.label}</span>}>
          <ActivityFilters basePath={`/users/${userId}`} active={show.key} keep={keep} />
          {activity === null ? (
            <p className="text-sm text-muted">No activity recorded in this period.</p>
          ) : !activity.ok ? (
            <ErrorPanel {...activity} />
          ) : activity.data.items.length === 0 ? (
            <p className="text-sm text-muted">{cursor ? "No older activity in this period." : "No activity recorded in this period."}</p>
          ) : (
            <ActivityList items={activity.data.items} />
          )}
          {activity?.ok && (cursor || activity.data.nextCursor) ? (
            <div className="mt-4 flex gap-4 text-sm">
              {cursor ? (
                <Link href={`/users/${userId}?${new URLSearchParams(Object.entries({ ...keep, show: show.key === "all" ? undefined : show.key }).filter((pair): pair is [string, string] => Boolean(pair[1]))).toString()}#activity`} className="text-ink hover:underline">
                  <LinkPending>← Newest</LinkPending>
                </Link>
              ) : null}
              {activity.data.nextCursor ? (
                <Link
                  href={`/users/${userId}?${new URLSearchParams(Object.entries({ ...keep, show: show.key === "all" ? undefined : show.key, cursor: activity.data.nextCursor }).filter((pair): pair is [string, string] => Boolean(pair[1]))).toString()}#activity`}
                  className="text-ink hover:underline"
                >
                  <LinkPending>Older →</LinkPending>
                </Link>
              ) : null}
            </div>
          ) : null}
        </Card>
      </div>
    </>
  );
}
