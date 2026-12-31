import type { ReactNode } from "react";
import { PageHeader } from "@/components/ui";

// Loading placeholders shaped like the pages they stand in for, so nothing jumps when the data
// arrives. Grey bars stand where text and numbers will be.

const bar = "animate-pulse rounded-full bg-subtle";

function Bar({ className }: { className: string }) {
  return <div className={`${bar} ${className}`} />;
}

/** A card outline with a title (and an optional note) placeholder. */
function CardShell({ note = true, children, className = "" }: { note?: boolean; children: ReactNode; className?: string }) {
  return (
    <section className={`flex flex-col rounded-card border border-line bg-white p-6 ${className}`}>
      <Bar className="h-3.5 w-36" />
      {note ? <Bar className="mt-2.5 h-3 w-56" /> : null}
      <div className="mt-5 flex flex-1 flex-col">{children}</div>
    </section>
  );
}

function KpiShell() {
  return (
    <section className="flex flex-col rounded-card border border-line bg-white p-5">
      <Bar className="h-3.5 w-32" />
      <Bar className="mt-5 h-8 w-20" />
    </section>
  );
}

// Column heights for the 12-month chart, so the placeholder reads as a chart.
const columnHeights = ["18%", "24%", "70%", "52%", "34%", "28%", "40%", "22%", "26%", "16%", "24%", "46%"];

function ColumnChartShell() {
  return (
    <div className="flex h-56 items-end gap-3 border-b border-line pt-6">
      {columnHeights.map((height, index) => (
        <div key={index} className="flex h-full flex-1 items-end justify-center">
          <div className="w-full max-w-10 animate-pulse rounded-t-[4px] bg-subtle" style={{ height }} />
        </div>
      ))}
    </div>
  );
}

function DonutShell({ rows }: { rows: number }) {
  return (
    <div className="flex flex-1 flex-wrap items-center justify-center gap-x-8 gap-y-6">
      <div className="size-[200px] animate-pulse rounded-full border-[32px] border-subtle" />
      <div className="grid min-w-[230px] gap-4">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="flex items-center gap-3">
            <Bar className="size-2.5" />
            <Bar className="h-3 w-24" />
            <Bar className="ml-auto h-3 w-10" />
          </div>
        ))}
      </div>
    </div>
  );
}

function TableShell({ columns, rows }: { columns: number; rows: number }) {
  const grid = { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` };

  return (
    <div>
      <div className="grid gap-6 border-b border-line pb-3" style={grid}>
        {Array.from({ length: columns }, (_, index) => (
          <Bar key={index} className={`h-3 w-16 ${index === columns - 1 ? "justify-self-end" : ""}`} />
        ))}
      </div>
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className="grid items-center gap-6 border-b border-line py-4" style={grid}>
          {Array.from({ length: columns }, (_, index) => (
            <Bar key={index} className={`h-3.5 ${index === 0 ? "w-40" : index === columns - 1 ? "w-32 justify-self-end" : "w-28"}`} />
          ))}
        </div>
      ))}
    </div>
  );
}

function TilesShell({ count, note = false }: { count: number; note?: boolean }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-3">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="rounded-xl border border-line bg-white px-4 py-3.5">
          <Bar className="h-3 w-20" />
          <Bar className="mt-2.5 h-6 w-14" />
          {note ? <Bar className="mt-2.5 h-3 w-24" /> : null}
        </div>
      ))}
    </div>
  );
}

/** The Users page while it loads: fixed totals, the chart, then the date-range section. */
export function UsersSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      {/* The platform dropdown is hidden for now; add <Bar className="h-9 w-36" /> back with it. */}
      <PageHeader title="Users" />
      <div className="grid gap-5">
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((key) => (
            <KpiShell key={key} />
          ))}
        </div>

        <CardShell>
          <ColumnChartShell />
        </CardShell>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-8">
          <h2 className="text-lg leading-tight font-bold tracking-tight text-ink">Selected period</h2>
          <Bar className="h-9 w-52" />
        </div>

        <CardShell note={false}>
          <div className="grid divide-line overflow-hidden rounded-xl border border-line md:grid-cols-3 md:divide-x">
            {[0, 1, 2].map((key) => (
              <div key={key} className="px-5 py-4">
                <Bar className="h-3 w-28" />
                <Bar className="mt-2.5 h-6 w-12" />
                <Bar className="mt-2.5 h-3 w-40" />
              </div>
            ))}
          </div>
        </CardShell>

        <div className="grid gap-5 lg:grid-cols-2">
          <CardShell>
            <DonutShell rows={4} />
          </CardShell>
          <CardShell>
            <DonutShell rows={2} />
          </CardShell>
        </div>

        <CardShell note={false}>
          <TableShell columns={5} rows={6} />
        </CardShell>

        <CardShell>
          <TableShell columns={3} rows={6} />
        </CardShell>
      </div>
    </div>
  );
}

/** One person's page while it loads: details, listings and lead uploads, leads, time spent, activity. */
export function PersonSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <Bar className="mb-3 h-3.5 w-16" />
      <header className="mb-7 flex flex-wrap items-center gap-3">
        <Bar className="h-7 w-56" />
        <Bar className="h-6 w-20" />
        <Bar className="h-6 w-16" />
      </header>
      <div className="grid gap-5">
        <section className="rounded-card border border-line bg-white p-6">
          <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-x-6 gap-y-4">
            {[0, 1, 2, 3].map((key) => (
              <div key={key}>
                <Bar className="h-3 w-16" />
                <Bar className="mt-2 h-3.5 w-36" />
              </div>
            ))}
            <div className="col-span-full">
              <Bar className="h-3 w-20" />
              <Bar className="mt-2 h-3.5 w-72" />
            </div>
          </div>
        </section>

        <div className="grid gap-5 xl:grid-cols-2">
          <CardShell note={false}>
            <TilesShell count={5} />
          </CardShell>
          <CardShell note={false}>
            <TilesShell count={5} />
          </CardShell>
        </div>

        <CardShell note={false}>
          <TilesShell count={4} />
          <div className="mt-5 grid gap-2.5">
            {["90%", "65%", "45%", "30%"].map((width, index) => (
              <div key={index} className="grid grid-cols-[160px_1fr_56px] items-center gap-3">
                <Bar className="h-3 w-24" />
                <div className="h-2.5 rounded-full bg-subtle/60">
                  <div className={`${bar} h-2.5`} style={{ width }} />
                </div>
                <Bar className="ml-auto h-3 w-8" />
              </div>
            ))}
          </div>
        </CardShell>

        <section className="rounded-card border border-line bg-white p-6">
          <div className="flex items-center gap-3">
            <Bar className="h-3.5 w-36" />
            <Bar className="h-9 w-28" />
          </div>
          <div className="mt-5">
            <TilesShell count={5} note />
          </div>
        </section>

        <CardShell note={false}>
          <div className="flex gap-2">
            {["w-10", "w-16", "w-18", "w-16", "w-20", "w-40", "w-36"].map((width, key) => (
              <div key={key} className={`h-8 ${width} animate-pulse rounded-lg bg-subtle`} />
            ))}
          </div>
          <div className="mt-5 grid">
            {[0, 1, 2, 3, 4].map((key) => (
              <div key={key} className="flex items-center gap-4 border-b border-line py-3.5">
                <Bar className="h-3 w-24" />
                <Bar className="h-3.5 w-64" />
                <Bar className="ml-auto h-3 w-20" />
              </div>
            ))}
          </div>
        </CardShell>
      </div>
    </div>
  );
}
