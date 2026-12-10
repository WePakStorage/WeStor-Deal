import { NextResponse } from "next/server";
import { z } from "zod";
import { config } from "@/lib/config";
import { billingReady, currentUser } from "@/lib/server/billing";
import { supabaseAdmin } from "@/lib/supabase-server";

const Body = z.object({ interval: z.enum(["month", "year"]) });

export async function POST(req: Request) {
  const b = billingReady();
  if (!b.ok) return NextResponse.json({ error: b.reason }, { status: 503 });
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose monthly or yearly." }, { status: 400 });

  const admin = supabaseAdmin();
  const { data: existing } = await admin.from("subscriptions").select("stripe_customer_id,status,plan").eq("user_id", user.id).maybeSingle();
  if (existing?.plan === "pro" && ["active", "trialing", "past_due"].includes(existing.status)) return NextResponse.json({ error: "You already have Dreamr Pro." }, { status: 409 });

  let customer = existing?.stripe_customer_id as string | undefined;
  if (!customer) {
    const c = await b.stripe.customers.create({ email: user.email ?? undefined, metadata: { user_id: user.id } });
    customer = c.id;
    await admin.from("subscriptions").upsert({ user_id: user.id, status: "none", plan: "free", stripe_customer_id: customer, updated_at: new Date().toISOString() });
  }
  const session = await b.stripe.checkout.sessions.create({
    mode: "subscription",
    customer,
    client_reference_id: user.id,
    line_items: [{ price: parsed.data.interval === "year" ? process.env.STRIPE_PRICE_YEARLY! : process.env.STRIPE_PRICE_MONTHLY!, quantity: 1 }],
    subscription_data: { metadata: { user_id: user.id } },
    allow_promotion_codes: true,
    success_url: `${config.siteUrl}/app/membership?checkout=success`,
    cancel_url: `${config.siteUrl}/app/membership`,
  });
  return NextResponse.json({ url: session.url });
}
