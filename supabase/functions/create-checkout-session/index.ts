import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "npm:stripe@17.5.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
  apiVersion: "2024-12-18.acacia"
});

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseAnonKey = getSupabaseKey("anon") || "";
    const authHeader = request.headers.get("Authorization") || "";
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      return json({ error: "Unauthorized" }, 401);
    }

    const body = await request.json();
    const paymentKind = String(body.paymentKind || "");
    const planType = String(body.planType || "");
    const title = String(body.title || "Halabuda Sound");
    const amount = Number(body.amount);
    const currency = String(body.currency || "USD").toLowerCase();
    const successUrl = String(body.successUrl || "");
    const cancelUrl = String(body.cancelUrl || "");

    if (!["distribution", "mixing_mastering", "topup"].includes(paymentKind)) {
      return json({ error: "Invalid payment kind" }, 400);
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      return json({ error: "Invalid amount" }, 400);
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      client_reference_id: userData.user.id,
      customer_email: userData.user.email || undefined,
      success_url: successUrl || `${new URL(request.url).origin}/#profile`,
      cancel_url: cancelUrl || `${new URL(request.url).origin}/#profile`,
      line_items: [
        {
          price_data: {
            currency,
            product_data: {
              name: title
            },
            unit_amount: Math.round(amount * 100)
          },
          quantity: 1
        }
      ],
      metadata: {
        user_id: userData.user.id,
        user_email: userData.user.email || "",
        payment_kind: paymentKind,
        plan_type: planType,
        title,
        amount: String(amount),
        currency: currency.toUpperCase(),
        customer_name: String(body.customerName || ""),
        customer_avatar: String(body.customerAvatar || "")
      }
    });

    return json({ url: session.url });
  } catch (error) {
    console.error("create-checkout-session failed:", error);
    return json({ error: error.message || "Checkout failed" }, 500);
  }
});

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json"
    }
  });
}

function getSupabaseKey(kind: "anon" | "service_role") {
  const legacyName = kind === "anon" ? "SUPABASE_ANON_KEY" : "SUPABASE_SERVICE_ROLE_KEY";
  const legacyValue = Deno.env.get(legacyName);
  if (legacyValue) return legacyValue;

  const keyBundleName = kind === "anon" ? "SUPABASE_PUBLISHABLE_KEYS" : "SUPABASE_SECRET_KEYS";
  const keyBundle = Deno.env.get(keyBundleName);
  if (!keyBundle) return "";

  try {
    const parsed = JSON.parse(keyBundle);
    return parsed.default || Object.values(parsed)[0] || "";
  } catch {
    return "";
  }
}
