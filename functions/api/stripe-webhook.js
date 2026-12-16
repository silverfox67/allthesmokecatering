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

      // Send branded Brevo payment alert to Marion (and BCC Todd)
      const apiKey = env.BREVO_API_KEY || env.BREVO_KEY || env.BREVO_TOKEN || env.SENDINBLUE_API_KEY;
      if (apiKey) {
        try {
          const payerEmail = session.customer_details?.email || session.customer_email || meta.clientEmail || "Unknown";
          const payerName = session.customer_details?.name || meta.clientName || payerEmail;
          const refLabel = meta.ticketId || meta.orderId || meta.leadId || session.id || "Stripe Checkout";
          const amountLabel = paidDollars
            ? `$${Number(paidDollars).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
            : "Paid";

          await fetch("https://api.brevo.com/v3/smtp/email", {
            method: "POST",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
              "api-key": apiKey,
            },
            body: JSON.stringify({
              sender: {
                name: "All The Smoke Dispatch",
                email: env.BREVO_SENDER_EMAIL || "info@allthesmokecatering.com",
              },
              to: [{ email: "boldenmarion83@gmail.com", name: "Marion Bolden" }],
              bcc: [{ email: "todddavis923@gmail.com", name: "Todd Davis" }],
              subject: `💰 Stripe Payment Received: ${amountLabel} from ${payerName}`,
              htmlContent: `
                <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #141210; color: #F5F5F4; border: 2px solid #EA580C; border-radius: 12px; overflow: hidden;">
                  <div style="background: #0A0A0A; padding: 16px 20px; border-bottom: 1px solid #292524;">
                    <p style="margin: 0; color: #FF8C38; font-size: 11px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.8px;">
                      ★ Stripe Payment Confirmed ★
                    </p>
                    <h2 style="margin: 4px 0 0 0; color: #FFFFFF; font-size: 20px;">
                      ${amountLabel} Received
                    </h2>
                  </div>
                  <div style="padding: 20px; font-size: 14px; line-height: 1.6;">
                    <p style="margin: 0 0 12px 0;"><strong>Client:</strong> ${payerName} (${payerEmail})</p>
                    <p style="margin: 0 0 12px 0;"><strong>Reference:</strong> ${refLabel}</p>
                    <p style="margin: 0 0 18px 0; color: #A8A29E;">Your Leads Pipeline &amp; Calendar have been updated automatically.</p>
                    <a href="https://allthesmokecatering.com/admin/" style="display: inline-block; background: #EA580C; color: #FFFFFF; padding: 12px 20px; border-radius: 8px; font-weight: bold; text-decoration: none;">
                      Open Pitmaster Dashboard &rarr;
                    </a>
                  </div>
                </div>
              `,
            }),
          });
        } catch {
          // Never fail Stripe webhook response if alert email hits a transient error
        }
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
