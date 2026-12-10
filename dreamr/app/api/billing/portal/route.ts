import { NextResponse } from "next/server";
import { config } from "@/lib/config";
import { billingReady, currentUser } from "@/lib/server/billing";
import { supabaseAdmin } from "@/lib/supabase-server";

export async function POST() {
  const b = billingReady();
  if (!b.ok) return NextResponse.json({ error: b.reason }, { status: 503 });
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { data } = await supabaseAdmin().from("subscriptions").select("stripe_customer_id").eq("user_id", user.id).maybeSingle();
  if (!data?.stripe_customer_id) return NextResponse.json({ error: "No subscription found." }, { status: 404 });
  const s = await b.stripe.billingPortal.sessions.create({ customer: data.stripe_customer_id, return_url: `${config.siteUrl}/app/membership` });
  return NextResponse.json({ url: s.url });
}
