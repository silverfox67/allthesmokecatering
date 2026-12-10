// Cloudflare Pages Function: /api/admin/leads
import { getSupabaseConfig, SUPABASE_SCHEMA, supabaseRequest } from '../_supabase.js';

export async function onRequestGet(context) {
  const env = context.env || {};
  const urlObj = new URL(context.request.url);
  if (urlObj.searchParams.get('diagnose') === '1') {
    const cfg = getSupabaseConfig(env);
    if (!cfg.configured) {
      return new Response(JSON.stringify({ configured: false }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    const specRes = await fetch(`${cfg.url}/rest/v1/`, {
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        'Accept-Profile': SUPABASE_SCHEMA,
      },
    });
    const spec = await specRes.json().catch(() => null);
    const leadsDef = spec?.definitions?.leads || spec?.components?.schemas?.leads || null;
    return new Response(
      JSON.stringify({ ok: specRes.ok, schema: SUPABASE_SCHEMA, leadsColumns: leadsDef?.properties || null, required: leadsDef?.required || null }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }
  const res = await supabaseRequest(env, 'leads', {
    method: 'GET',
    query: 'select=*&order=created_at.desc&limit=200',
  });

  if (!res.ok) {
    return new Response(
      JSON.stringify({ ok: false, leads: [], error: res.error, code: res.code }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const rows = Array.isArray(res.data) ? res.data : [];
  const leads = rows.map((row) => {
    const notesStr = String(row.notes || '');
    const ticketMatch = notesStr.match(/Ticket:\s*#([A-Z0-9-]+)/i);
    return {
      id: String(row.id),
      ticketId: row.ticket_id || (ticketMatch ? ticketMatch[1] : `ATS-${String(row.id).slice(0, 4).toUpperCase()}`),
      name: row.client_name || 'Unknown Client',
      email: row.client_email || '',
      phone: row.client_phone || '',
      eventType: row.event_type || 'private',
      guestCount: Number(row.guest_count) || 25,
      eventDate: row.event_date || 'Date Pending',
      packageName: row.package_interest || 'Custom Inquiry',
      serviceStyle: row.event_type || 'Heated Drop-Off Delivery',
      deliveryAddress: row.zip_code || 'Chicago Area',
      notes: notesStr,
      status: row.status || 'new',
      createdAt: row.created_at || new Date().toISOString(),
      source: row.source || 'Website Quote Form',
      estimatedTotal: Number(row.estimated_total) || (Number(row.guest_count) || 25) * 30,
    };
  });

  return new Response(JSON.stringify({ ok: true, leads }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function onRequestPatch(context) {
  try {
    const env = context.env || {};
    const body = await context.request.json();
    const { id, status, notes } = body || {};
    if (!id) {
      return new Response(JSON.stringify({ ok: false, error: 'id required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const patch = {};
    if (status) patch.status = status;
    if (typeof notes === 'string') patch.notes = notes;

    const res = await supabaseRequest(env, 'leads', {
      method: 'PATCH',
      query: `id=eq.${encodeURIComponent(id)}`,
      body: patch,
    });

    return new Response(JSON.stringify({ ok: res.ok, error: res.error }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: err?.message || 'Update failed' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

export async function onRequestDelete(context) {
  try {
    const env = context.env || {};
    const url = new URL(context.request.url);
    const id = url.searchParams.get('id');
    if (!id) {
      return new Response(JSON.stringify({ ok: false, error: 'id required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const res = await supabaseRequest(env, 'leads', {
      method: 'DELETE',
      query: `id=eq.${encodeURIComponent(id)}`,
    });

    return new Response(JSON.stringify({ ok: res.ok, error: res.error }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: err?.message || 'Delete failed' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
