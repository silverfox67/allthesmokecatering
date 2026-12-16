"use client";

import React, { useState, useEffect, useRef } from "react";
import { PitmasterLead } from "./AdminLeadsPipeline";
import { AdminGuide } from "./AdminGuide";

export type CalendarEventType = "gig" | "prep" | "logistics" | "consultation" | "other";

export interface CalendarEvent {
  id: string;
  title: string;
  eventType: CalendarEventType;
  eventDate: string; // YYYY-MM-DD
  timeSlot: string;
  guestCount?: number;
  location?: string;
  notes?: string;
  clientName?: string;
  clientPhone?: string;
  isCompleted: boolean;
}

interface BookedInvoiceDetails {
  invoiceNumber?: string;
  companyName?: string;
  eventDate?: string;
  servingWindow?: string;
  eventVenue?: string;
  serviceStyle?: string;
  guestCount?: number;
  clientPhone?: string;
  deliveryFee?: number;
  serviceFee?: number;
  taxRate?: number;
  discount?: number;
  depositPercent?: number;
  keyNotes?: string;
  lineItems?: Array<{ description?: string; scope?: string; total?: number }>;
}

const EVENT_TYPE_META: Record<
  CalendarEventType,
  { label: string; chipDay: string; chipDark: string; icon: string }
> = {
  gig: {
    label: "Catering Gig",
    chipDay: "bg-red-100 text-red-950 border border-red-300 font-bold",
    chipDark: "bg-red-950/80 text-red-300 border border-red-700/80 font-bold",
    icon: "🔥",
  },
  prep: {
    label: "Smoke Prep & Brine",
    chipDay: "bg-amber-100 text-amber-950 border border-amber-300 font-bold",
    chipDark: "bg-amber-950/80 text-amber-300 border border-amber-700/80 font-bold",
    icon: "🥩",
  },
  logistics: {
    label: "Rig & Wood Restock",
    chipDay: "bg-stone-200 text-stone-900 border border-stone-300 font-bold",
    chipDark: "bg-zinc-800 text-zinc-300 border border-zinc-700 font-bold",
    icon: "🚚",
  },
  consultation: {
    label: "Tasting / Phone Call",
    chipDay: "bg-blue-100 text-blue-950 border border-blue-300 font-bold",
    chipDark: "bg-blue-950/80 text-blue-300 border border-blue-700/80 font-bold",
    icon: "📞",
  },
  other: {
    label: "General Schedule",
    chipDay: "bg-emerald-100 text-emerald-950 border border-emerald-300 font-bold",
    chipDark: "bg-emerald-950/80 text-emerald-300 border border-emerald-700/80 font-bold",
    icon: "★",
  },
};

const SEED_CALENDAR_EVENTS: CalendarEvent[] = [
  {
    id: "cal-1",
    title: "Lincoln Park Wedding: 65 Guests (Prime Brisket)",
    eventType: "gig",
    eventDate: "2026-11-14",
    timeSlot: "1:00 PM - 5:00 PM",
    guestCount: 65,
    location: "Lincoln Park Conservatory Alleyway, Chicago, IL",
    notes: "Trailer rig setup required. 35 hardwood smoked turkey chops alongside brisket.",
    clientName: "Marcus Vance",
    clientPhone: "(773) 555-0199",
    isCompleted: false,
  },
  {
    id: "cal-2",
    title: "Pecan & White Oak Hardwood Delivery (2 Cords)",
    eventType: "logistics",
    eventDate: "2026-11-12",
    timeSlot: "9:00 AM",
    location: "Commercial Smokehouse Commissary Hub",
    notes: "Stack seasoned oak in dry shed for upcoming weekend cooks.",
    isCompleted: false,
  },
  {
    id: "cal-3",
    title: "Overnight Brisket Trim & Dry Rub Prep",
    eventType: "prep",
    eventDate: "2026-11-13",
    timeSlot: "8:00 PM",
    location: "Commercial Kitchen",
    notes: "Trim 8 whole packer prime briskets. Coarse salt & 16-mesh black pepper.",
    isCompleted: false,
  },
  {
    id: "cal-4",
    title: "Fulton Market Corporate Summit Gala: 120 Guests",
    eventType: "gig",
    eventDate: "2026-12-05",
    timeSlot: "5:30 PM - 9:30 PM",
    guestCount: 120,
    location: "Fulton Market District Loft, Chicago, IL",
    notes: "Full Live-Fire Buffet with hot holding Cambros.",
    clientName: "Elena Rostova",
    clientPhone: "(312) 555-8842",
    isCompleted: false,
  },
];

interface AdminCalendarProps {
  theme?: "day" | "night" | "dark" | "butcher-paper";
  /** "month" (month grid + metrics) | "day" (selected day schedule). Defaults to "month". */
  subTab?: string;
}

export function AdminCalendar({ theme = "night", subTab }: AdminCalendarProps) {
  const isDay = theme === "day" || theme === "butcher-paper";
  const activeTab = subTab === "day" ? "day" : "month";

  const todayStr = new Date().toISOString().split("T")[0];
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDateStr, setSelectedDateStr] = useState<string | null>(null);
  const [calendarViewFilter, setCalendarViewFilter] = useState<"all" | "gigs" | "internal">("all");
  const [calendarSortMode, setCalendarSortMode] = useState<"upcoming" | "recent">("upcoming");
  const [showPastEvents, setShowPastEvents] = useState(false);
  const schedulePanelRef = useRef<HTMLDivElement>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [leads, setLeads] = useState<PitmasterLead[]>([]);
  const [bookedInvoices, setBookedInvoices] = useState<Record<string, BookedInvoiceDetails>>({});
  const [showAddModal, setShowAddModal] = useState(false);
  const [blowUpEvent, setBlowUpEvent] = useState<CalendarEvent | null>(null);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  // New Event Form
  const [newEvent, setNewEvent] = useState({
    title: "",
    eventType: "gig" as CalendarEventType,
    eventDate: new Date().toISOString().split("T")[0],
    timeSlot: "12:00 PM - 4:00 PM",
    guestCount: 50,
    location: "",
    notes: "",
    clientName: "",
    clientPhone: "",
  });

  // Load saved calendar events and leads
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const savedEvents = localStorage.getItem("ats_admin_calendar_events");
        if (savedEvents) {
          setEvents(JSON.parse(savedEvents));
        } else {
          setEvents(SEED_CALENDAR_EVENTS);
          localStorage.setItem("ats_admin_calendar_events", JSON.stringify(SEED_CALENDAR_EVENTS));
        }

        const savedLeads = localStorage.getItem("ats_pitmaster_leads");
        if (savedLeads) {
          setLeads(JSON.parse(savedLeads));
        }

        fetch(`/api/admin/leads?t=${Date.now()}`, { cache: "no-store" })
          .then((res) => (res.ok ? res.json() : null))
          .then(async (data: { ok?: boolean; success?: boolean; leads?: PitmasterLead[] } | null) => {
            if (Array.isArray(data?.leads)) {
              setLeads(data.leads);
              const bookedLeads = data.leads.filter((l) => l.status === "booked");
              if (bookedLeads.length > 0) {
                const entries = await Promise.all(
                  bookedLeads.map(async (l) => {
                    try {
                      const invRes = await fetch(`/api/invoice?id=${encodeURIComponent(l.id)}&t=${Date.now()}`, {
                        cache: "no-store",
                      });
                      if (!invRes.ok) return null;
                      const invData = (await invRes.json()) as {
                        ok?: boolean;
                        invoice?: BookedInvoiceDetails;
                      };
                      if (invData?.ok && invData.invoice) {
                        return [l.id, invData.invoice] as const;
                      }
                    } catch {}
                    return null;
                  })
                );
                const map: Record<string, BookedInvoiceDetails> = {};
                for (const entry of entries) {
                  if (entry) map[entry[0]] = entry[1];
                }
                setBookedInvoices(map);
              }
            }
          })
          .catch(() => {});
      } catch (err) {
        console.error("Failed to load calendar events:", err);
      }
    }
  }, []);

  const saveEvents = (updated: CalendarEvent[]) => {
    setEvents(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem("ats_admin_calendar_events", JSON.stringify(updated));
    }
  };

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEvent.title || !newEvent.eventDate) return;

    const created: CalendarEvent = {
      id: "cal-" + Date.now(),
      title: newEvent.title.trim(),
      eventType: newEvent.eventType,
      eventDate: newEvent.eventDate,
      timeSlot: newEvent.timeSlot.trim(),
      guestCount: Number(newEvent.guestCount) || undefined,
      location: newEvent.location.trim() || undefined,
      notes: newEvent.notes.trim() || undefined,
      clientName: newEvent.clientName.trim() || undefined,
      clientPhone: newEvent.clientPhone.trim() || undefined,
      isCompleted: false,
    };

    saveEvents([...events, created]);
    setShowAddModal(false);
    setNewEvent({
      title: "",
      eventType: "gig",
      eventDate: selectedDateStr || todayStr,
      timeSlot: "12:00 PM - 4:00 PM",
      guestCount: 50,
      location: "",
      notes: "",
      clientName: "",
      clientPhone: "",
    });
  };

  const handleDeleteEvent = (id: string) => {
    if (confirm("Delete this event from the calendar schedule?")) {
      saveEvents(events.filter((e) => e.id !== id));
      if (blowUpEvent?.id === id) {
        setBlowUpEvent(null);
      }
      if (editingEvent?.id === id) {
        setEditingEvent(null);
      }
    }
  };

  const handleUpdateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvent || !editingEvent.title || !editingEvent.eventDate) return;

    const updated = events.map((ev) =>
      ev.id === editingEvent.id ? { ...editingEvent } : ev
    );
    saveEvents(updated);
    if (blowUpEvent?.id === editingEvent.id) {
      setBlowUpEvent({ ...editingEvent });
    }
    setEditingEvent(null);
  };

  const handleToggleComplete = (id: string) => {
    saveEvents(events.map((e) => (e.id === id ? { ...e, isCompleted: !e.isCompleted } : e)));
    if (blowUpEvent?.id === id) {
      setBlowUpEvent((prev) => (prev ? { ...prev, isCompleted: !prev.isCompleted } : null));
    }
  };

  // Month navigation
  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };
  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };
  const jumpToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDateStr(today.toISOString().split("T")[0]);
  };

  // Calendar days generation
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDayIndex = new Date(year, month, 1).getDay(); // 0 = Sunday
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();

  const calendarDays: { dayNum: number; dateStr: string; isCurrentMonth: boolean }[] = [];

  // Previous month trailing days
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    const d = prevMonthDays - i;
    const prevM = month === 0 ? 12 : month;
    const prevY = month === 0 ? year - 1 : year;
    const dateStr = `${prevY}-${String(prevM).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    calendarDays.push({ dayNum: d, dateStr, isCurrentMonth: false });
  }

  // Current month days
  for (let i = 1; i <= daysInMonth; i++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(i).padStart(2, "0")}`;
    calendarDays.push({ dayNum: i, dateStr, isCurrentMonth: true });
  }

  // Next month leading days to complete 35 or 42 grid
  const remaining = (7 - (calendarDays.length % 7)) % 7;
  for (let i = 1; i <= remaining; i++) {
    const nextM = month === 11 ? 1 : month + 2;
    const nextY = month === 11 ? year + 1 : year;
    const dateStr = `${nextY}-${String(nextM).padStart(2, "0")}-${String(i).padStart(2, "0")}`;
    calendarDays.push({ dayNum: i, dateStr, isCurrentMonth: false });
  }

  // Merge confirmed Booked leads from Leads Pipeline (+ saved Invoice details) into Calendar events automatically
  const bookedLeadEvents: CalendarEvent[] = leads
    .filter((l) => l.status === "booked")
    .filter((l) => {
      const inv = bookedInvoices[l.id];
      const d = inv?.eventDate || l.eventDate || "";
      return /^\d{4}-\d{2}-\d{2}$/.test(d);
    })
    .filter((l) => {
      const inv = bookedInvoices[l.id];
      const d = inv?.eventDate || l.eventDate || "";
      return !events.some(
        (e) =>
          e.eventDate === d &&
          (e.clientName || "").toLowerCase() === (l.name || "").toLowerCase()
      );
    })
    .map((l) => {
      const inv = bookedInvoices[l.id];
      const eventDate = inv?.eventDate || l.eventDate;
      const guestCount = inv?.guestCount || l.guestCount || undefined;
      const invoiceLines =
        inv?.lineItems && inv.lineItems.length > 0
          ? inv.lineItems
              .map((li) => `• ${li.description || ""}${li.scope ? `\n  ${li.scope}` : ""}`)
              .join("\n")
          : "";
      const round2 = (n: number) => Math.round((Number(n) || 0) * 100) / 100;
      const invSubtotal = (inv?.lineItems || []).reduce((sum, li) => sum + (Number(li.total) || 0), 0);
      const invServiceFee = round2(Number(inv?.serviceFee) || 0);
      const invTax = round2(invSubtotal * (Number(inv?.taxRate) || 0));
      const invTotal = round2(Math.max(0, invSubtotal + invServiceFee + invTax + (Number(inv?.deliveryFee) || 0) - (Number(inv?.discount) || 0)));
      const paidAmt = Number(l.estimatedTotal) || round2(invTotal * ((Number(inv?.depositPercent) || 50) / 100));

      const fullNotes = inv
        ? [
            inv.serviceStyle ? `Service: ${inv.serviceStyle}` : "",
            `Payment: $${paidAmt.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Paid • Contract Total: $${invTotal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
            invoiceLines,
            inv.keyNotes ? `Logistics / Notes:\n${inv.keyNotes}` : "",
          ]
            .filter(Boolean)
            .join("\n\n")
        : l.notes;

      return {
        id: `lead-${l.id}`,
        title: inv
          ? `${l.name}${inv.companyName ? ` (${inv.companyName})` : ""}: ${guestCount || "TBD"} Guests (${inv.invoiceNumber || "Booked"})`
          : `${l.name}: ${guestCount || "TBD"} Guests (${l.packageName || "Catering"})`,
        eventType: "gig" as CalendarEventType,
        eventDate,
        timeSlot: inv?.servingWindow || "Booked Catering Event",
        guestCount,
        location: inv?.eventVenue || l.deliveryAddress || undefined,
        notes: fullNotes,
        clientName: l.name,
        clientPhone: inv?.clientPhone || l.phone,
        isCompleted: false,
      };
    });

  const allEvents = [...events, ...bookedLeadEvents];

  // Events shown in bottom panel: Filtered by selected day OR Unified Upcoming Schedule
  const filteredBottomEvents = allEvents
    .filter((e) => {
      if (calendarViewFilter === "gigs" && e.eventType !== "gig") return false;
      if (calendarViewFilter === "internal" && e.eventType === "gig") return false;
      if (selectedDateStr) return e.eventDate === selectedDateStr;
      if (!showPastEvents && e.eventDate < todayStr) return false;
      return true;
    })
    .sort((a, b) =>
      calendarSortMode === "recent"
        ? b.id.localeCompare(a.id)
        : a.eventDate.localeCompare(b.eventDate)
    );

  // Month Metrics
  const curMonthPrefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  const monthGigs = allEvents.filter((e) => e.eventDate.startsWith(curMonthPrefix) && e.eventType === "gig").length;
  const bookedCount = leads.filter((l) => l.status === "booked").length;

  return (
    <div className="space-y-6">
      {activeTab === "month" ? (
        <AdminGuide
          guideId="calendar-month"
          theme={isDay ? "day" : "night"}
          title="How Smoke Calendar (Month View) works"
          summary="Why use this: Keeps you from double-booking your smoker trailer or forgetting a prep day. Every catering gig, meat prep, and wood delivery sits in one monthly schedule."
          steps={[
            { title: "1. Scan your busy weekends", desc: "Each date shows color-coded tags for catering gigs, prep days, wood deliveries, and tastings/consultations." },
            { title: "2. Tap any date for the full Day Detail", desc: "Click a date on the calendar, then switch to Day Detail on the left to see every time, address, and prep note for that day." },
            { title: "3. Add a manual cook or prep day", desc: "Click + Schedule Event at the top to block off a date for brisket prep, wood delivery, or a phone booking." },
          ]}
          tip="Items you mark 'Live Smoke' in Smoker Menu & Pricing also sync onto today's calendar automatically."
        />
      ) : (
        <AdminGuide
          guideId="calendar-day"
          theme={isDay ? "day" : "night"}
          title="How Day Detail works"
          summary="Why use this: Gives you a clean run-sheet for one specific day—so at 4 AM on cook day, you have every start time, delivery address, and meat prep note in one view."
          steps={[
            { title: "1. Review today's timeline", desc: "Each card lists the event time, guest count, venue/delivery notes, and client phone number." },
            { title: "2. Edit or mark jobs Done", desc: "Tap Edit to adjust a time or prep note, and tap Mark Done once the cook or delivery is wrapped." },
            { title: "3. Switch days anytime", desc: "Use the Month View tab on the left to tap another date and inspect its run-sheet." },
          ]}
          tip="Use + Schedule Event at the top to drop a new prep task or delivery straight onto the day you're viewing."
        />
      )}
      {/* 1. TOP HEADER & SCHEDULE ACTIONS */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase font-extrabold tracking-widest text-[#FF7A00]">
              Pitmaster Operations Schedule
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-[#FF7A00] border border-amber-500/40">
              Live Cook Calendar
            </span>
          </div>
          <h2
            className={`font-display text-2xl sm:text-3xl font-bold tracking-tight ${
              isDay ? "text-[#1C1917]" : "text-white"
            }`}
          >
            Event Calendar &amp; Smoke Schedule
          </h2>
          <p className={`text-xs sm:text-sm mt-0.5 font-bold ${isDay ? "text-black" : "text-zinc-400"}`}>
            Unified schedule combining customer catering inquiries, booked gigs, wood deliveries, and internal meat prep.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setNewEvent((prev) => ({ ...prev, eventDate: selectedDateStr || todayStr }));
            setShowAddModal(true);
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[radial-gradient(ellipse_at_center,_#C84A0A_0%,_#7E2605_60%,_#2A0D02_100%)] border border-[#FF7A00] shadow-[0_0_14px_rgba(255,122,0,0.4)] text-white text-xs font-bold uppercase tracking-wider transition-all hover:scale-105 active:scale-95 cursor-pointer whitespace-nowrap"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          <span>Schedule Event</span>
        </button>
      </div>

      {activeTab === "month" && (
      <>
      {/* 2. QUICK METRICS SUMMARY (4 Cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div
          className={`p-4 rounded-2xl border transition-all ${
            isDay ? "bg-[#FFFFFF] border-[#E2DACF] shadow-sm" : "bg-[#141417] border-zinc-800"
          }`}
        >
          <div className="text-[11px] font-black uppercase tracking-wider text-[#EA580C] flex items-center gap-1.5">
            <span>🔥</span> Total Schedule
          </div>
          <div className={`text-2xl sm:text-3xl font-display font-black mt-1 ${isDay ? "text-black" : "text-white"}`}>
            {events.length}
          </div>
          <div className={`text-[11px] mt-0.5 font-bold ${isDay ? "text-black" : "text-stone-400"}`}>Active events &amp; prep sessions</div>
        </div>

        <div
          className={`p-4 rounded-2xl border transition-all ${
            isDay ? "bg-[#FFFFFF] border-[#E2DACF] shadow-sm" : "bg-[#141417] border-zinc-800"
          }`}
        >
          <div className="text-[11px] font-black uppercase tracking-wider text-amber-600 flex items-center gap-1.5">
            <span>📅</span> {currentDate.toLocaleDateString("en-US", { month: "short" })} Schedule
          </div>
          <div className={`text-2xl sm:text-3xl font-display font-black mt-1 ${isDay ? "text-black" : "text-amber-400"}`}>
            {monthGigs}
          </div>
          <div className={`text-[11px] mt-0.5 font-bold ${isDay ? "text-black" : "text-stone-400"}`}>Gigs scheduled this month</div>
        </div>

        <div
          className={`p-4 rounded-2xl border transition-all ${
            isDay ? "bg-[#FFFFFF] border-[#E2DACF] shadow-sm" : "bg-[#141417] border-zinc-800"
          }`}
        >
          <div className="text-[11px] font-black uppercase tracking-wider text-emerald-600 flex items-center gap-1.5">
            <span>✓</span> Confirmed Booked
          </div>
          <div className={`text-2xl sm:text-3xl font-display font-black mt-1 ${isDay ? "text-black" : "text-emerald-400"}`}>
            {bookedCount}
          </div>
          <div className={`text-[11px] mt-0.5 font-bold ${isDay ? "text-black" : "text-stone-400"}`}>Deposits confirmed</div>
        </div>

        <div
          className={`p-4 rounded-2xl border transition-all ${
            isDay ? "bg-[#FFFFFF] border-[#E2DACF] shadow-sm" : "bg-[#141417] border-zinc-800"
          }`}
        >
          <div className="text-[11px] font-black uppercase tracking-wider text-blue-600 flex items-center gap-1.5">
            <span>🔔</span> Calendar Alerts
          </div>
          <div className={`text-sm font-black mt-1.5 truncate ${isDay ? "text-black" : "text-white"}`}>
            Marion &amp; Todd
          </div>
          <div className={`text-[11px] mt-0.5 font-bold ${isDay ? "text-black" : "text-stone-400"}`}>boldenmarion83 &amp; todddavis923</div>
        </div>
      </div>

      {/* 3. INTERACTIVE MONTH CALENDAR GRID (Blind Cook Layout) */}
      <div
        className={`rounded-2xl border p-5 sm:p-6 space-y-4 shadow-xl ${
          isDay ? "bg-[#FFFFFF] border-[#E2DACF]" : "bg-[#141417] border-zinc-800"
        }`}
      >
        {/* Month Navigation Bar + Legend */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-4 border-b border-stone-200 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={prevMonth}
              aria-label="Previous Month"
              className={`h-8 w-8 rounded-lg border flex items-center justify-center text-sm font-black transition-colors cursor-pointer ${
                isDay
                  ? "bg-white border-stone-300 text-stone-800 hover:bg-stone-100"
                  : "bg-zinc-800 border-zinc-700 text-stone-200 hover:bg-zinc-700"
              }`}
              title="Previous month"
            >
              ‹
            </button>
            <h3 className={`font-display text-base sm:text-lg font-black min-w-[160px] text-center ${isDay ? "text-black" : "text-white"}`}>
              {currentDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
            </h3>
            <button
              type="button"
              onClick={nextMonth}
              aria-label="Next Month"
              className={`h-8 w-8 rounded-lg border flex items-center justify-center text-sm font-black transition-colors cursor-pointer ${
                isDay
                  ? "bg-white border-stone-300 text-stone-800 hover:bg-stone-100"
                  : "bg-zinc-800 border-zinc-700 text-stone-200 hover:bg-zinc-700"
              }`}
              title="Next month"
            >
              ›
            </button>
            <button
              type="button"
              onClick={jumpToday}
              className={`text-xs h-8 px-2.5 ml-1 rounded-lg font-bold transition-colors cursor-pointer ${
                isDay
                  ? "text-[#EA580C] hover:bg-orange-50"
                  : "text-[#FF8C38] hover:bg-zinc-800"
              }`}
            >
              Today
            </button>
          </div>

          {/* Legend & Clear Date */}
          <div className={`flex flex-wrap items-center gap-4 text-xs font-semibold ${isDay ? "text-stone-700" : "text-stone-300"}`}>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#EA580C] inline-block shadow-xs" />
              <span>Client Gig</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block shadow-xs" />
              <span>Internal Event</span>
            </div>
            {selectedDateStr && (
              <button
                type="button"
                onClick={() => setSelectedDateStr(null)}
                className="text-xs h-7 px-2 font-bold text-[#EA580C] hover:underline cursor-pointer"
              >
                Clear Date ({selectedDateStr})
              </button>
            )}
          </div>
        </div>

        {/* 7-Day Weekday Header */}
        <div className={`grid grid-cols-7 gap-1 sm:gap-2 text-center text-xs font-bold mb-1 ${isDay ? "text-stone-700" : "text-stone-300"}`}>
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
            <div key={day} className="py-1 uppercase tracking-wider">{day}</div>
          ))}
        </div>

        {/* Compact Dot-Indicator Calendar Grid Cells */}
        <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-xs sm:text-sm">
          {calendarDays.map((calDay, idx) => {
            const isSelected = calDay.dateStr === selectedDateStr;
            const isToday = calDay.dateStr === todayStr;
            const dayEvents = allEvents.filter((e) => e.eventDate === calDay.dateStr);
            const dayGigs = dayEvents.filter((e) => e.eventType === "gig");
            const dayInternal = dayEvents.filter((e) => e.eventType !== "gig");
            const hasItems = dayEvents.length > 0;

            return (
              <div
                key={idx}
                onClick={() => {
                  const next = selectedDateStr === calDay.dateStr ? null : calDay.dateStr;
                  setSelectedDateStr(next);
                  setNewEvent((prev) => ({ ...prev, eventDate: calDay.dateStr }));
                  if (next) {
                    setTimeout(() => {
                      schedulePanelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
                    }, 50);
                  }
                }}
                className={`p-1.5 sm:p-2.5 rounded-xl cursor-pointer transition-all flex flex-col items-center justify-between min-h-[48px] sm:min-h-[56px] ${
                  isSelected
                    ? isDay
                      ? "ring-2 ring-[#EA580C] bg-orange-50 font-bold border-2 border-[#EA580C] shadow-sm"
                      : "ring-2 ring-[#FF7A00] bg-orange-950/60 font-bold border-2 border-[#FF7A00] shadow-sm"
                    : isToday
                    ? isDay
                      ? "bg-amber-50 font-bold border-2 border-amber-400"
                      : "bg-amber-950/40 font-bold border-2 border-amber-500"
                    : calDay.isCurrentMonth
                    ? isDay
                      ? "hover:bg-orange-50/60 bg-white border border-stone-200 shadow-xs"
                      : "hover:bg-zinc-800/80 bg-zinc-900/60 border border-zinc-800"
                    : isDay
                    ? "bg-stone-50/60 border border-stone-100 opacity-40"
                    : "bg-zinc-950/40 border border-zinc-900 opacity-35"
                }`}
              >
                <span
                  className={`text-xs sm:text-sm font-bold ${
                    isToday
                      ? isDay
                        ? "text-amber-900 font-extrabold"
                        : "text-amber-300 font-extrabold"
                      : isDay
                      ? "text-stone-900 font-bold"
                      : "text-stone-100 font-bold"
                  }`}
                >
                  {calDay.dayNum}
                </span>

                {hasItems && (
                  <div className="flex items-center gap-1 mt-1">
                    {dayGigs.length > 0 && (
                      <span
                        className="w-2 h-2 rounded-full bg-[#EA580C]"
                        title={`${dayGigs.length} Client Gig(s)`}
                      />
                    )}
                    {dayInternal.length > 0 && (
                      <span
                        className="w-2 h-2 rounded-full bg-blue-500"
                        title={`${dayInternal.length} Internal Event(s)`}
                      />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      </>
      )}

      {/* 4. SCHEDULE VIEW & EVENT FILTERS (Blind Cook Layout) */}
      <div ref={schedulePanelRef} className="space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Category Filter Pills */}
          <div className={`flex items-center gap-1 p-1 rounded-lg border ${isDay ? "bg-stone-100 border-stone-200" : "bg-zinc-900 border-zinc-800"}`}>
            {(
              [
                { key: "all", label: "All Schedule" },
                { key: "gigs", label: "Client Gigs" },
                { key: "internal", label: "Internal Tasks" },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setCalendarViewFilter(f.key)}
                className={`text-xs h-7 px-2.5 sm:px-3 rounded-md font-semibold transition cursor-pointer ${
                  calendarViewFilter === f.key
                    ? "bg-[#EA580C] hover:bg-[#C84A0A] text-white shadow-xs"
                    : isDay
                    ? "text-stone-700 hover:text-stone-950 hover:bg-white"
                    : "text-stone-300 hover:text-white hover:bg-zinc-800"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Sort Order Switcher + Show Past */}
          <div className="flex items-center gap-1.5 flex-wrap self-end sm:self-auto">
            <span className={`text-xs font-bold hidden md:inline ${isDay ? "text-stone-700" : "text-stone-300"}`}>Sort:</span>
            <div className={`flex items-center gap-1 p-1 rounded-lg border ${isDay ? "bg-stone-100 border-stone-200" : "bg-zinc-900 border-zinc-800"}`}>
              <button
                type="button"
                onClick={() => setCalendarSortMode("upcoming")}
                className={`text-xs h-7 px-2.5 rounded-md font-semibold transition cursor-pointer ${
                  calendarSortMode === "upcoming"
                    ? "bg-[#EA580C] hover:bg-[#C84A0A] text-white shadow-xs"
                    : isDay
                    ? "text-stone-700 hover:text-stone-950 hover:bg-white"
                    : "text-stone-300 hover:text-white hover:bg-zinc-800"
                }`}
              >
                📅 Today &amp; Upcoming
              </button>
              <button
                type="button"
                onClick={() => setCalendarSortMode("recent")}
                className={`text-xs h-7 px-2.5 rounded-md font-semibold transition cursor-pointer ${
                  calendarSortMode === "recent"
                    ? "bg-[#EA580C] hover:bg-[#C84A0A] text-white shadow-xs"
                    : isDay
                    ? "text-stone-700 hover:text-stone-950 hover:bg-white"
                    : "text-stone-300 hover:text-white hover:bg-zinc-800"
                }`}
              >
                🕒 Recently Added
              </button>
            </div>
            {!selectedDateStr && (
              <button
                type="button"
                onClick={() => setShowPastEvents((prev) => !prev)}
                className={`text-xs h-9 px-2.5 rounded-lg border font-semibold transition cursor-pointer ${
                  showPastEvents
                    ? "bg-[#EA580C]/20 border-[#EA580C] text-[#FF8C38]"
                    : isDay
                    ? "bg-white border-stone-200 text-stone-700 hover:bg-stone-50"
                    : "bg-zinc-900 border-zinc-800 text-stone-300 hover:bg-zinc-800"
                }`}
              >
                {showPastEvents ? "Showing Past" : "Show Past"}
              </button>
            )}
          </div>
        </div>

        {/* Day Filter Banner */}
        {selectedDateStr && (
          <div className="flex items-center justify-between p-2.5 rounded-lg bg-orange-50 border border-orange-200 dark:bg-orange-950/40 dark:border-orange-800/60">
            <span className="px-2.5 py-0.5 rounded-md text-xs bg-orange-100 text-orange-950 border border-orange-300 font-bold dark:bg-orange-950/70 dark:text-orange-200 dark:border-orange-800">
              Filtered by Day:{" "}
              {new Date(selectedDateStr + "T12:00:00").toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </span>
            <button
              type="button"
              onClick={() => setSelectedDateStr(null)}
              className="text-xs h-6 px-2 rounded-md font-bold text-[#EA580C] hover:text-[#C84A0A] hover:bg-orange-100 dark:hover:bg-orange-950/60 cursor-pointer"
            >
              Show All Dates
            </button>
          </div>
        )}

      {/* UNIFIED SCHEDULE FEED */}
      <div
        className={`rounded-2xl border p-5 sm:p-6 space-y-4 shadow-xl ${
          isDay ? "bg-[#FFFFFF] border-[#E2DACF]" : "bg-[#141210] border-zinc-800"
        }`}
      >
        {filteredBottomEvents.length === 0 ? (
          <div className={`py-8 text-center text-xs font-bold space-y-2 ${isDay ? "text-black" : "text-stone-400"}`}>
            <p>
              {selectedDateStr
                ? "No events or catering gigs scheduled for this date."
                : "No upcoming events match this filter."}
            </p>
            {selectedDateStr && (
              <button
                type="button"
                onClick={() => {
                  setNewEvent((prev) => ({ ...prev, eventDate: selectedDateStr }));
                  setShowAddModal(true);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#EA580C] text-white text-xs font-black hover:bg-[#C84A0A] cursor-pointer"
              >
                + Add Event for {selectedDateStr}
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredBottomEvents.map((ev) => {
              const meta = EVENT_TYPE_META[ev.eventType] || EVENT_TYPE_META.other;

              return (
                <div
                  key={ev.id}
                  className={`p-4 rounded-2xl border transition-all text-xs space-y-2 ${
                    isDay ? "bg-[#FAF8F5] border-[#D8CEC1]" : "bg-zinc-900/80 border-zinc-800"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${isDay ? meta.chipDay : meta.chipDark}`}>
                        {meta.icon} {meta.label}
                      </span>
                      <span className={`font-black text-sm ${isDay ? "text-black" : "text-white"}`}>
                        {ev.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                      <span className={`font-mono text-[11px] font-black mr-1 ${isDay ? "text-black" : "text-stone-400"}`}>
                        📅 {ev.eventDate} • 🕒 {ev.timeSlot}
                      </span>

                      {/* Blowup Button */}
                      <button
                        type="button"
                        onClick={() => setBlowUpEvent(ev)}
                        className={`h-7 px-2.5 rounded-lg border text-xs font-black flex items-center gap-1 transition-all cursor-pointer ${
                          isDay
                            ? "bg-white border-stone-400 text-black hover:bg-stone-100"
                            : "bg-zinc-800 border-zinc-700 text-stone-200 hover:bg-zinc-700"
                        }`}
                        title="Blow up full event slip"
                      >
                        <svg className="w-3.5 h-3.5 text-[#FF7A00]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                        </svg>
                        <span>Blowup</span>
                      </button>

                      {/* Edit Button */}
                      <button
                        type="button"
                        onClick={() => setEditingEvent({ ...ev })}
                        className={`h-7 px-2.5 rounded-lg border text-xs font-black flex items-center gap-1 transition-all cursor-pointer ${
                          isDay
                            ? "bg-white border-stone-400 text-black hover:bg-stone-100"
                            : "bg-zinc-800 border-zinc-700 text-stone-200 hover:bg-zinc-700"
                        }`}
                        title="Edit event details"
                      >
                        <span className="text-[#EA580C]">✏️</span>
                        <span>Edit</span>
                      </button>

                      {/* Mark Done Button */}
                      <button
                        type="button"
                        onClick={() => handleToggleComplete(ev.id)}
                        className={`h-7 px-2.5 rounded-lg text-xs font-black border transition-colors cursor-pointer ${
                          ev.isCompleted
                            ? "bg-emerald-500/20 text-emerald-800 border-emerald-400"
                            : isDay
                            ? "bg-stone-100 text-black border-stone-400 hover:bg-stone-200"
                            : "bg-stone-800 text-stone-300 border-stone-700 hover:bg-stone-700"
                        }`}
                      >
                        {ev.isCompleted ? "✓ Done" : "Mark Done"}
                      </button>

                      {/* Delete Button */}
                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(ev.id)}
                        className="h-7 px-2.5 rounded-lg text-xs font-black border border-red-300 dark:border-red-800/60 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-950/70 text-red-700 dark:text-red-300 flex items-center gap-1 transition-all cursor-pointer"
                        title="Delete this event from calendar"
                      >
                        <span>🗑️</span>
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>

                  {/* Details Grid (solid black in day mode) */}
                  <div className={`grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs pt-1 font-bold ${isDay ? "text-black" : "text-stone-300"}`}>
                    {ev.guestCount && <div>👥 <strong>Guests:</strong> {ev.guestCount}</div>}
                    {ev.location && <div>📍 <strong>Location:</strong> {ev.location}</div>}
                    {ev.clientName && <div>👤 <strong>Client:</strong> {ev.clientName} ({ev.clientPhone || "No phone"})</div>}
                  </div>

                  {/* Compact 1-Line Notes Preview (Tap to open full Blowup slip) */}
                  {ev.notes && (
                    <button
                      type="button"
                      onClick={() => setBlowUpEvent(ev)}
                      className={`w-full text-left px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 transition cursor-pointer ${
                        isDay
                          ? "bg-white border-stone-200 text-stone-700 hover:border-[#EA580C]"
                          : "bg-black/30 border-zinc-800 text-stone-300 hover:border-[#FF7A00]"
                      }`}
                    >
                      <span className="truncate">📝 {ev.notes.split("\n")[0]}</span>
                      <span className="text-[#EA580C] font-black shrink-0">Full Details (Blowup) →</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
      </div>

      {/* 5. ADD EVENT MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className={`w-full max-w-lg rounded-3xl p-6 sm:p-8 border shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto ${
              isDay ? "bg-white border-stone-300 text-black" : "bg-[#141417] border-zinc-800 text-white"
            }`}
          >
            <div className={`flex items-center justify-between border-b pb-3 ${isDay ? "border-stone-200" : "border-zinc-800"}`}>
              <div>
                <span className="text-[11px] font-black uppercase tracking-widest text-[#FF7A00]">
                  Schedule New Event
                </span>
                <h3 className={`font-display text-xl sm:text-2xl font-black ${isDay ? "text-black" : "text-white"}`}>
                  Add to Pitmaster Schedule
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className={`w-8 h-8 rounded-full font-bold flex items-center justify-center text-sm cursor-pointer transition-colors ${
                  isDay ? "bg-stone-200 hover:bg-stone-300 text-black" : "bg-zinc-800 hover:bg-zinc-700 text-white"
                }`}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="space-y-4 text-xs font-bold">
              <div className="space-y-1">
                <label className={`font-black uppercase tracking-wider block ${isDay ? "text-black" : "text-stone-300"}`}>
                  Event Title *
                </label>
                <input
                  type="text"
                  required
                  value={newEvent.title}
                  onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                  placeholder="e.g. Wedding Catering: 65 Guests"
                  className={`w-full h-10 px-3 rounded-xl border focus:outline-none focus:border-[#EA580C] font-bold ${
                    isDay
                      ? "bg-white border-stone-400 text-black"
                      : "bg-zinc-900 border-zinc-700 text-white"
                  }`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className={`font-black uppercase tracking-wider block ${isDay ? "text-black" : "text-stone-300"}`}>
                    Event Type
                  </label>
                  <select
                    value={newEvent.eventType}
                    onChange={(e) => setNewEvent({ ...newEvent, eventType: e.target.value as CalendarEventType })}
                    className={`w-full h-10 px-3 rounded-xl border focus:outline-none focus:border-[#EA580C] font-bold ${
                      isDay
                        ? "bg-white border-stone-400 text-black"
                        : "bg-zinc-900 border-zinc-700 text-white"
                    }`}
                  >
                    <option value="gig">🔥 Catering Gig</option>
                    <option value="prep">🥩 Smoke Prep &amp; Brine</option>
                    <option value="logistics">🚚 Rig &amp; Wood Restock</option>
                    <option value="consultation">📞 Tasting / Consultation</option>
                    <option value="other">★ General Schedule</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className={`font-black uppercase tracking-wider block ${isDay ? "text-black" : "text-stone-300"}`}>
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={newEvent.eventDate}
                    onChange={(e) => setNewEvent({ ...newEvent, eventDate: e.target.value })}
                    className={`w-full h-10 px-3 rounded-xl border focus:outline-none focus:border-[#EA580C] font-bold ${
                      isDay
                        ? "bg-white border-stone-400 text-black"
                        : "bg-zinc-900 border-zinc-700 text-white"
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className={`font-black uppercase tracking-wider block ${isDay ? "text-black" : "text-stone-300"}`}>
                    Time Slot
                  </label>
                  <input
                    type="text"
                    value={newEvent.timeSlot}
                    onChange={(e) => setNewEvent({ ...newEvent, timeSlot: e.target.value })}
                    placeholder="e.g. 1:00 PM - 5:00 PM"
                    className={`w-full h-10 px-3 rounded-xl border focus:outline-none focus:border-[#EA580C] font-bold ${
                      isDay
                        ? "bg-white border-stone-400 text-black"
                        : "bg-zinc-900 border-zinc-700 text-white"
                    }`}
                  />
                </div>

                <div className="space-y-1">
                  <label className={`font-black uppercase tracking-wider block ${isDay ? "text-black" : "text-stone-300"}`}>
                    Guest Count
                  </label>
                  <input
                    type="number"
                    value={newEvent.guestCount || ""}
                    onChange={(e) => setNewEvent({ ...newEvent, guestCount: Number(e.target.value) })}
                    placeholder="e.g. 50"
                    className={`w-full h-10 px-3 rounded-xl border focus:outline-none focus:border-[#EA580C] font-bold ${
                      isDay
                        ? "bg-white border-stone-400 text-black"
                        : "bg-zinc-900 border-zinc-700 text-white"
                    }`}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className={`font-black uppercase tracking-wider block ${isDay ? "text-black" : "text-stone-300"}`}>
                  Location / Venue
                </label>
                <input
                  type="text"
                  value={newEvent.location}
                  onChange={(e) => setNewEvent({ ...newEvent, location: e.target.value })}
                  placeholder="Venue address or Commissary Hub"
                  className={`w-full h-10 px-3 rounded-xl border focus:outline-none focus:border-[#EA580C] font-bold ${
                    isDay
                      ? "bg-white border-stone-400 text-black"
                      : "bg-zinc-900 border-zinc-700 text-white"
                  }`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className={`font-black uppercase tracking-wider block ${isDay ? "text-black" : "text-stone-300"}`}>
                    Client Name
                  </label>
                  <input
                    type="text"
                    value={newEvent.clientName}
                    onChange={(e) => setNewEvent({ ...newEvent, clientName: e.target.value })}
                    placeholder="e.g. Marcus Vance"
                    className={`w-full h-10 px-3 rounded-xl border focus:outline-none focus:border-[#EA580C] font-bold ${
                      isDay
                        ? "bg-white border-stone-400 text-black"
                        : "bg-zinc-900 border-zinc-700 text-white"
                    }`}
                  />
                </div>

                <div className="space-y-1">
                  <label className={`font-black uppercase tracking-wider block ${isDay ? "text-black" : "text-stone-300"}`}>
                    Client Phone
                  </label>
                  <input
                    type="text"
                    value={newEvent.clientPhone}
                    onChange={(e) => setNewEvent({ ...newEvent, clientPhone: e.target.value })}
                    placeholder="e.g. (773) 555-0199"
                    className={`w-full h-10 px-3 rounded-xl border focus:outline-none focus:border-[#EA580C] font-bold ${
                      isDay
                        ? "bg-white border-stone-400 text-black"
                        : "bg-zinc-900 border-zinc-700 text-white"
                    }`}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className={`font-black uppercase tracking-wider block ${isDay ? "text-black" : "text-stone-300"}`}>
                  Notes &amp; Details
                </label>
                <textarea
                  rows={3}
                  value={newEvent.notes}
                  onChange={(e) => setNewEvent({ ...newEvent, notes: e.target.value })}
                  placeholder="Meats, setup times, trailer parking logistics..."
                  className={`w-full p-3 rounded-xl border focus:outline-none focus:border-[#EA580C] resize-none font-bold ${
                    isDay
                      ? "bg-white border-stone-400 text-black"
                      : "bg-zinc-900 border-zinc-700 text-white"
                  }`}
                />
              </div>

              <div className={`flex items-center justify-end gap-3 pt-2 border-t ${isDay ? "border-stone-200" : "border-zinc-800"}`}>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className={`px-4 py-2 rounded-xl border font-black transition-colors ${
                    isDay
                      ? "border-stone-300 text-black hover:bg-stone-100"
                      : "border-zinc-700 text-stone-300 hover:text-white"
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#EA580C] hover:bg-[#C84A0A] text-white font-black tracking-wide cursor-pointer shadow-xs"
                >
                  Add to Calendar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. BLOW-UP EVENT DETAILS POPUP MODAL */}
      {blowUpEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className={`w-full max-w-2xl rounded-3xl border shadow-2xl p-6 sm:p-7 space-y-5 max-h-[90vh] overflow-y-auto ${
              isDay ? "bg-white border-stone-300 text-black" : "bg-[#141210] border-zinc-800 text-white"
            }`}
          >
            {/* Header */}
            <div className={`flex items-start justify-between gap-3 border-b pb-4 ${isDay ? "border-stone-200" : "border-zinc-800"}`}>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      isDay
                        ? (EVENT_TYPE_META[blowUpEvent.eventType] || EVENT_TYPE_META.other).chipDay
                        : (EVENT_TYPE_META[blowUpEvent.eventType] || EVENT_TYPE_META.other).chipDark
                    }`}
                  >
                    {(EVENT_TYPE_META[blowUpEvent.eventType] || EVENT_TYPE_META.other).icon}{" "}
                    {(EVENT_TYPE_META[blowUpEvent.eventType] || EVENT_TYPE_META.other).label}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-md text-[10px] font-black border uppercase tracking-wider ${
                      blowUpEvent.isCompleted
                        ? "bg-emerald-100 border-emerald-300 text-emerald-950 font-black"
                        : isDay
                        ? "bg-amber-100 border-amber-300 text-amber-950 font-black"
                        : "bg-amber-950/60 border-amber-500/30 text-amber-300 font-bold"
                    }`}
                  >
                    {blowUpEvent.isCompleted ? "✓ Completed" : "⏳ Scheduled"}
                  </span>
                </div>
                <h3 className={`text-xl sm:text-2xl font-black mt-0.5 ${isDay ? "text-black" : "text-white"}`}>
                  {blowUpEvent.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBlowUpEvent(null)}
                className={`w-8 h-8 rounded-full font-bold flex items-center justify-center text-sm cursor-pointer transition-colors ${
                  isDay ? "bg-stone-200 hover:bg-stone-300 text-black" : "bg-zinc-800 hover:bg-zinc-700 text-white"
                }`}
              >
                ✕
              </button>
            </div>

            {/* Quick Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className={`p-3 rounded-xl border ${isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-800"}`}>
                <span className={`text-[10px] uppercase font-black block ${isDay ? "text-black" : "text-stone-400"}`}>Event Date</span>
                <span className={`text-xs font-black mt-0.5 block ${isDay ? "text-black" : "text-white"}`}>
                  {blowUpEvent.eventDate}
                </span>
              </div>
              <div className={`p-3 rounded-xl border ${isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-800"}`}>
                <span className={`text-[10px] uppercase font-black block ${isDay ? "text-black" : "text-stone-400"}`}>Time Slot</span>
                <span className={`text-xs font-black mt-0.5 block ${isDay ? "text-black" : "text-white"}`}>
                  {blowUpEvent.timeSlot || "All Day"}
                </span>
              </div>
              <div className={`p-3 rounded-xl border ${isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-800"}`}>
                <span className={`text-[10px] uppercase font-black block ${isDay ? "text-black" : "text-stone-400"}`}>Guest Count</span>
                <span className={`text-xs font-black mt-0.5 block ${isDay ? "text-black" : "text-white"}`}>
                  {blowUpEvent.guestCount ? `${blowUpEvent.guestCount} Guests` : "N/A"}
                </span>
              </div>
              <div className={`p-3 rounded-xl border ${isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-800"}`}>
                <span className={`text-[10px] uppercase font-black block ${isDay ? "text-black" : "text-stone-400"}`}>Category</span>
                <span className={`text-xs font-black capitalize mt-0.5 block ${isDay ? "text-black" : "text-white"}`}>
                  {blowUpEvent.eventType}
                </span>
              </div>
            </div>

            {/* Logistics & Client Details */}
            <div className={`p-4 rounded-xl border space-y-1.5 ${isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-800"}`}>
              <div className={`text-xs font-black flex items-center justify-between ${isDay ? "text-black" : "text-white"}`}>
                <span>Event Logistics &amp; Contacts</span>
                <span className="text-[#EA580C] text-[11px] font-mono font-bold">ID: {blowUpEvent.id}</span>
              </div>
              <div className={`text-xs font-bold ${isDay ? "text-black" : "text-stone-200"}`}>
                <strong className={isDay ? "text-black font-black" : "text-white font-bold"}>Location / Venue:</strong>{" "}
                {blowUpEvent.location || "Commercial Smokehouse Commissary Hub"}
              </div>
              {blowUpEvent.clientName && (
                <div className={`text-xs font-bold ${isDay ? "text-black" : "text-stone-200"}`}>
                  <strong className={isDay ? "text-black font-black" : "text-white font-bold"}>Client Name:</strong>{" "}
                  {blowUpEvent.clientName}
                </div>
              )}
              {blowUpEvent.clientPhone && (
                <div className={`text-xs font-bold ${isDay ? "text-black" : "text-stone-200"}`}>
                  <strong className={isDay ? "text-black font-black" : "text-white font-bold"}>Client Phone:</strong>{" "}
                  {blowUpEvent.clientPhone}
                </div>
              )}
            </div>

            {/* Notes & Prep Specifications */}
            <div className="space-y-1.5">
              <span className={`text-[11px] font-black uppercase tracking-wider block ${isDay ? "text-black" : "text-stone-300"}`}>
                📝 Smoke Prep, Rig Logistics &amp; Special Instructions:
              </span>
              <div
                className={`p-4 rounded-xl border max-h-[220px] overflow-y-auto leading-relaxed text-xs sm:text-sm whitespace-pre-wrap font-sans font-bold ${
                  isDay ? "bg-white border-stone-400 text-black" : "bg-zinc-900 border-zinc-800 text-stone-200"
                }`}
              >
                {blowUpEvent.notes || "No additional instructions recorded for this event."}
              </div>
            </div>

            {/* Modal Bottom Buttons */}
            <div className={`flex flex-wrap items-center justify-between gap-3 pt-3 border-t ${isDay ? "border-stone-200" : "border-zinc-800"}`}>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingEvent({ ...blowUpEvent });
                    setBlowUpEvent(null);
                  }}
                  className={`h-8 px-3 rounded-lg border text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                    isDay
                      ? "bg-white border-stone-400 text-black hover:bg-stone-100"
                      : "bg-zinc-800 border-zinc-700 text-stone-200 hover:bg-zinc-700"
                  }`}
                >
                  <span className="text-[#EA580C]">✏️</span>
                  <span>Edit Event</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleToggleComplete(blowUpEvent.id);
                  }}
                  className={`h-8 px-3 rounded-lg border text-xs font-black transition-all cursor-pointer ${
                    blowUpEvent.isCompleted
                      ? "bg-emerald-500/20 text-emerald-800 border-emerald-400 font-black"
                      : isDay
                      ? "bg-stone-100 hover:bg-stone-200 border-stone-400 text-black font-black"
                      : "bg-zinc-800 hover:bg-zinc-700 border-zinc-700 text-white"
                  }`}
                >
                  {blowUpEvent.isCompleted ? "✓ Completed (Click to Re-open)" : "Mark Done"}
                </button>

                {/* Delete Event Button */}
                <button
                  type="button"
                  onClick={() => handleDeleteEvent(blowUpEvent.id)}
                  className="h-8 px-3 rounded-lg border border-red-300 dark:border-red-800/60 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-950/70 text-red-700 dark:text-red-300 text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <span>🗑️</span>
                  <span>Delete Event</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setBlowUpEvent(null)}
                className="h-8 px-4 rounded-lg bg-[#EA580C] hover:bg-[#C84A0A] text-white text-xs font-black cursor-pointer shadow-xs"
              >
                Close Slip
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. EDIT EVENT DETAILS MODAL */}
      {editingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className={`w-full max-w-lg rounded-3xl p-6 sm:p-8 border shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto ${
              isDay ? "bg-white border-stone-300 text-black" : "bg-[#141417] border-zinc-800 text-white"
            }`}
          >
            <div className={`flex items-center justify-between border-b pb-3 ${isDay ? "border-stone-200" : "border-zinc-800"}`}>
              <div>
                <span className="text-[11px] font-black uppercase tracking-widest text-[#FF7A00]">
                  Edit Schedule Item
                </span>
                <h3 className={`font-display text-xl sm:text-2xl font-black ${isDay ? "text-black" : "text-white"}`}>
                  Update Event Details
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                className={`w-8 h-8 rounded-full font-bold flex items-center justify-center text-sm cursor-pointer transition-colors ${
                  isDay ? "bg-stone-200 hover:bg-stone-300 text-black" : "bg-zinc-800 hover:bg-zinc-700 text-white"
                }`}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateEvent} className="space-y-4 text-xs font-bold">
              <div className="space-y-1">
                <label className={`font-black uppercase tracking-wider block ${isDay ? "text-black" : "text-stone-300"}`}>
                  Event Title *
                </label>
                <input
                  type="text"
                  required
                  value={editingEvent.title}
                  onChange={(e) => setEditingEvent({ ...editingEvent, title: e.target.value })}
                  placeholder="e.g. Wedding Catering: 65 Guests"
                  className={`w-full h-10 px-3 rounded-xl border focus:outline-none focus:border-[#EA580C] font-bold ${
                    isDay
                      ? "bg-white border-stone-400 text-black"
                      : "bg-zinc-900 border-zinc-700 text-white"
                  }`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className={`font-black uppercase tracking-wider block ${isDay ? "text-black" : "text-stone-300"}`}>
                    Event Type
                  </label>
                  <select
                    value={editingEvent.eventType}
                    onChange={(e) => setEditingEvent({ ...editingEvent, eventType: e.target.value as CalendarEventType })}
                    className={`w-full h-10 px-3 rounded-xl border focus:outline-none focus:border-[#EA580C] font-bold ${
                      isDay
                        ? "bg-white border-stone-400 text-black"
                        : "bg-zinc-900 border-zinc-700 text-white"
                    }`}
                  >
                    <option value="gig">🔥 Catering Gig</option>
                    <option value="prep">🥩 Smoke Prep &amp; Brine</option>
                    <option value="logistics">🚚 Rig &amp; Wood Restock</option>
                    <option value="consultation">📞 Tasting / Consultation</option>
                    <option value="other">★ General Schedule</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className={`font-black uppercase tracking-wider block ${isDay ? "text-black" : "text-stone-300"}`}>
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={editingEvent.eventDate}
                    onChange={(e) => setEditingEvent({ ...editingEvent, eventDate: e.target.value })}
                    className={`w-full h-10 px-3 rounded-xl border focus:outline-none focus:border-[#EA580C] font-bold ${
                      isDay
                        ? "bg-white border-stone-400 text-black"
                        : "bg-zinc-900 border-zinc-700 text-white"
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className={`font-black uppercase tracking-wider block ${isDay ? "text-black" : "text-stone-300"}`}>
                    Time Slot
                  </label>
                  <input
                    type="text"
                    value={editingEvent.timeSlot || ""}
                    onChange={(e) => setEditingEvent({ ...editingEvent, timeSlot: e.target.value })}
                    placeholder="e.g. 1:00 PM - 5:00 PM"
                    className={`w-full h-10 px-3 rounded-xl border focus:outline-none focus:border-[#EA580C] font-bold ${
                      isDay
                        ? "bg-white border-stone-400 text-black"
                        : "bg-zinc-900 border-zinc-700 text-white"
                    }`}
                  />
                </div>

                <div className="space-y-1">
                  <label className={`font-black uppercase tracking-wider block ${isDay ? "text-black" : "text-stone-300"}`}>
                    Guest Count
                  </label>
                  <input
                    type="number"
                    value={editingEvent.guestCount || ""}
                    onChange={(e) => setEditingEvent({ ...editingEvent, guestCount: e.target.value ? Number(e.target.value) : undefined })}
                    placeholder="e.g. 65"
                    className={`w-full h-10 px-3 rounded-xl border focus:outline-none focus:border-[#EA580C] font-bold ${
                      isDay
                        ? "bg-white border-stone-400 text-black"
                        : "bg-zinc-900 border-zinc-700 text-white"
                    }`}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className={`font-black uppercase tracking-wider block ${isDay ? "text-black" : "text-stone-300"}`}>
                  Location / Venue
                </label>
                <input
                  type="text"
                  value={editingEvent.location || ""}
                  onChange={(e) => setEditingEvent({ ...editingEvent, location: e.target.value })}
                  placeholder="Venue address or Commissary Hub"
                  className={`w-full h-10 px-3 rounded-xl border focus:outline-none focus:border-[#EA580C] font-bold ${
                    isDay
                      ? "bg-white border-stone-400 text-black"
                      : "bg-zinc-900 border-zinc-700 text-white"
                  }`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className={`font-black uppercase tracking-wider block ${isDay ? "text-black" : "text-stone-300"}`}>
                    Client Name
                  </label>
                  <input
                    type="text"
                    value={editingEvent.clientName || ""}
                    onChange={(e) => setEditingEvent({ ...editingEvent, clientName: e.target.value })}
                    placeholder="e.g. Marcus Vance"
                    className={`w-full h-10 px-3 rounded-xl border focus:outline-none focus:border-[#EA580C] font-bold ${
                      isDay
                        ? "bg-white border-stone-400 text-black"
                        : "bg-zinc-900 border-zinc-700 text-white"
                    }`}
                  />
                </div>

                <div className="space-y-1">
                  <label className={`font-black uppercase tracking-wider block ${isDay ? "text-black" : "text-stone-300"}`}>
                    Client Phone
                  </label>
                  <input
                    type="text"
                    value={editingEvent.clientPhone || ""}
                    onChange={(e) => setEditingEvent({ ...editingEvent, clientPhone: e.target.value })}
                    placeholder="e.g. (773) 555-0199"
                    className={`w-full h-10 px-3 rounded-xl border focus:outline-none focus:border-[#EA580C] font-bold ${
                      isDay
                        ? "bg-white border-stone-400 text-black"
                        : "bg-zinc-900 border-zinc-700 text-white"
                    }`}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className={`font-black uppercase tracking-wider block ${isDay ? "text-black" : "text-stone-300"}`}>
                  Notes &amp; Details
                </label>
                <textarea
                  rows={4}
                  value={editingEvent.notes || ""}
                  onChange={(e) => setEditingEvent({ ...editingEvent, notes: e.target.value })}
                  placeholder="Meats, setup times, trailer parking logistics..."
                  className={`w-full p-3 rounded-xl border focus:outline-none focus:border-[#EA580C] resize-none font-bold ${
                    isDay
                      ? "bg-white border-stone-400 text-black"
                      : "bg-zinc-900 border-zinc-700 text-white"
                  }`}
                />
              </div>

              <div className={`flex items-center justify-end gap-3 pt-3 border-t ${isDay ? "border-stone-200" : "border-zinc-800"}`}>
                <button
                  type="button"
                  onClick={() => setEditingEvent(null)}
                  className={`px-4 py-2 rounded-xl border font-black transition-colors ${
                    isDay
                      ? "border-stone-300 text-black hover:bg-stone-100"
                      : "border-zinc-700 text-stone-300 hover:text-white"
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#EA580C] hover:bg-[#C84A0A] text-white font-black tracking-wide cursor-pointer shadow-xs"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
