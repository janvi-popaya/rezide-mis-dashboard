import Link from "next/link";
import type { ComponentType, SVGProps } from "react";
import { BuildingIcon, ClockIcon, HomeIcon, LeadsIcon, MegaphoneIcon, UploadIcon, UsersIcon } from "@/components/icons";

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

// Modules are added one at a time, as sir approves them. The rest are shown as coming soon.
const modules: { href: string; label: string; icon: Icon }[] = [{ href: "/users", label: "Users", icon: UsersIcon }];
const comingSoon: { label: string; icon: Icon }[] = [
  { label: "Firms & teams", icon: BuildingIcon },
  { label: "Leads", icon: LeadsIcon },
  { label: "Listings", icon: HomeIcon },
  { label: "Lead uploads", icon: UploadIcon },
  { label: "Broadcasts", icon: MegaphoneIcon },
  { label: "Sessions", icon: ClockIcon }
];

/** `usersHref` is where "Users" leads, e.g. back to the dates and pages last used on it. */
export function NavLinks({ pathname, usersHref = "/users" }: { pathname: string | null; usersHref?: string }) {
  return (
    <nav className="mt-6 flex flex-col gap-1 text-sm">
      <p className="mb-1 px-3 text-[11px] font-semibold tracking-wider text-faint uppercase">Reports</p>
      {modules.map(({ href, label, icon: ModuleIcon }) => {
        const active = pathname !== null && (pathname === href || pathname.startsWith(`${href}/`));

        return (
          <Link
            key={href}
            href={href === "/users" ? usersHref : href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium transition-colors ${active ? "bg-ink text-white" : "text-ink hover:bg-subtle"}`}
          >
            <ModuleIcon />
            {label}
          </Link>
        );
      })}
      <p className="mt-6 mb-1 px-3 text-[11px] font-semibold tracking-wider text-faint uppercase">Coming soon</p>
      {comingSoon.map(({ label, icon: ModuleIcon }) => (
        <span key={label} className="flex cursor-default items-center gap-3 rounded-lg px-3 py-2.5 text-faint">
          <ModuleIcon />
          {label}
        </span>
      ))}
    </nav>
  );
}
