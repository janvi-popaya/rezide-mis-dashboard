import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  Card,
  ErrorPanel,
  LoadingPanel,
  PageHeader,
  PlanTag,
  tableClass,
  Tag,
  tdClass,
  tdNumClass,
  thClass,
  thNumClass,
  Tile,
  Tiles
} from "@/components/ui";
import { count, date, nameOrDash, num, percent, roleLabel } from "@/lib/format";
import { misGet } from "@/lib/mis";
import type { TeamNode, TeamReport } from "@/lib/types";

const scopeNote: Record<TeamReport["viewerScope"], string> = {
  all_firms: "You can see every firm.",
  firm: "You see your whole firm.",
  team: "You see yourself and the people who report to you.",
  self: "You see only yourself."
};

// The team in reporting order: each manager, then the people who report to them.
const flatten = (nodes: TeamNode[], depth = 0): (TeamNode & { depth: number })[] =>
  nodes.flatMap((node) => [{ ...node, depth }, ...flatten(node.team, depth + 1)]);

export default function FirmPage({ params }: PageProps<"/firms/[firmId]">) {
  return (
    <Suspense fallback={<LoadingPanel />}>
      <FirmTeam params={params} />
    </Suspense>
  );
}

async function FirmTeam({ params }: { params: PageProps<"/firms/[firmId]">["params"] }) {
  await connection();
  const { firmId } = await params;
  const result = await misGet<TeamReport>("/team", { firmId });

  if (!result.ok) {
    return (
      <>
        <PageHeader title="Firm" />
        <ErrorPanel {...result} />
      </>
    );
  }

  const report = result.data;
  const people = flatten(report.members);
  const sum = (pick: (node: TeamNode) => number) => people.reduce((total, node) => total + pick(node), 0);
  const assigned = sum((node) => node.leads.assigned);
  const converted = sum((node) => node.leads.converted);

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/firms" className="text-ink hover:underline">
          ← All firms
        </Link>
      </p>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            {report.firmName ?? "(no firm name)"} <PlanTag plan={report.plan} planName={report.planName} />
          </span>
        }
        note={report.viewerScope === "all_firms" || report.viewerScope === "firm" ? undefined : scopeNote[report.viewerScope]}
      />
      <div className="grid gap-5">
        <Card title="Totals">
          <Tiles>
            <Tile value={num(report.totals.members)} label="People" note={`${count(report.totals.managers, "manager", "managers")} · ${count(report.totals.agents, "agent", "agents")}`} />
            <Tile value={num(sum((node) => node.listings.total))} label="Listings" note={`${num(sum((node) => node.listings.approved))} approved`} />
            <Tile value={num(assigned)} label="Leads assigned" />
            <Tile value={num(converted)} label="Converted" note={`${percent(assigned ? (converted / assigned) * 100 : null)} of assigned`} />
            <Tile value={num(sum((node) => node.leadUploads.uploads))} label="Lead uploads" note={`${num(sum((node) => node.leadUploads.totalLeads))} leads in files`} />
          </Tiles>
        </Card>

        <Card
          title="Team"
          note={
            report.totals.unmatchedReportingLines
              ? `${report.totals.unmatchedReportingLines} person(s) report to a manager who could not be matched, so they are shown at the top level.`
              : undefined
          }
        >
          <div className="overflow-x-auto">
            <table className={tableClass}>
              <thead>
                <tr>
                  <th className={thClass}>Name</th>
                  <th className={thClass}>Role</th>
                  <th className={thClass}>Last login</th>
                  <th className={thNumClass}>Listings</th>
                  <th className={thNumClass}>Approved</th>
                  <th className={thNumClass}>Leads</th>
                  <th className={thNumClass}>Converted</th>
                  <th className={thNumClass}>Conversion</th>
                  <th className={thNumClass}>Uploads</th>
                </tr>
              </thead>
              <tbody>
                {people.map((person) => (
                  <tr key={person.userId} className="hover:bg-subtle">
                    <td className={tdClass} style={{ paddingLeft: `${12 + person.depth * 22}px` }}>
                      {person.depth > 0 ? <span className="mr-1 text-muted">↳</span> : null}
                      <Link href={`/users/${person.userId}`} className="font-medium text-ink hover:underline">
                        {nameOrDash(person.name)}
                      </Link>
                    </td>
                    <td className={tdClass}>{person.isOwner ? <Tag>Owner</Tag> : roleLabel(person.role)}</td>
                    <td className={tdClass}>{person.lastLoginAt ? date(person.lastLoginAt) : <span className="text-muted italic">Never</span>}</td>
                    <td className={tdNumClass}>{num(person.listings.total)}</td>
                    <td className={tdNumClass}>{num(person.listings.approved)}</td>
                    <td className={tdNumClass}>{num(person.leads.assigned)}</td>
                    <td className={tdNumClass}>{num(person.leads.converted)}</td>
                    <td className={tdNumClass}>{percent(person.leads.conversionRatePercent)}</td>
                    <td className={tdNumClass}>{num(person.leadUploads.uploads)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </>
  );
}
