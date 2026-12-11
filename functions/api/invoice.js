// Cloudflare Pages Function: /api/invoice
// Saves & serves live branded catering invoices via Supabase `allthesmoke.menu_live_config` (zero extra SQL tables).
import { supabaseRequest } from "./_supabase.js";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function sanitizeInvoiceId(raw) {
  return String(raw || "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 80);
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: cors });
}

export async function onRequestGet(context) {
  try {
    const url = new URL(context.request.url);
    const id = sanitizeInvoiceId(url.searchParams.get("id"));
    if (!id) {
      return new Response(
        JSON.stringify({ ok: false, error: "Invoice id is required." }),
        { status: 400, headers: { "Content-Type": "application/json", ...cors } }
      );
    }

    const env = context.env || {};
    const rowId = `invoice-${id}`;
    const res = await supabaseRequest(env, "menu_live_config", {
      method: "GET",
      query: `id=eq.${encodeURIComponent(rowId)}&select=*`,
    });

    if (!res.ok) {
      return new Response(
        JSON.stringify({ ok: false, error: res.error || "Failed to load invoice." }),
        { status: res.status || 500, headers: { "Content-Type": "application/json", ...cors } }
      );
    }

    const row = Array.isArray(res.data) && res.data.length > 0 ? res.data[0] : null;
    if (!row || !row.price_config) {
      return new Response(
        JSON.stringify({ ok: false, error: "Invoice not found." }),
        { status: 404, headers: { "Content-Type": "application/json", ...cors } }
      );
    }

    return new Response(
      JSON.stringify({
        ok: true,
        id,
        leadId: row.live_overrides?.leadId || "",
        invoice: row.price_config,
        updatedAt: row.updated_at || null,
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...cors } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: err?.message || "Invoice fetch failed." }),
      { status: 500, headers: { "Content-Type": "application/json", ...cors } }
    );
  }
}

export async function onRequestPost(context) {
  try {
    const env = context.env || {};
    const body = await context.request.json();
    const rawId = body?.invoiceId || body?.leadId || body?.invoice?.invoiceNumber;
    const id = sanitizeInvoiceId(rawId);

    if (!id || !body?.invoice || typeof body.invoice !== "object") {
      return new Response(
        JSON.stringify({ ok: false, error: "Valid invoiceId and invoice payload are required." }),
        { status: 400, headers: { "Content-Type": "application/json", ...cors } }
      );
    }

    const rowId = `invoice-${id}`;
    const res = await supabaseRequest(env, "menu_live_config", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=representation",
      body: {
        id: rowId,
        live_overrides: {
          leadId: body.leadId ? String(body.leadId) : "",
          invoiceNumber: String(body.invoice.invoiceNumber || ""),
          clientName: String(body.invoice.clientName || ""),
        },
        price_config: body.invoice,
        updated_at: new Date().toISOString(),
      },
    });

    if (!res.ok) {
      return new Response(
        JSON.stringify({ ok: false, error: res.error || "Failed to save invoice." }),
        { status: res.status || 500, headers: { "Content-Type": "application/json", ...cors } }
      );
    }

    const origin = new URL(context.request.url).origin;
    const invoiceUrl = `${origin}/invoice/?id=${encodeURIComponent(id)}`;

    return new Response(
      JSON.stringify({ ok: true, id, url: invoiceUrl }),
      { status: 200, headers: { "Content-Type": "application/json", ...cors } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: err?.message || "Invoice save failed." }),
      { status: 500, headers: { "Content-Type": "application/json", ...cors } }
    );
  }
}
