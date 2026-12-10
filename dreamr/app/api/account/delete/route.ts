import { NextResponse } from "next/server";
import Stripe from "stripe";
import { config } from "@/lib/config";
import { currentUser } from "@/lib/server/billing";
import { supabaseAdmin } from "@/lib/supabase-server";

/**
 * Permanently delete the signed-in user's account. Deleting the auth user cascades to every
 * Dreamr table (all rows reference auth.users with ON DELETE CASCADE). Any live Stripe
 * subscription is cancelled first so the user isn't billed again.
 */
export async function POST() {
  if (!config.cloud) return NextResponse.json({ error: "Accounts aren't enabled on this site." }, { status: 400 });
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return NextResponse.json({ error: "Account deletion isn't configured on this server. Contact support." }, { status: 503 });
  const admin = supabaseAdmin();

  const { data: sub } = await admin.from("subscriptions").select("stripe_subscription_id,status").eq("user_id", user.id).maybeSingle();
  if (sub?.stripe_subscription_id && !["canceled", "incomplete_expired"].includes(sub.status)) {
    if (!process.env.STRIPE_SECRET_KEY) return NextResponse.json({ error: "Your subscription couldn't be cancelled automatically. Contact support before deleting." }, { status: 503 });
    try {
      await new Stripe(process.env.STRIPE_SECRET_KEY).subscriptions.cancel(sub.stripe_subscription_id);
    } catch {
      return NextResponse.json({ error: "Your subscription couldn't be cancelled. Try again, or cancel it in Manage subscription first." }, { status: 502 });
    }
  }
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return NextResponse.json({ error: "Couldn't delete your account. Try again." }, { status: 500 });
  return NextResponse.json({ deleted: true });
}
