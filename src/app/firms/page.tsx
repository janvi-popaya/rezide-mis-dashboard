import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  Card,
  ErrorPanel,
  LoadingPanel,
  PageHeader,
  PageLinks,
  PlanTag,
  tableClass,
  tdClass,
  tdNumClass,
  thClass,
  thNumClass
} from "@/components/ui";
import { num } from "@/lib/format";
import { misGet } from "@/lib/mis";
import type { FirmList } from "@/lib/types";

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default function FirmsPage({ searchParams }: PageProps<"/firms">) {
  return (
    <>
      <PageHeader title="Firms & teams" />
      <Suspense fallback={<LoadingPanel />}>
        <FirmTable searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function FirmTable({ searchParams }: { searchParams: PageProps<"/firms">["searchParams"] }) {
  await connection();
  const params = await searchParams;
  const search = first(params.q)?.trim() ?? "";
  const page = Math.max(1, Number(first(params.page)) || 1);
  const result = await misGet<FirmList>("/firms", { search, page, limit: 25 });

  return (
    <Card>
      <form action="/firms" className="mb-4 flex flex-wrap gap-2" role="search">
        <label htmlFor="firm-search" className="sr-only">
          Search firms
        </label>
        <input
          id="firm-search"
          name="q"
          defaultValue={search}
          placeholder="Search by firm name"
          className="w-72 rounded-control border border-line bg-white px-3 py-2 text-sm outline-none focus:border-ink"
        />
        <button type="submit" className="rounded-control bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft">
          Search
        </button>
        {search ? (
          <Link href="/firms" className="rounded-control px-3 py-2 text-sm text-muted hover:bg-subtle">
            Clear
          </Link>
        ) : null}
      </form>

      {!result.ok ? (
        <ErrorPanel {...result} />
      ) : result.data.firms.length === 0 ? (
        <p className="text-sm text-muted">No firms match.</p>
      ) : (
        <>
          <p className="mb-3 text-xs text-muted">{num(result.data.pagination.totalItems)} firms</p>
          <div className="overflow-x-auto">
            <table className={tableClass}>
              <thead>
                <tr>
                  <th className={thClass}>Firm</th>
                  <th className={thClass}>Plan</th>
                  <th className={thNumClass}>People</th>
                  <th className={thNumClass}>Managers</th>
                  <th className={thNumClass}>Agents</th>
                </tr>
              </thead>
              <tbody>
                {result.data.firms.map((firm) => (
                  <tr key={firm.firmId} className="hover:bg-subtle">
                    <td className={tdClass}>
                      <Link href={`/firms/${firm.firmId}`} className="font-medium text-ink hover:underline">
                        {firm.firmName ?? "(no firm name)"}
                      </Link>
                    </td>
                    <td className={tdClass}>
                      <PlanTag plan={firm.plan} planName={firm.planName} />
                    </td>
                    <td className={tdNumClass}>{num(firm.members)}</td>
                    <td className={tdNumClass}>{num(firm.managers)}</td>
                    <td className={tdNumClass}>{num(firm.agents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PageLinks basePath="/firms" page={result.data.pagination.page} totalPages={result.data.pagination.totalPages} keep={{ q: search || undefined }} />
        </>
      )}
    </Card>
  );
}
