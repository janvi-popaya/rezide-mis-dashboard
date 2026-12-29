"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { PillSelect } from "@/components/pill-select";
import { platformOptions, type PlatformChoice } from "@/lib/platform";

const options = platformOptions.map(({ key, label }) => ({ value: key, label: label === "All" ? "All platforms" : label }));

/** All / Web / App dropdown. Changing it reloads the page with ?platform=…, keeping the dates. */
export function PlatformSelect({ active }: { active: PlatformChoice }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  return (
    <PillSelect
      label="Platform"
      value={active}
      options={options}
      disabled={pending}
      onChange={(value) => {
        const query = new URLSearchParams(searchParams.toString());
        query.delete("page");
        if (value === "all") {
          query.delete("platform");
        } else {
          query.set("platform", value);
        }
        startTransition(() => router.push(`${pathname}${query.size > 0 ? `?${query.toString()}` : ""}`, { scroll: false }));
      }}
    />
  );
}
