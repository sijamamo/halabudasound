import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "npm:stripe@17.5.0";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
  apiVersion: "2024-12-18.acacia"
});

const supabase = createClient(
  Deno.env.get("SUPABASE_URL") || "",
  getSupabaseServiceRoleKey()
);

Deno.serve(async (request) => {
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET") || "";
  const rawBody = await request.text();

  let event: Stripe.Event;

  try {
    event = await stripe.webhooks.constructEventAsync(rawBody, signature || "", webhookSecret);
  } catch (error) {
    console.error("Stripe webhook signature failed:", error);
    return new Response("Invalid signature", { status: 400 });
  }

  try {
    const { error: eventInsertError } = await supabase
      .from("payment_events")
      .insert({
        stripe_event_id: event.id,
        event_type: event.type,
        payload: event
      });

    if (eventInsertError) {
      if (eventInsertError.code === "23505") {
        return new Response("duplicate", { status: 200 });
      }
      throw eventInsertError;
    }

    if (event.type === "checkout.session.completed") {
      await handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session);
    }

    return new Response("ok", { status: 200 });
  } catch (error) {
    console.error("Stripe webhook handler failed:", error);
    return new Response("Webhook handler failed", { status: 500 });
  }
});

async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const metadata = session.metadata || {};
  const userId = metadata.user_id || session.client_reference_id;
  const paymentKind = metadata.payment_kind;
  const planType = metadata.plan_type;
  const amount = Number(metadata.amount || 0);
  const currency = metadata.currency || "USD";

  if (!userId || !paymentKind || !Number.isFinite(amount) || amount <= 0) {
    throw new Error("Stripe session metadata is incomplete");
  }

  if (paymentKind === "distribution") {
    await supabase.from("purchases").insert({
      user_id: userId,
      plan_type: planType,
      status: "paid",
      price: amount,
      currency,
      paid_at: new Date().toISOString(),
      stripe_checkout_session_id: session.id,
      payment_provider: "stripe",
      payment_id: session.payment_intent || session.id
    });
    return;
  }

  if (paymentKind === "mixing_mastering") {
    await supabase.from("service_orders").insert({
      user_id: userId,
      service_type: "mixing_mastering",
      plan_type: planType,
      status: "paid",
      price: amount,
      currency,
      customer_name: metadata.customer_name || null,
      customer_avatar: metadata.customer_avatar || null,
      deadline_text: planType === "halabuda_mix" ? "1–3 дня" : "4–7 дней",
      paid_at: new Date().toISOString(),
      stripe_checkout_session_id: session.id,
      payment_provider: "stripe",
      payment_id: session.payment_intent || session.id
    });
    return;
  }

  if (paymentKind === "topup") {
    await supabase.from("balance_transactions").insert({
      user_id: userId,
      amount,
      currency,
      transaction_type: "topup",
      status: "paid",
      stripe_checkout_session_id: session.id,
      payment_provider: "stripe",
      payment_id: session.payment_intent || session.id
    });

    await supabase.rpc("increment_user_balance", {
      p_user_id: userId,
      p_amount: amount
    });
  }
}

function getSupabaseServiceRoleKey() {
  const legacyValue = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacyValue) return legacyValue;

  const secretKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (!secretKeys) return "";

  try {
    const parsed = JSON.parse(secretKeys);
    return parsed.default || Object.values(parsed)[0] || "";
  } catch {
    return "";
  }
}
