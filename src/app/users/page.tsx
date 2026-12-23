import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  Card,
  DateRangeFilter,
  ErrorPanel,
  LoadingPanel,
  MonthBars,
  PageHeader,
  PageLinks,
  RangeNotice,
  tableClass,
  tdClass,
  thClass,
  Tile,
  Tiles
} from "@/components/ui";
import { dateTime, duration, nameOrDash, num, roleLabel, signupStepLabel } from "@/lib/format";
import { misGet } from "@/lib/mis";
import { lastTwelveMonths, requestTime, resolveRange } from "@/lib/range";
import type { SessionReport, UserActivityReport, UserMetrics } from "@/lib/types";

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
const planNameOrder = ["classic", "advanced", "custom"];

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

  const [allUsers, newUsers, trend, activity, sessions] = await Promise.all([
    misGet<UserMetrics>("/users/summary"),
    misGet<UserMetrics>("/users/summary", { from: range.from, to: range.to }),
    misGet<UserMetrics>("/users/summary", lastTwelveMonths(now)),
    misGet<UserActivityReport>("/users/activity", { from: range.from, to: range.to, page, limit: 20 }),
    // Active = used the web or app in the range, from session events. Zero until the web/app send them.
    misGet<SessionReport>("/sessions/summary", { from: range.from, to: range.to })
  ]);

  const header = (
    <>
      <PageHeader title="Users">
        <DateRangeFilter basePath="/users" range={range} />
      </PageHeader>
      <RangeNotice range={range} />
    </>
  );

  for (const result of [allUsers, newUsers, trend, activity, sessions]) {
    if (!result.ok) {
      return (
        <>
          {header}
          <ErrorPanel {...result} />
        </>
      );
    }
  }

  if (!allUsers.ok || !newUsers.ok || !trend.ok || !activity.ok || !sessions.ok) {
    return null;
  }

  const everyone = allUsers.data;
  const time = sessions.data;
  const logins = activity.data.summary;
  const paidNames = Object.keys(everyone.byPlanName)
    .filter((name) => name !== "free" && name !== "not_set")
    .sort((left, right) => (planNameOrder.indexOf(left) + 1 || 99) - (planNameOrder.indexOf(right) + 1 || 99));

  return (
    <>
      {header}
      <div className="grid gap-5">
        <Card title="Overview">
          <Tiles stretch>
            <Tile value={num(logins.total)} label="People" note={`${num(activity.data.byRole.manager?.total)} managers · ${num(activity.data.byRole.agent?.total)} agents`} />
            <Tile value={num(newUsers.data.total)} label="New users" />
            <Tile
              value={num(sessions.data.users)}
              label="Active users"
              note={`Web ${num(sessions.data.byPlatform.web.users)} · App ${num(sessions.data.byPlatform.app.users)}`}
            />
            <Tile value={num(logins.active)} label="Logged in" />
          </Tiles>
        </Card>

        <Card title={`Time spent, ${range.label}`}>
          {time.total === 0 ? (
            <p className="text-sm text-muted">No web or app sessions recorded in this period.</p>
          ) : (
            <>
              <Tiles stretch>
                <Tile value={duration(time.totalDurationMs)} label="Time spent" note={`${num(time.total)} sessions`} />
                <Tile value={duration(time.users === 0 ? 0 : time.totalDurationMs / time.users)} label="Average per person" note={`${num(time.users)} people`} />
                <Tile value={duration(time.averageDurationMs)} label="Average session" />
                <Tile value={duration(time.byPlatform.web.totalDurationMs)} label="Web" note={`${num(time.byPlatform.web.total)} sessions`} />
                <Tile value={duration(time.byPlatform.app.totalDurationMs)} label="App" note={`${num(time.byPlatform.app.total)} sessions`} />
              </Tiles>
            </>
          )}
        </Card>

        <div className="grid gap-5 xl:grid-cols-2">
          <Card title="Plan">
            <Tiles>
              <Tile value={num(everyone.byPlan.paid)} label="Paid" />
              {paidNames.map((name) => (
                <Tile key={name} value={num(everyone.byPlanName[name])} label={`${name.charAt(0).toUpperCase()}${name.slice(1)}`} note="Paid" />
              ))}
              <Tile value={num(everyone.byPlan.free)} label="Free" />
              <Tile value={num(everyone.byPlan.notSet)} label="Not set" />
            </Tiles>
          </Card>

          <Card title="New users by month">
            <MonthBars months={trend.data.newUsersByMonth} />
          </Card>
        </div>

        <div className="grid items-start gap-5 xl:grid-cols-[2fr_1fr]">
        <Card title="Sign-up">
          <Tiles>
            <Tile value={num(everyone.onboarding.completed)} label="Completed" />
            <Tile value={num(everyone.onboarding.notCompleted)} label="Not completed" />
          </Tiles>
          {everyone.incompleteSignups ? (
            <>
              <h3 className="mt-7 text-sm font-semibold text-ink">Unfinished sign-ups</h3>
              <p className="mt-1 mb-4 text-xs text-muted">Stopped before choosing a role, so not counted above.</p>
              <Tiles>
                <Tile value={num(everyone.incompleteSignups.total)} label="Total" />
                {Object.entries(everyone.incompleteSignups.byStep)
                  .sort((left, right) => right[1] - left[1])
                  .map(([step, count]) => (
                    <Tile key={step} value={num(count)} label={signupStepLabel[step] ?? step.replaceAll("_", " ")} />
                  ))}
              </Tiles>
            </>
          ) : null}
        </Card>

          <Card title={`Login status, ${range.label}`}>
            <Tiles>
              <Tile value={num(logins.inactive)} label="Not logged in" />
              <Tile value={num(logins.neverLoggedIn)} label="Never logged in" />
            </Tiles>
          </Card>
        </div>

        <Card title={`Logged in, ${range.label}`}>
          {activity.data.activeUsers.length === 0 ? (
            <p className="text-sm text-muted">Nobody signed in during this period.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className={tableClass}>
                <thead>
                  <tr>
                    <th className={thClass}>Name</th>
                    <th className={thClass}>Role</th>
                    <th className={thClass}>Firm</th>
                    <th className={thClass}>Last login</th>
                  </tr>
                </thead>
                <tbody>
                  {activity.data.activeUsers.map((user) => (
                    <tr key={user.userId} className="hover:bg-subtle">
                      <td className={tdClass}>
                        <Link href={`/users/${user.userId}`} className="font-medium text-ink hover:underline">
                          {nameOrDash(user.name)}
                        </Link>
                      </td>
                      <td className={tdClass}>{roleLabel(user.role)}</td>
                      <td className={tdClass}>
                        {user.firmId ? (
                          <Link href={`/firms/${user.firmId}`} className="hover:underline">
                            {user.firmName ?? "(no firm name)"}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className={tdClass}>{dateTime(user.lastLoginAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <PageLinks basePath="/users" page={activity.data.pagination.page} totalPages={activity.data.pagination.totalPages} keep={{ from: range.fromDate, to: range.toDate }} />
        </Card>
      </div>
    </>
  );
}
