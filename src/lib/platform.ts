export const platformOptions = [
  { key: "all", label: "All" },
  { key: "web", label: "Web" },
  { key: "app", label: "App" }
] as const;
export type PlatformChoice = (typeof platformOptions)[number]["key"];

/** Reads ?platform=web|app; anything else means all. */
export const toPlatformChoice = (value: string | undefined): PlatformChoice => (value === "web" || value === "app" ? value : "all");

/** Shown where Rezide does not record web or app (registration, plans, last login). */
export const notTrackedNote = "Web/app not recorded yet";
