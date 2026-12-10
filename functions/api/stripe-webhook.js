// Cloudflare Pages Function: /api/stripe-webhook
// Verifies Stripe-Signature and marks leads/orders booked/paid on checkout.session.completed.
import { supabaseRequest } from "./_supabase.js";

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function verifyStripeSignature(rawBody, sigHeader, secret) {
  if (!sigHeader || !secret) return false;
  const parts = sigHeader.split(",").reduce((acc, item) => {
    const [k, v] = item.split("=");
    if (k && v) acc[k.trim()] = v.trim();
    return acc;
  }, {});

  const timestamp = parts.t;
  const v1 = parts.v1;
  if (!timestamp || !v1) return false;

  const ageSeconds = Math.floor(Date.now() / 1000) - Number(timestamp);
  if (!Number.isFinite(ageSeconds) || Math.abs(ageSeconds) > 300) {
    return false;
  }

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuf = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(`${timestamp}.${rawBody}`)
  );
  const expectedHex = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return timingSafeEqual(expectedHex, v1);
}

export async function onRequestPost(context) {
  try {
    const env = context.env || {};
    const secret = env.STRIPE_WEBHOOK_SECRET;
    const rawBody = await context.request.text();
    const sigHeader = context.request.headers.get("stripe-signature");

    if (secret) {
      const valid = await verifyStripeSignature(rawBody, sigHeader, secret);
      if (!valid) {
        return new Response(JSON.stringify({ ok: false, error: "Invalid Stripe signature" }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });
      }
    }

    const event = JSON.parse(rawBody);
    if (event?.type === "checkout.session.completed") {
      const session = event.data?.object || {};
      const meta = session.metadata || {};
      const paidDollars = session.amount_total ? (Number(session.amount_total) / 100).toFixed(2) : null;

      if (meta.leadId) {
        await supabaseRequest(env, "leads", {
          method: "PATCH",
          query: `id=eq.${encodeURIComponent(meta.leadId)}`,
          body: {
            status: "booked",
            ...(paidDollars ? { estimated_total: Number(paidDollars) } : {}),
          },
        });
      }

      if (meta.orderId) {
        await supabaseRequest(env, "orders", {
          method: "PATCH",
          query: `id=eq.${encodeURIComponent(meta.orderId)}`,
          body: { status: "paid" },
        });
      }
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: err?.message || "Webhook error" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
}
