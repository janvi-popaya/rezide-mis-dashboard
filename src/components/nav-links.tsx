import Link from "next/link";

// Modules are added one at a time, as sir approves them. The rest are shown as coming soon.
const modules = [
  { href: "/users", label: "Users" },
  { href: "/firms", label: "Firms & teams" }
];
const comingSoon = ["Leads", "Listings", "Lead uploads", "Broadcasts", "Sessions"];

export function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav className="mt-5 flex flex-col gap-0.5 text-sm">
      <p className="mb-1 px-3 text-[11px] font-medium tracking-wider text-faint uppercase">Reports</p>
      {modules.map(({ href, label }) => {
        const active = pathname !== null && (pathname === href || pathname.startsWith(`${href}/`));

        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`rounded-control px-3 py-2 font-medium transition-colors ${
              active ? "bg-ink text-white" : "text-muted hover:bg-subtle hover:text-ink"
            }`}
          >
            {label}
          </Link>
        );
      })}
      <p className="mt-6 mb-1 px-3 text-[11px] font-medium tracking-wider text-faint uppercase">Coming soon</p>
      {comingSoon.map((label) => (
        <span key={label} className="cursor-default px-3 py-1.5 text-faint">
          {label}
        </span>
      ))}
    </nav>
  );
}
