/** Public feature switches. Each external service is off until its keys are set. */
export const config = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  get cloud() {
    return !!(this.supabaseUrl && this.supabaseAnonKey);
  },
  googleAuth: process.env.NEXT_PUBLIC_AUTH_GOOGLE === "true",
  appleAuth: process.env.NEXT_PUBLIC_AUTH_APPLE === "true",
  /** Set when Stripe keys, prices and the webhook are configured and tested. */
  billing: process.env.NEXT_PUBLIC_BILLING_ENABLED === "true",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
};
