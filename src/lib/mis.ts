// Server-side MIS client. Runs only in Server Components: the token never reaches the browser.
//
// Which token is sent to MIS, in order:
// 1. The Rezide login's HttpOnly `accessToken` cookie, when the dashboard is on a Rezide domain.
// 2. MIS_ACCESS_TOKEN: one fixed token set on the server (e.g. in Vercel), used for everyone while
//    the dashboard has no login of its own. It stays on the server and is never sent to the browser.
// 3. In development only, MIS_DEV_ACCESS_TOKEN from .env.local.
// Both tokens are made by `npm run dev:dashboard-token` in rezide_mis_service.
import { cookies } from "next/headers";

export type MisResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; code: string; message: string };

const baseUrl = (): string =>
  (process.env.MIS_API_URL ?? "http://localhost:3002/v1/mis").replace(/\/+$/u, "");

const readToken = async (): Promise<string | undefined> => {
  const fromCookie = (await cookies()).get("accessToken")?.value;

  if (fromCookie) {
    return fromCookie;
  }

  if (process.env.MIS_ACCESS_TOKEN) {
    return process.env.MIS_ACCESS_TOKEN;
  }

  return process.env.NODE_ENV === "production" ? undefined : process.env.MIS_DEV_ACCESS_TOKEN;
};

export const misGet = async <T>(
  path: string,
  query: Record<string, string | number | undefined> = {}
): Promise<MisResult<T>> => {
  const url = new URL(`${baseUrl()}${path}`);

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  const token = await readToken();
  let response: Response;

  try {
    response = await fetch(url, {
      headers: token === undefined ? {} : { Authorization: `Bearer ${token}` },
      cache: "no-store"
    });
  } catch {
    return {
      ok: false,
      status: 503,
      code: "MIS_UNAVAILABLE",
      message: "The MIS service is not reachable. Is it running?"
    };
  }

  const body = (await response.json().catch(() => null)) as {
    success?: boolean;
    data?: T;
    code?: string;
    message?: string;
    errors?: { field?: string; message: string }[];
  } | null;

  if (!response.ok || body?.success !== true) {
    const details = body?.errors?.map(({ field, message }) => (field ? `${field}: ${message}` : message));

    return {
      ok: false,
      status: response.status,
      code: body?.code ?? "INTERNAL_ERROR",
      message: [body?.message ?? "The request failed.", ...(details ?? [])].join(" ")
    };
  }

  return { ok: true, data: body.data as T };
};
