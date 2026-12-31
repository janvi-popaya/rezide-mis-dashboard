"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { readBack } from "@/lib/back";
import { NavLinks } from "./nav-links";

// Highlights the current page. Rendered inside <Suspense>, with plain links as the fallback.
// On a person page, "Users" goes back to the Users view it was opened from (its ?back=…), the same
// as "← Users"; on the Users page it keeps the current dates, search and pages.
export function SideNav() {
  const pathname = usePathname();
  const params = useSearchParams();
  const view = pathname.startsWith("/users/") ? readBack(params.get("back") ?? undefined) : pathname === "/users" ? readBack(params.toString()) : "";

  return <NavLinks pathname={pathname} usersHref={view ? `/users?${view}` : "/users"} />;
}
