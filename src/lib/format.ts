import type { Plan } from "./types";

const timeZone = "Asia/Kolkata";

export const num = (value: number | null | undefined): string =>
  Number(value ?? 0).toLocaleString("en-IN");

export const date = (value: string | null | undefined): string =>
  value
    ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone })
    : "—";

export const dateTime = (value: string | null | undefined): string =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone
      })
    : "—";

export const monthLabel = (month: string): string =>
  new Date(`${month}-15T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" });

export const percent = (value: number | null | undefined): string =>
  value === null || value === undefined ? "—" : `${Math.round(value * 10) / 10}%`;

export const duration = (ms: number | null | undefined): string => {
  if (!ms) {
    return "0 min";
  }

  const minutes = Math.round(ms / 60_000);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
};

const capitalise = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

export const planLabel = (plan: Plan, planName: string | null): string =>
  plan === "paid" ? `Paid${planName ? ` · ${capitalise(planName)}` : ""}` : plan === "free" ? "Free" : "Not set";

export const roleLabel = (role: string, isOwner = false): string =>
  isOwner ? "Owner" : role === "manager" ? "Manager" : role === "agent" ? "Agent" : capitalise(role);

export const signupStepLabel: Record<string, string> = {
  mobile_verified: "Stopped after verifying mobile",
  name_completed: "Stopped after entering name",
  work_profile_completed: "Stopped after work profile",
  not_started: "No step recorded"
};

export const nameOrDash = (name: string | null | undefined): string => name?.trim() || "(no name)";

export const count = (value: number, one: string, many: string): string => `${num(value)} ${value === 1 ? one : many}`;
