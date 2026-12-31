// The Users page's dates, platform and page numbers, carried to a person page as ?back=… so that
// "← Users" returns to the same view instead of today.

const keptKeys = ["from", "to", "platform", "page", "firmsPage", "firmsSearch"] as const;
const safeValue = /^[\w-]{1,20}$/u;
// The firms search is free text; it is only ever put back into a query string, so any text is safe.
const isSafe = (key: string, value: string): boolean => (key === "firmsSearch" ? value.length <= 100 : safeValue.test(value));

/** The Users page values as a query string, e.g. "from=2023-11-01&to=2026-12-30&firmsPage=2". */
export const usersViewQuery = (values: Partial<Record<(typeof keptKeys)[number], string | undefined>>): string =>
  new URLSearchParams(keptKeys.flatMap((key) => (values[key] && isSafe(key, values[key]) ? [[key, values[key]]] : []))).toString();

/** A person page link that remembers the Users view. */
export const personHref = (userId: string, back: string): string => `/users/${userId}${back ? `?back=${encodeURIComponent(back)}` : ""}`;

/** The ?back value from the address, keeping only the known Users values (anything else is dropped). */
export const readBack = (value: string | undefined): string => {
  if (!value) {
    return "";
  }
  const params = new URLSearchParams(value);
  return usersViewQuery(Object.fromEntries(keptKeys.map((key) => [key, params.get(key) ?? undefined])));
};
