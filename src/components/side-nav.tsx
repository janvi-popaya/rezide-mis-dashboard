"use client";

import { usePathname } from "next/navigation";
import { NavLinks } from "./nav-links";

// Highlights the current page. Rendered inside <Suspense>, with plain links as the fallback.
export function SideNav() {
  return <NavLinks pathname={usePathname()} />;
}
