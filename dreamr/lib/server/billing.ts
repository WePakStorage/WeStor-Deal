import "server-only";
import Stripe from "stripe";
import { config } from "../config";
import { supabaseAdmin, supabaseServer } from "../supabase-server";

/** Billing is live only when every piece is configured. Paid features never unlock otherwise. */
export function billingReady(): { ok: true; stripe: Stripe } | { ok: false; reason: string } {
  if (!config.billing) return { ok: false, reason: "Dreamr Pro isn't on sale yet." };
  if (!config.cloud) return { ok: false, reason: "Accounts aren't enabled on this site." };
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || !process.env.STRIPE_PRICE_MONTHLY || !process.env.STRIPE_PRICE_YEARLY || !process.env.STRIPE_WEBHOOK_SECRET || !process.env.SUPABASE_SERVICE_ROLE_KEY)
    return { ok: false, reason: "Billing isn't fully configured on this server." };
  return { ok: true, stripe: new Stripe(key) };
}

export async function currentUser() {
  const sb = await supabaseServer();
  const { data } = await sb.auth.getUser();
  return data.user;
}

/** Write the subscription row from Stripe's view of the subscription. Service role only. */
export async function syncSubscription(sub: Stripe.Subscription, userIdHint?: string | null) {
  const admin = supabaseAdmin();
  const customer = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  let userId = userIdHint ?? (sub.metadata?.user_id || null);
  if (!userId) {
    const { data } = await admin.from("subscriptions").select("user_id").eq("stripe_customer_id", customer).maybeSingle();
    userId = data?.user_id ?? null;
  }
  if (!userId) throw new Error(`No Dreamr user for Stripe customer ${customer}`);
  const item = sub.items.data[0];
  const price = item?.price;
  const periodEnd = (item as unknown as { current_period_end?: number })?.current_period_end ?? (sub as unknown as { current_period_end?: number }).current_period_end;
  const plan = sub.status === "canceled" || sub.status === "incomplete_expired" || sub.status === "unpaid" ? "free" : "pro";
  const { error } = await admin.from("subscriptions").upsert({
    user_id: userId,
    status: sub.status,
    plan,
    interval: price?.recurring?.interval === "year" ? "year" : price?.recurring?.interval === "month" ? "month" : null,
    price_id: price?.id ?? null,
    stripe_customer_id: customer,
    stripe_subscription_id: sub.id,
    current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
    cancel_at_period_end: sub.cancel_at_period_end,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}
