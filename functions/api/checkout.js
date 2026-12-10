// Cloudflare Pages Function: /api/checkout
// Creates a live Stripe Checkout Session for a catering deposit or order.

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: cors });
}

export async function onRequestPost(context) {
  try {
    const env = context.env || {};
    const stripeKey = env.STRIPE_SECRET_KEY;
    if (!stripeKey) {
      return new Response(
        JSON.stringify({ ok: false, error: "STRIPE_SECRET_KEY is not configured in Cloudflare Pages." }),
        { status: 500, headers: { "Content-Type": "application/json", ...cors } }
      );
    }

    const body = await context.request.json();
    const amountUsd = Number(body.amountUsd);
    if (!Number.isFinite(amountUsd) || amountUsd < 1) {
      return new Response(
        JSON.stringify({ ok: false, error: "Valid amountUsd (>= $1) is required." }),
        { status: 400, headers: { "Content-Type": "application/json", ...cors } }
      );
    }

    const unitAmount = Math.round(amountUsd * 100);
    const origin = new URL(context.request.url).origin;
    const successUrl = body.successUrl || `${origin}/?payment=success`;
    const cancelUrl = body.cancelUrl || `${origin}/?payment=cancelled`;
    const description =
      String(body.description || "All The Smoke BBQ & Catering Deposit").slice(0, 200);

    const params = new URLSearchParams();
    params.set("mode", "payment");
    params.set("success_url", successUrl);
    params.set("cancel_url", cancelUrl);
    params.set("line_items[0][price_data][currency]", "usd");
    params.set("line_items[0][price_data][product_data][name]", description);
    params.set("line_items[0][price_data][unit_amount]", String(unitAmount));
    params.set("line_items[0][quantity]", "1");

    if (body.clientEmail && String(body.clientEmail).includes("@")) {
      params.set("customer_email", String(body.clientEmail).trim());
    }
    if (body.leadId) params.set("metadata[leadId]", String(body.leadId));
    if (body.ticketId) params.set("metadata[ticketId]", String(body.ticketId));
    if (body.orderId) params.set("metadata[orderId]", String(body.orderId));
    if (body.clientName) params.set("metadata[clientName]", String(body.clientName).slice(0, 120));

    const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    const data = await stripeRes.json();
    if (!stripeRes.ok) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: data?.error?.message || "Stripe Checkout creation failed",
        }),
        { status: stripeRes.status, headers: { "Content-Type": "application/json", ...cors } }
      );
    }

    return new Response(
      JSON.stringify({ ok: true, url: data.url, sessionId: data.id }),
      { status: 200, headers: { "Content-Type": "application/json", ...cors } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: err?.message || "Checkout error" }),
      { status: 500, headers: { "Content-Type": "application/json", ...cors } }
    );
  }
}
