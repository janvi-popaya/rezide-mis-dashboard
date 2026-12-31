// Shapes of the MIS API responses (rezide_mis_service). Dates arrive as ISO strings.

export type Plan = "paid" | "free" | "not_set";

export interface UserMetrics {
  total: number;
  byRole: Record<string, number>;
  byPlan: { paid: number; free: number; notSet: number };
  byPlanName: Record<string, number>;
  newUsersByMonth: { month: string; total: number; manager: number; agent: number }[];
  onboarding: { completed: number; notCompleted: number };
  incompleteSignups: { total: number; byStep: Record<string, number> } | null;
  /** Registered firms (owner marked, firm status complete); with a date range, created in it. */
  firms: {
    total: number;
    byPlanName: Record<string, number>;
    newByMonth: { month: string; total: number }[];
    /** Owner marked, firm status draft: the account was not created. Same date rule as total. */
    notRegistered: number;
    subscriptions: SubscriptionMetrics;
  } | null;
}

export interface SubscriptionCount {
  firms: number;
  /** Owner accounts in those firms. */
  owners: number;
  /** Firms on a trial (subscription "Trial"). */
  trial: number;
  /** Firms on a paid plan (subscription "subscribed"). */
  paid: number;
}

/**
 * Subscriptions of the same firms as the plan counts, from brokers.subscription (trial or paid) and
 * brokers.expiryDate, at asOf or at the end of the range.
 */
export interface SubscriptionMetrics {
  asOf: string;
  /** Expiry date still ahead: trial or plan running. */
  active: SubscriptionCount;
  /** Expiry date passed: trial or plan ran out. */
  expired: SubscriptionCount;
  /** No expiry date recorded. */
  none: SubscriptionCount;
  /** Firms whose expiry date falls in the date range; null without a range. */
  expiredInRange: number | null;
}

export interface ActivityCounts {
  total: number;
  active: number;
  inactive: number;
  loggedInAfterRange: number;
  neverLoggedIn: number;
}

export interface UserActivityReport {
  summary: ActivityCounts;
  byRole: Record<string, ActivityCounts>;
  activeUsers: {
    userId: string;
    name: string | null;
    role: string;
    firmId: string | null;
    firmName: string | null;
    lastLoginAt: string;
  }[];
  pagination: Pagination;
}

/** A firm registered (owner marked, firm status complete) in the date range. */
export interface NewFirm {
  firmId: string;
  firmName: string | null;
  ownerNames: string[];
  /** free, classic, advanced, custom, or null when no plan is set. */
  planName: string | null;
  subscription: "trial" | "paid" | null;
  expiryDate: string | null;
  registeredAt: string | null;
}

export interface NewFirmsReport {
  /** Newest first. */
  firms: NewFirm[];
  pagination: Pagination;
}

export interface Pagination {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface FirmSummary {
  firmId: string;
  firmName: string | null;
  plan: Plan;
  planName: string | null;
  members: number;
  managers: number;
  agents: number;
}

export interface FirmList {
  firms: FirmSummary[];
  pagination: Pagination;
}

export interface ListingCounts {
  total: number;
  approved: number;
  pending: number;
  rejected: number;
  other: number;
}

export interface LeadCounts {
  assigned: number;
  converted: number;
  conversionRatePercent: number | null;
}

export interface LeadUploadCounts {
  uploads: number;
  totalLeads: number;
  completed: number;
  processing: number;
  failed: number;
}

export interface TeamNode {
  userId: string;
  name: string | null;
  role: string;
  isOwner: boolean;
  lastLoginAt: string | null;
  listings: ListingCounts;
  leads: LeadCounts;
  leadUploads: LeadUploadCounts;
  team: TeamNode[];
}

export interface TeamReport {
  firmId: string;
  firmName: string | null;
  plan: Plan;
  planName: string | null;
  viewerScope: "all_firms" | "firm" | "team" | "self";
  totals: { members: number; managers: number; agents: number; unmatchedReportingLines: number };
  members: TeamNode[];
}

export interface SessionMetrics {
  /** People with at least one session in the range. */
  users: number;
  total: number;
  active: number;
  ended: number;
  timedOut: number;
  totalDurationMs: number;
  averageDurationMs: number | null;
}

export interface SessionDay {
  date: string;
  sessions: number;
  users: number;
  totalDurationMs: number;
}

export interface SessionUserTime {
  userId: string;
  name: string | null;
  sessions: number;
  totalDurationMs: number;
  webDurationMs: number;
  appDurationMs: number;
}

export type SessionReport = SessionMetrics & {
  byPlatform: Record<"web" | "app", SessionMetrics>;
  byDay: SessionDay[];
  topUsers: SessionUserTime[];
};

export interface UserDetailReport {
  user: {
    userId: string;
    name: string | null;
    role: string;
    isOwner: boolean;
    firmId: string | null;
    firmName: string | null;
    plan: Plan;
    planName: string | null;
    lastLoginAt: string | null;
    createdAt: string | null;
    reportsTo: { userId: string | null; name: string | null } | null;
  };
  directReports: { userId: string; name: string | null; role: string }[];
  listings: ListingCounts;
  leads: LeadCounts & { byStage: { stage: string; count: number }[] };
  leadUploads: LeadUploadCounts;
  broadcasts: { total: number };
  sessions: (SessionMetrics & { byPlatform: Record<"web" | "app", SessionMetrics> }) | null;
}

export type ActivityKind =
  | "logged_in"
  | "session_started"
  | "session_ended"
  | "page_viewed"
  | "step"
  | "action"
  | "lead_added"
  | "lead_assigned"
  | "listing_added"
  | "listing_status_changed"
  | "lead_upload"
  | "broadcast_sent";

export interface ActivityEntry {
  at: string;
  kind: ActivityKind;
  platform: "web" | "app" | null;
  target: { kind: string; id: string } | null;
  details: Record<string, unknown>;
}

export interface ActivityPage {
  user: { userId: string; name: string | null };
  dateRange: { from: string; to: string };
  items: ActivityEntry[];
  nextCursor: string | null;
}
