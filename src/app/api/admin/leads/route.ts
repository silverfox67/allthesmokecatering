import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || url.includes("placeholder") || !key || key.includes("placeholder")) {
    return null;
  }
  return createClient(url, key);
}

export async function GET() {
  try {
    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ ok: true, configured: false, leads: [] });
    }

    const { data, error } = await supabase
      .from("catering_inquiries")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message, leads: [] },
        { status: 200 }
      );
    }

    const leads = (data || []).map((row) => ({
      id: row.ticket_id || String(row.id),
      ticketId: row.ticket_id || String(row.id),
      name: row.name || "Unknown Client",
      email: row.email || "",
      phone: row.phone || "",
      guestCount: Number(row.guest_count) || 25,
      eventDate: row.event_date || "Date Pending",
      eventType: row.event_type || "private",
      packageName: row.package_id || "Custom Catering",
      serviceStyle: row.service_style || "Heated Drop-Off Delivery",
      deliveryAddress: row.delivery_address || "Chicago Area",
      notes: row.notes || "",
      status: row.status || "new",
      createdAt: row.created_at || new Date().toISOString(),
      source: "Website Quote Form",
      estimatedTotal: (Number(row.guest_count) || 25) * 30,
    }));

    return NextResponse.json({ ok: true, configured: true, leads });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load leads";
    return NextResponse.json({ ok: false, error: message, leads: [] }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const supabase = getSupabase();
    if (!supabase) return NextResponse.json({ ok: true, configured: false });

    const body = await req.json();
    const { ticketId, status, notes } = body as {
      ticketId?: string;
      status?: string;
      notes?: string;
    };
    if (!ticketId) {
      return NextResponse.json({ ok: false, error: "ticketId required" }, { status: 400 });
    }

    const patch: Record<string, string> = {};
    if (status) patch.status = status;
    if (typeof notes === "string") patch.notes = notes;

    const { error } = await supabase
      .from("catering_inquiries")
      .update(patch)
      .eq("ticket_id", ticketId);

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 200 });
    }
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Update failed";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const supabase = getSupabase();
    if (!supabase) return NextResponse.json({ ok: true, configured: false });

    const { searchParams } = new URL(req.url);
    const ticketId = searchParams.get("ticketId");
    if (!ticketId) {
      return NextResponse.json({ ok: false, error: "ticketId required" }, { status: 400 });
    }

    const { error } = await supabase
      .from("catering_inquiries")
      .delete()
      .eq("ticket_id", ticketId);

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 200 });
    }
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Delete failed";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
