/**
 * Membership config. Prices and limits live here so they can change without touching features.
 * Paid features unlock only from a server-verified subscription row (written by the Stripe webhook).
 */

export type PlanKey = "free" | "pro";

export interface PlanLimits {
  habits: number;
  routines: number;
  /** Progress ranges (in days; 0 = all time) available on the plan. */
  ranges: number[];
  advancedChallenges: boolean;
  coach: boolean;
  integrations: boolean;
}

export const LIMITS: Record<PlanKey, PlanLimits> = {
  free: { habits: 8, routines: 3, ranges: [7, 30, 90], advancedChallenges: false, coach: false, integrations: false },
  pro: { habits: 100, routines: 100, ranges: [7, 30, 90, 365, 0], advancedChallenges: true, coach: true, integrations: true },
};

export const PRICING = {
  monthly: Number(process.env.NEXT_PUBLIC_PRICE_MONTHLY ?? 7.99),
  yearly: Number(process.env.NEXT_PUBLIC_PRICE_YEARLY ?? 59.99),
};

export const FREE_FEATURES = ["Workout logging", "Manual sleep tracking", "Basic habit tracking (up to 8 habits)", "Daily dashboard", "Dream Score", "Progress reports (7, 30 and 90 days)", "7-Day Reset and 21-Day Momentum challenges"];

export const PRO_FEATURES = [
  "Advanced analytics (1 year and all time)",
  "Unlimited custom routines",
  "Unlimited habits",
  "30, 60 and 90-day challenges",
  "Dreamr Coach (AI), when available",
  "Supported wearable integrations, as they launch",
];

export const isProStatus = (status: string | null | undefined) => status === "active" || status === "trialing" || status === "past_due";
