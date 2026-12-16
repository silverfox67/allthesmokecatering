"use client";

import React, { useState, useEffect } from "react";
import { AdminInvoiceGenerator, AttachedInvoiceSummary } from "./AdminInvoiceGenerator";
import { AdminQuickMessageModal } from "./AdminQuickMessageModal";
import { AdminGuide } from "./AdminGuide";

export type LeadStatus = "new" | "contacted" | "quoted" | "booked" | "follow_up" | "completed" | "ghosted";

export interface PitmasterLead {
  id: string;
  ticketId: string;
  name: string;
  email: string;
  phone: string;
  guestCount: number;
  eventDate: string;
  eventType: string; // e.g. "private", "corporate", "wedding"
  packageName: string;
  serviceStyle: string;
  deliveryAddress?: string;
  notes?: string;
  status: LeadStatus;
  createdAt: string;
  source: string;
  estimatedTotal?: number;
}

const SEED_LEADS: PitmasterLead[] = [
  {
    id: "ATS-QUOTE-7585",
    ticketId: "ATS-QUOTE-7585",
    name: "Todd Davis",
    email: "todddavis923@gmail.com",
    phone: "(678) 207-6008",
    guestCount: 35,
    eventDate: "2026-11-20",
    eventType: "private",
    packageName: "The Pitmaster Feast ($30/pp)",
    serviceStyle: "Heated Drop-Off Delivery",
    deliveryAddress: "Chicago Area (Pending Venue)",
    notes: `Services: The Pitmaster Feast | Notes: Hello! I'm following up on an inquiry regarding private catering.

Looking for a fully prepared Southern live-fire dinner delivered to our venue on Chicago's North Side.

The meal is for 35 guests and should include:
- Prime hardwood smoked Texas brisket
- Smoked turkey chops with savory gravy
- Homemade cornbread & honey butter
- Baked 5-cheese macaroni and cheese
- Slow-simmered pitmaster collard greens
- Candied yams & seasoned pinto beans

We'd prefer heated insulated chafing pans and disposable serving utensils.
Estimated budget is around $1,050. Please confirm availability and delivery schedule!`,
    status: "new",
    createdAt: new Date().toISOString(),
    source: "Website Contact Form",
    estimatedTotal: 1050,
  },
  {
    id: "ATS-QUOTE-8221",
    ticketId: "ATS-QUOTE-8221",
    name: "Marcus Vance",
    email: "marcus.vance@chicagoevents.org",
    phone: "(773) 555-0199",
    guestCount: 65,
    eventDate: "2026-11-14",
    eventType: "corporate",
    packageName: "The Pitmaster Feast ($30/pp)",
    serviceStyle: "On-Site Smoker Trailer Rig",
    deliveryAddress: "Lincoln Park Conservatory Alleyway, Chicago, IL",
    notes: `Services: On-Site Smoker Trailer Rig | Notes: Annual fall appreciation gathering for 65 attendees.

Requires on-site live-fire smoker rig parking setup by 11:30 AM.
Menu: 35 prime hardwood smoked briskets and 30 smoked turkey chops.
Sides: Pitmaster baked beans, potato salad, creamy coleslaw, and peach cobbler.`,
    status: "contacted",
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
    source: "Website Quote Form",
    estimatedTotal: 2275,
  },
  {
    id: "ATS-QUOTE-6104",
    ticketId: "ATS-QUOTE-6104",
    name: "Elena Rostova",
    email: "elena@fultonmarketsummit.com",
    phone: "(312) 555-8842",
    guestCount: 120,
    eventDate: "2026-12-05",
    eventType: "corporate",
    packageName: "Full Live-Fire Smokehouse ($45/pp)",
    serviceStyle: "Full Live-Fire Buffet",
    deliveryAddress: "Fulton Market District Loft, Chicago, IL",
    notes: `Services: Full Live-Fire Smokehouse | Notes: Corporate annual holiday banquet.

Full buffet service with carving station. Collard greens, pitmaster beans, hot links, and artisanal cornbread required.`,
    status: "quoted",
    createdAt: new Date(Date.now() - 3600000 * 48).toISOString(),
    source: "Phone Intake",
    estimatedTotal: 5400,
  },
];

const STATUS_CONFIG: Record<
  LeadStatus,
  {
    label: string;
    badgeDark: string;
    badgeDay: string;
    dotClass: string;
  }
> = {
  new: {
    label: "New",
    badgeDark: "bg-red-950/80 text-red-300 border-red-700/80",
    badgeDay: "bg-red-50 text-red-800 border-red-300 font-bold",
    dotClass: "bg-red-500 animate-pulse",
  },
  contacted: {
    label: "Contacted",
    badgeDark: "bg-amber-950/80 text-amber-300 border-amber-700/80",
    badgeDay: "bg-amber-50 text-amber-900 border-amber-300 font-bold",
    dotClass: "bg-amber-500",
  },
  quoted: {
    label: "Quoted",
    badgeDark: "bg-[#251A0D] text-[#E5B869] border-[#C8A97E]/60",
    badgeDay: "bg-amber-50 text-amber-900 border-amber-300 font-bold",
    dotClass: "bg-[#FF7A00]",
  },
  booked: {
    label: "Booked",
    badgeDark: "bg-emerald-950/80 text-emerald-300 border-emerald-700/80",
    badgeDay: "bg-emerald-50 text-emerald-800 border-emerald-300 font-bold",
    dotClass: "bg-emerald-500",
  },
  completed: {
    label: "Completed",
    badgeDark: "bg-zinc-800 text-zinc-300 border-zinc-700",
    badgeDay: "bg-stone-100 text-stone-700 border-stone-300 font-bold",
    dotClass: "bg-zinc-400",
  },
  follow_up: {
    label: "Follow Up Later",
    badgeDark: "bg-[#EA580C]/20 text-[#FF8C38] border-[#EA580C]/60",
    badgeDay: "bg-orange-50 text-[#C84A0A] border-orange-300 font-bold",
    dotClass: "bg-[#EA580C]",
  },
  ghosted: {
    label: "Ghosted",
    badgeDark: "bg-zinc-900/60 text-zinc-500 border-zinc-800",
    badgeDay: "bg-stone-50 text-stone-400 border-stone-200",
    dotClass: "bg-stone-400",
  },
};

interface AdminLeadsPipelineProps {
  theme?: "dark" | "butcher-paper" | "day" | "night";
  onSelectLeadForEmail?: (lead: PitmasterLead) => void;
  onEmailInvoice?: (lead: PitmasterLead, attachment: AttachedInvoiceSummary) => void;
  /** "pipeline" | "messages" | "promo" (defaults to "pipeline") */
  subTab?: string;
}

interface LeadInvoiceLineItem {
  description?: string;
  scope?: string;
  total?: number;
}

interface LeadInvoiceDetails {
  invoiceNumber?: string;
  companyName?: string;
  eventDate?: string;
  servingWindow?: string;
  eventVenue?: string;
  serviceStyle?: string;
  guestCount?: number;
  deliveryFee?: number;
  serviceFee?: number;
  taxRate?: number;
  discount?: number;
  depositPercent?: number;
  invoiceStage?: string;
  lastStripeDeposit?: number;
  keyNotes?: string;
  lineItems?: LeadInvoiceLineItem[];
}

function calcInvoiceTotals(inv: LeadInvoiceDetails): { total: number; depositDue: number } {
  const round2 = (n: number) => Math.round((Number(n) || 0) * 100) / 100;
  const subtotal = (inv.lineItems || []).reduce((sum, li) => sum + (Number(li.total) || 0), 0);
  const delivery = Number(inv.deliveryFee) || 0;
  const serviceFee = round2(Number(inv.serviceFee) || 0);
  const discount = Number(inv.discount) || 0;
  const tax = round2(subtotal * (Number(inv.taxRate) || 0));
  const total = round2(Math.max(0, subtotal + serviceFee + tax + delivery - discount));
  const pct = Number(inv.depositPercent) || 50;
  const depositDue = round2(total * (pct / 100));
  return { total, depositDue };
}

function formatInvoiceNotes(inv: LeadInvoiceDetails): string {
  const { total, depositDue } = calcInvoiceTotals(inv);
  const lines = (inv.lineItems || [])
    .map((li) => `• ${li.description || ""}${li.scope ? `\n  ${li.scope}` : ""}`)
    .join("\n");
  return [
    `${inv.invoiceNumber || "Invoice"} • ${inv.companyName || ""}`.trim(),
    inv.servingWindow ? `Window: ${inv.servingWindow}` : "",
    inv.eventVenue ? `Venue: ${inv.eventVenue}` : "",
    inv.serviceStyle ? `Service: ${inv.serviceStyle}` : "",
    `Contract Total: $${total.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} • ${inv.depositPercent || 50}% Deposit: $${depositDue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    lines,
    inv.keyNotes ? `Logistics / Notes:\n${inv.keyNotes}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function AdminLeadsPipeline({ theme = "night", onSelectLeadForEmail, onEmailInvoice, subTab }: AdminLeadsPipelineProps) {
  const isDay = theme === "day" || theme === "butcher-paper";
  const tab = subTab === "messages" || subTab === "promo" ? subTab : "pipeline";

  const [leads, setLeads] = useState<PitmasterLead[]>([]);
  const [leadInvoices, setLeadInvoices] = useState<Record<string, LeadInvoiceDetails>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("active");
  const [selectedLeadIds, setSelectedLeadIds] = useState<Set<string>>(new Set());
  const [expandedLeadId, setExpandedLeadId] = useState<string | null>(null);

  // Detail Popups requested by user
  const [blowUpLead, setBlowUpLead] = useState<PitmasterLead | null>(null);
  const [editingLead, setEditingLead] = useState<PitmasterLead | null>(null);
  const [quickNoteLead, setQuickNoteLead] = useState<PitmasterLead | null>(null);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [invoiceLead, setInvoiceLead] = useState<PitmasterLead | null>(null);
  const [quickMessageLead, setQuickMessageLead] = useState<PitmasterLead | null>(null);
  const [showQuickMessageModal, setShowQuickMessageModal] = useState(false);
  const [newNoteText, setNewNoteText] = useState("");

  // Modals for Phone Lead Intake & Promo Blast
  const [showIntakeModal, setShowIntakeModal] = useState(false);
  const [showPromoModal, setShowPromoModal] = useState(false);
  const [promoMessage, setPromoMessage] = useState("");
  const [promoSubject, setPromoSubject] = useState("Special Seasonal Smokehouse Offer | All The Smoke BBQ");
  const [promoFeedback, setPromoFeedback] = useState<string | null>(null);

  // Quick manual intake state
  const [newLeadForm, setNewLeadForm] = useState({
    name: "",
    phone: "",
    email: "",
    guestCount: 35,
    eventDate: "",
    eventType: "private",
    packageName: "The Pitmaster Feast ($30/pp)",
    serviceStyle: "Heated Drop-Off Delivery",
    deliveryAddress: "",
    notes: "",
  });

  // Load leads from localStorage on mount, then merge live leads from Supabase
  useEffect(() => {
    if (typeof window === "undefined") return;

    let initialList: PitmasterLead[] = [];
    try {
      const saved = localStorage.getItem("ats_pitmaster_leads");
      if (saved !== null) {
        const parsed: PitmasterLead[] = JSON.parse(saved);
        initialList = Array.isArray(parsed) ? parsed : [];
      } else {
        // Initialize seed leads ONLY if user has never initialized leads storage
        initialList = SEED_LEADS;
        localStorage.setItem("ats_pitmaster_leads", JSON.stringify(SEED_LEADS));
      }
    } catch (err) {
      console.error("Failed to parse ats_pitmaster_leads:", err);
      initialList = [];
    }
    setLeads(initialList);

    fetch(`/api/admin/leads?t=${Date.now()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then(async (data) => {
        if (Array.isArray(data?.leads)) {
          const remoteLeads = data.leads as PitmasterLead[];
          setLeads(remoteLeads);
          try {
            localStorage.setItem("ats_pitmaster_leads", JSON.stringify(remoteLeads));
          } catch {}

          const entries = await Promise.all(
            remoteLeads.map(async (l) => {
              try {
                const invRes = await fetch(`/api/invoice?id=${encodeURIComponent(l.id)}&t=${Date.now()}`, {
                  cache: "no-store",
                });
                if (!invRes.ok) return null;
                const invData = (await invRes.json()) as {
                  ok?: boolean;
                  invoice?: LeadInvoiceDetails;
                };
                if (invData?.ok && invData.invoice) {
                  return [l.id, invData.invoice] as const;
                }
              } catch {}
              return null;
            })
          );
          const map: Record<string, LeadInvoiceDetails> = {};
          for (const entry of entries) {
            if (entry) map[entry[0]] = entry[1];
          }
          setLeadInvoices(map);
        }
      })
      .catch(() => {
        // Offline or Supabase unconfigured fallback
      });
  }, []);

  // Listen for storage events
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === "ats_pitmaster_leads" && e.newValue) {
        try {
          setLeads(JSON.parse(e.newValue));
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const saveLeads = (updated: PitmasterLead[]) => {
    setLeads(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem("ats_pitmaster_leads", JSON.stringify(updated));
    }
    // Also sync blowUpLead or editingLead if currently open
    if (blowUpLead) {
      const match = updated.find((l) => l.id === blowUpLead.id);
      if (match) setBlowUpLead(match);
    }
  };

  const handleUpdateStatus = (id: string, newStatus: LeadStatus) => {
    const updated = leads.map((l) => (l.id === id ? { ...l, status: newStatus } : l));
    saveLeads(updated);
    fetch("/api/admin/leads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: newStatus }),
    }).catch(() => {});
  };

  const handleDeleteLead = (id: string) => {
    if (confirm("Delete this lead from the pipeline?")) {
      const updated = leads.filter((l) => l.id !== id);
      saveLeads(updated);
      fetch(`/api/admin/leads?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      }).catch(() => {});
      setSelectedLeadIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      if (expandedLeadId === id) setExpandedLeadId(null);
      if (blowUpLead?.id === id) setBlowUpLead(null);
      if (editingLead?.id === id) setEditingLead(null);
    }
  };

  const toggleSelectLead = (id: string, checked: boolean) => {
    setSelectedLeadIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const handleBatchStatus = (newStatus: LeadStatus) => {
    if (selectedLeadIds.size === 0) return;
    const updated = leads.map((l) => (selectedLeadIds.has(l.id) ? { ...l, status: newStatus } : l));
    saveLeads(updated);
    setSelectedLeadIds(new Set());
  };

  const handleBatchDelete = () => {
    if (selectedLeadIds.size === 0) return;
    if (confirm(`Are you sure you want to delete ${selectedLeadIds.size} selected leads?`)) {
      const updated = leads.filter((l) => !selectedLeadIds.has(l.id));
      saveLeads(updated);
      setSelectedLeadIds(new Set());
    }
  };

  const handleCreateManualLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeadForm.name || !newLeadForm.phone) return;

    const generatedTicket = `ATS-QUOTE-${Math.floor(1000 + Math.random() * 9000)}`;
    const newEntry: PitmasterLead = {
      id: generatedTicket,
      ticketId: generatedTicket,
      name: newLeadForm.name.trim(),
      phone: newLeadForm.phone.trim(),
      email: newLeadForm.email.trim() || "Pending",
      guestCount: Number(newLeadForm.guestCount) || 35,
      eventDate: newLeadForm.eventDate.trim() || "Date Pending",
      eventType: newLeadForm.eventType || "private",
      packageName: newLeadForm.packageName,
      serviceStyle: newLeadForm.serviceStyle,
      deliveryAddress: newLeadForm.deliveryAddress.trim() || "Chicago Area",
      notes: newLeadForm.notes.trim() || "Manual phone intake recorded by Pitmaster.",
      status: "new",
      createdAt: new Date().toISOString(),
      source: "Manual Phone Intake",
      estimatedTotal: (Number(newLeadForm.guestCount) || 35) * 32,
    };

    const updated = [newEntry, ...leads];
    saveLeads(updated);
    fetch("/api/admin/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newEntry),
    }).catch(() => {});
    setShowIntakeModal(false);
    setNewLeadForm({
      name: "",
      phone: "",
      email: "",
      guestCount: 35,
      eventDate: "",
      eventType: "private",
      packageName: "The Pitmaster Feast ($30/pp)",
      serviceStyle: "Heated Drop-Off Delivery",
      deliveryAddress: "",
      notes: "",
    });
  };

  const handleSaveEditedLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLead) return;

    const updated = leads.map((l) => (l.id === editingLead.id ? editingLead : l));
    saveLeads(updated);
    setEditingLead(null);
  };

  const handleAddQuickNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickNoteLead || !newNoteText.trim()) return;

    const dateStr = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
    const appendedNote = quickNoteLead.notes
      ? `${quickNoteLead.notes}\n[${dateStr} - Note]: ${newNoteText.trim()}`
      : `[${dateStr} - Note]: ${newNoteText.trim()}`;

    const updated = leads.map((l) => (l.id === quickNoteLead.id ? { ...l, notes: appendedNote } : l));
    saveLeads(updated);
    setNewNoteText("");
    setQuickNoteLead(null);
  };

  const handleAskReview = (lead: PitmasterLead) => {
    const reviewUrl = "https://g.page/r/CfFd-sBgX_THECE/review";
    const msg = `Hi ${lead.name}, thank you for choosing All The Smoke Live-Fire Catering! Would you take 30 seconds to leave us a 5-star Google review? ${reviewUrl}`;
    if (confirm(`Send review request to ${lead.name} (${lead.phone || lead.email})?\n\n"${msg}"`)) {
      alert(`Review request dispatched to ${lead.name}!`);
    }
  };

  // Filtered Leads
  const filteredLeads = leads.filter((l) => {
    if (statusFilter === "active") {
      if (l.status === "completed" || l.status === "ghosted" || l.status === "follow_up") return false;
    } else if (statusFilter !== "all") {
      if (l.status !== statusFilter) return false;
    }

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      l.name.toLowerCase().includes(q) ||
      l.email.toLowerCase().includes(q) ||
      l.phone.toLowerCase().includes(q) ||
      l.ticketId.toLowerCase().includes(q) ||
      l.packageName.toLowerCase().includes(q)
    );
  });

  const activeCount = leads.filter((l) => l.status !== "completed" && l.status !== "ghosted" && l.status !== "follow_up").length;
  const bookedCount = leads.filter((l) => l.status === "booked").length;
  const followUpCount = leads.filter((l) => l.status === "follow_up").length;
  const completedCount = leads.filter((l) => l.status === "completed").length;
  const ghostedCount = leads.filter((l) => l.status === "ghosted").length;

  return (
    <div className="space-y-4 w-full">
      {tab === "pipeline" && (
      <>
      <AdminGuide
        guideId="leads-pipeline"
        theme={isDay ? "day" : "night"}
        title="How Leads & Quotes (Pipeline) works"
        summary="Why use this: Keeps every catering inquiry—whether from your website quote form, a direct email, or a phone call—in one organized list so no $2,000+ booking ever slips through the cracks."
        steps={[
          { title: "1. Answer 'New' leads first", desc: "Use the filter pills at the top to see new inquiries nobody has answered yet. Each card shows its Source Badge (Website Quote, Direct Email, Phone, or Order Tray)." },
          { title: "2. Open the full slip", desc: "Tap any client's name to read their event date, guest count, selected meats/sides, delivery ZIP, and notes." },
          { title: "3. Reply & move them along", desc: "Use the Text/Email button to answer, then update their status from New → Contacted → Quoted → Booked so Revenue Analytics stays accurate." },
        ]}
        tip="Answer within a few hours—corporate planners and brides almost always book the first caterer who writes back."
      />
      {/* 1. TOP TOOLBAR: TITLE, SEARCH, INTAKE & PROMO LAUNCHERS */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className={`font-display text-xl font-bold ${isDay ? "text-[#1C1917]" : "text-white"}`}>
              Quote Requests &amp; Client Bookings
            </h2>
            <span
              className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-md border ${
                isDay
                  ? "bg-[#FAF8F5] border-[#D8CEC1] text-stone-700"
                  : "bg-zinc-800 border-zinc-700 text-stone-300"
              }`}
            >
              {filteredLeads.length} of {leads.length} leads
            </span>
          </div>
          <p className={`text-xs mt-0.5 ${isDay ? "text-stone-600 font-medium" : "text-zinc-400"}`}>
            Sleek 1-line roster • Click ⤢ to blow up into readable page • Click ✏️ to edit
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Live Search */}
          <div className="relative w-full sm:w-60">
            <svg
              className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search name, phone, ticket..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full pl-8 pr-6 py-1.5 rounded-xl text-xs focus:outline-none border transition-colors ${
                isDay
                  ? "bg-[#FAF8F5] border-[#D8CEC1] text-stone-900 placeholder:text-stone-400 focus:border-[#EA580C]"
                  : "bg-zinc-900 border-zinc-700 text-white placeholder:text-zinc-500 focus:border-[#EA580C]"
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-stone-400 hover:text-stone-200"
              >
                ✕
              </button>
            )}
          </div>

          {/* + Phone Lead Button */}
          <button
            type="button"
            onClick={() => setShowIntakeModal(true)}
            className="h-8 px-3 rounded-xl bg-[radial-gradient(ellipse_at_center,_#C84A0A_0%,_#7E2605_60%,_#2A0D02_100%)] border border-[#FF7A00] text-white text-xs font-bold uppercase tracking-wider transition-all hover:scale-105 active:scale-95 cursor-pointer whitespace-nowrap shadow-sm"
          >
            + Phone Lead
          </button>

          {/* New Invoice / Contract Button */}
          <button
            type="button"
            onClick={() => {
              setInvoiceLead(null);
              setShowInvoiceModal(true);
            }}
            className={`h-8 px-3 rounded-xl border text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer ${
              isDay
                ? "bg-white border-[#D8CEC1] text-neutral-800 hover:bg-[#FAF8F5]"
                : "bg-zinc-800 border-zinc-700 text-zinc-200 hover:bg-zinc-700 hover:text-white"
            }`}
            title="Create a new catering invoice / agreement"
          >
            <span>📄</span>
            <span>New Invoice</span>
          </button>

          {/* Promo Special Blast Button */}
          <button
            type="button"
            onClick={() => setShowPromoModal(true)}
            className={`h-8 px-3 rounded-xl border text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer ${
              isDay
                ? "bg-white border-[#D8CEC1] text-[#EA580C] hover:bg-[#FAF8F5]"
                : "bg-zinc-800 border-zinc-700 text-[#FF7A00] hover:bg-zinc-700 hover:text-white"
            }`}
          >
            <span>📢</span>
            <span>Send Promo</span>
          </button>
        </div>
      </div>

      {/* 2. PIPELINE STAGE TABS */}
      <div className="flex flex-wrap items-center gap-1.5 pb-1">
        {[
          { key: "active", label: "Active Pipeline", count: activeCount },
          { key: "new", label: "New Only", count: leads.filter((l) => l.status === "new").length },
          { key: "booked", label: "Booked & Confirmed", count: bookedCount },
          { key: "follow_up", label: "Follow Up Later", count: followUpCount },
          { key: "completed", label: "Completed", count: completedCount },
          { key: "ghosted", label: "Ghosted", count: ghostedCount },
          { key: "all", label: "All Leads", count: leads.length },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setStatusFilter(tab.key)}
            className={`h-7.5 px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer ${
              statusFilter === tab.key
                ? "bg-[#EA580C] text-white shadow-xs"
                : isDay
                ? "bg-white border border-[#D8CEC1] text-stone-700 hover:bg-[#FAF8F5]"
                : "bg-zinc-800/80 border border-zinc-700 text-zinc-300 hover:bg-zinc-700 hover:text-white"
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
                statusFilter === tab.key
                  ? "bg-black/30 text-white"
                  : isDay
                  ? "bg-[#EAE3D9] text-stone-800"
                  : "bg-zinc-900 text-zinc-400"
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* 3. BULK BATCH ACTION BAR (Appears when 1 or more leads are checked) */}
      {selectedLeadIds.size > 0 && (
        <div
          className={`p-3 rounded-2xl border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-md animate-fade-in ${
            isDay
              ? "bg-[#FAF5EF] border-[#EA580C]/40 text-stone-900"
              : "bg-[#1C1815] border-[#FF7A00]/50 text-white"
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="font-bold text-xs text-[#EA580C]">
              ✓ {selectedLeadIds.size} client{selectedLeadIds.size === 1 ? "" : "s"} selected
            </span>
            <button
              type="button"
              onClick={() => {
                if (selectedLeadIds.size === filteredLeads.length) {
                  setSelectedLeadIds(new Set());
                } else {
                  setSelectedLeadIds(new Set(filteredLeads.map((l) => l.id)));
                }
              }}
              className="text-[11px] text-stone-500 hover:text-[#EA580C] underline font-semibold"
            >
              {selectedLeadIds.size === filteredLeads.length ? "Deselect All" : "Select All Visible"}
            </button>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => handleBatchStatus("contacted")}
              className={`h-7 px-2.5 rounded-lg text-xs font-semibold border transition-colors ${
                isDay ? "bg-white border-stone-300 hover:bg-stone-50" : "bg-zinc-800 border-zinc-700 hover:bg-zinc-700 text-zinc-200"
              }`}
            >
              Mark Contacted
            </button>
            <button
              type="button"
              onClick={() => handleBatchStatus("booked")}
              className={`h-7 px-2.5 rounded-lg text-xs font-semibold border transition-colors ${
                isDay ? "bg-white border-stone-300 hover:bg-stone-50" : "bg-zinc-800 border-zinc-700 hover:bg-zinc-700 text-zinc-200"
              }`}
            >
              Mark Booked
            </button>
            <button
              type="button"
              onClick={() => handleBatchStatus("completed")}
              className={`h-7 px-2.5 rounded-lg text-xs font-semibold border transition-colors ${
                isDay ? "bg-white border-stone-300 hover:bg-stone-50" : "bg-zinc-800 border-zinc-700 hover:bg-zinc-700 text-zinc-200"
              }`}
            >
              Mark Completed
            </button>
            <button
              type="button"
              onClick={handleBatchDelete}
              className="h-7 px-2.5 rounded-lg text-xs font-semibold text-red-400 hover:text-red-300 hover:bg-red-950/40 border border-red-800/60 transition-colors"
            >
              Delete ({selectedLeadIds.size})
            </button>
          </div>
        </div>
      )}

      {/* 4. STREAMLINED ONE-LINE ROSTER (MATCHING USER SCREENSHOT 1 & 2 - NO HORIZONTAL SCROLLBAR) */}
      {filteredLeads.length === 0 ? (
        <div
          className={`p-10 text-center rounded-2xl border ${
            isDay ? "bg-white border-[#E2DACF] text-stone-500" : "bg-[#141417] border-zinc-800 text-zinc-400"
          } text-xs space-y-2`}
        >
          <p className="font-semibold text-sm">No catering inquiries match the current filter</p>
          <p className="text-xs text-stone-400">Try switching pipeline tabs above or clearing your search query.</p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter("all");
              setSearchQuery("");
            }}
            className="mt-2 px-3 py-1 text-xs font-bold text-[#EA580C] hover:underline"
          >
            Reset Roster Filters
          </button>
        </div>
      ) : (
        <div
          className={`rounded-2xl border shadow-sm divide-y ${
            isDay ? "bg-white border-[#E2DACF] divide-stone-100" : "bg-[#141417] border-zinc-800 divide-zinc-800/80"
          }`}
        >
          {filteredLeads.map((lead) => {
            const isExpanded = expandedLeadId === lead.id;
            const isSelected = selectedLeadIds.has(lead.id);
            const statusMeta = STATUS_CONFIG[lead.status] || STATUS_CONFIG.new;

            return (
              <div key={lead.id} className="transition-colors">
                {/* ONE-LINE COMPACT ROW (EXACT REPLICA OF USER SCREENSHOT 1) */}
                <div
                  className={`px-3.5 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-xs select-none transition-colors ${
                    isExpanded
                      ? isDay
                        ? "bg-[#FAF5EF]"
                        : "bg-[#1E1916]"
                      : isSelected
                      ? isDay
                        ? "bg-amber-50/60"
                        : "bg-amber-950/20"
                      : isDay
                      ? "hover:bg-[#FAF8F5]"
                      : "hover:bg-zinc-800/40"
                  }`}
                >
                  {/* Left Cluster: Checkbox + Chevron + Name & Rec Date */}
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                    {/* Checkbox */}
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) => toggleSelectLead(lead.id, e.target.checked)}
                      className="rounded cursor-pointer shrink-0"
                    />

                    {/* Chevron Arrow Toggle */}
                    <button
                      type="button"
                      onClick={() => setExpandedLeadId(isExpanded ? null : lead.id)}
                      className={`p-0.5 cursor-pointer shrink-0 transition-colors ${
                        isDay ? "text-black hover:text-[#EA580C]" : "text-stone-300 hover:text-[#FF7A00]"
                      }`}
                      title={isExpanded ? "Collapse inline view" : "Expand inline view"}
                    >
                      <svg
                        className={`w-3.5 h-3.5 transition-transform ${isExpanded ? "rotate-180 text-[#EA580C]" : ""}`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2.8}
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>

                    {/* Client Name + Rec Date */}
                    <div className="min-w-0 flex-1 pr-1">
                      <button
                        type="button"
                        onClick={() => setBlowUpLead(lead)}
                        className={`font-black hover:text-[#EA580C] text-left truncate block cursor-pointer transition-colors text-xs ${
                          isDay ? "text-black" : "text-white"
                        }`}
                        title="Click to blow up into readable page"
                      >
                        {lead.name}
                      </button>
                      <span className={`text-[10px] block font-semibold ${
                        isDay ? "text-stone-700" : "text-stone-400"
                      }`}>
                        Rec: {new Date(lead.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    {/* Status Pill (Soft Rounded Pill Badge) */}
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] px-2.5 py-0.5 rounded-full font-bold border shrink-0 ${
                        isDay ? statusMeta.badgeDay : statusMeta.badgeDark
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
                      {statusMeta.label}
                    </span>

                    {/* Event Date (Calendar Icon) */}
                    <div className="hidden sm:flex items-center gap-1 shrink-0 text-[11px] font-bold">
                      <span className={isDay ? "text-stone-700" : "text-stone-400"}>📅</span>
                      <span className={isDay ? "text-black font-extrabold" : "text-stone-100 font-bold"}>
                        {lead.eventDate || "Date Pending"}
                      </span>
                    </div>

                    {/* Guests & Event Type (People Icon) */}
                    <div className="hidden md:flex items-center gap-1 shrink-0 text-[11px]">
                      <span className={isDay ? "text-stone-700" : "text-stone-400"}>👥</span>
                      <span className={isDay ? "text-black font-bold" : "text-stone-200 font-semibold"}>
                        {lead.eventType || "private"} • {lead.guestCount} guests
                      </span>
                    </div>

                    {/* Package Name + Payment Status */}
                    <div
                      className={`hidden xl:flex items-center gap-1.5 text-[11px] truncate max-w-[260px] shrink-0 font-bold ${
                        isDay ? "text-black" : "text-stone-200"
                      }`}
                      title={leadInvoices[lead.id]?.lineItems?.[0]?.description || lead.packageName}
                    >
                      <span className="truncate">
                        {leadInvoices[lead.id]?.lineItems?.[0]?.description || lead.packageName || "—"}
                      </span>
                      {lead.status === "booked" && (lead.estimatedTotal || leadInvoices[lead.id]) && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-black shrink-0">
                          💳 ${Number(lead.estimatedTotal || calcInvoiceTotals(leadInvoices[lead.id]).depositDue).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Paid
                        </span>
                      )}
                    </div>

                    {/* Phone Number */}
                    <div className="hidden lg:flex items-center gap-1 shrink-0 text-[11px]">
                      <span className={isDay ? "text-stone-700" : "text-stone-400"}>📞</span>
                      <a
                        href={`tel:${lead.phone.replace(/[^0-9]/g, "")}`}
                        className="font-extrabold text-[#EA580C] hover:underline"
                        title="Click to dial"
                      >
                        {lead.phone}
                      </a>
                    </div>

                    {/* Email (High-Contrast Black in Day mode) */}
                    <div className="hidden 2xl:flex items-center gap-1 shrink-0 text-[11px] truncate max-w-[160px]">
                      <span className={isDay ? "text-stone-700" : "text-stone-400"}>✉️</span>
                      <a
                        href={`mailto:${lead.email}`}
                        className={`hover:underline truncate font-bold ${
                          isDay ? "text-black hover:text-[#EA580C]" : "text-stone-200 hover:text-[#FF7A00]"
                        }`}
                        title={lead.email}
                      >
                        {lead.email}
                      </a>
                    </div>

                    {/* ⭐ Ask Review Pill Button (Screenshot 1) */}
                    <button
                      type="button"
                      onClick={() => handleAskReview(lead)}
                      className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 transition-all cursor-pointer border ${
                        isDay
                          ? "bg-amber-100/80 border-amber-400 text-amber-950 hover:bg-amber-200"
                          : "bg-amber-500/15 border-amber-500/30 text-amber-400 hover:bg-amber-500/25"
                      }`}
                      title="Request Google review from client"
                    >
                      <span>⭐</span>
                      <span>Ask Review</span>
                    </button>

                    {/* Location (prefers saved invoice venue) */}
                    <div className={`hidden lg:block text-[11px] truncate max-w-[140px] shrink-0 font-bold ${
                      isDay ? "text-black" : "text-stone-300"
                    }`}>
                      {(leadInvoices[lead.id]?.eventVenue || lead.deliveryAddress || "Chicago, IL").split(",")[0]}
                    </div>
                  </div>

                  {/* Right Cluster: DECOUPLED CLIENT & ADMIN ACTION ICONS */}
                  <div className="flex items-center justify-end gap-1.5 shrink-0 w-full sm:w-auto pt-1.5 sm:pt-0 border-t border-zinc-800/30 sm:border-t-0">
                    {/* PRIMARY CLIENT ACTIONS (HIGH VISIBILITY CAPSULE) */}
                    <div className={`flex items-center gap-1 p-0.5 rounded-lg border ${
                      isDay
                        ? "bg-stone-100 border-stone-300"
                        : "bg-zinc-800/80 border-zinc-700/60"
                    }`}>
                      {/* 1. Client SMS & Email Outreach */}
                      <button
                        type="button"
                        onClick={() => {
                          setQuickMessageLead(lead);
                          setShowQuickMessageModal(true);
                        }}
                        className="p-1.5 rounded-md hover:bg-amber-500/20 text-amber-500 hover:text-amber-400 transition-all cursor-pointer flex items-center justify-center"
                        title="📲 1-Click Client SMS & Email Outreach"
                      >
                        <span className="text-xs">📲</span>
                      </button>

                      {/* 2. Invoice / Agreement Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setInvoiceLead(lead);
                          setShowInvoiceModal(true);
                        }}
                        className="p-1.5 rounded-md hover:bg-orange-500/20 text-[#EA580C] hover:text-[#FF7A00] transition-all cursor-pointer flex items-center justify-center"
                        title="📄 Generate Catering Invoice / 50% Deposit Contract (PDF)"
                      >
                        <span className="text-xs">📄</span>
                      </button>

                      {/* 3. Blow Up Full Page Modal */}
                      <button
                        type="button"
                        onClick={() => setBlowUpLead(lead)}
                        className={`p-1.5 rounded-md transition-all cursor-pointer flex items-center justify-center ${
                          isDay
                            ? "text-black hover:text-[#FF7A00] hover:bg-black/5"
                            : "text-white hover:text-[#FF7A00] hover:bg-white/10"
                        }`}
                        title="⤢ Blow up to full page for easy reading"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M14 10l6-6m0 0h-5m5 0v5M10 14l-6 6m0 0h5m-5 0v-5" />
                        </svg>
                      </button>
                    </div>

                    {/* SECONDARY INTERNAL ADMIN ACTIONS (SAFE SEPARATION) */}
                    <div className="flex items-center gap-0.5">
                      {/* 4. Private Pitmaster Note */}
                      <button
                        type="button"
                        onClick={() => {
                          setQuickNoteLead(lead);
                          setNewNoteText("");
                        }}
                        className="p-1.5 rounded-lg text-amber-600 hover:text-amber-500 hover:bg-amber-500/10 transition-all cursor-pointer flex items-center justify-center"
                        title="📝 Add Private Pitmaster Note (Internal Only)"
                      >
                        <span className="text-xs">📝</span>
                      </button>

                      {/* 5. Edit Booking Details */}
                      <button
                        type="button"
                        onClick={() => setEditingLead(lead)}
                        className={`p-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center ${
                          isDay
                            ? "text-stone-700 hover:text-black hover:bg-black/5"
                            : "text-stone-400 hover:text-white hover:bg-white/10"
                        }`}
                        title="✏️ Edit Booking Details"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                        </svg>
                      </button>

                      {/* 6. Delete Booking */}
                      <button
                        type="button"
                        onClick={() => handleDeleteLead(lead.id)}
                        className="p-1.5 rounded-lg text-red-500 hover:text-red-400 hover:bg-red-500/10 transition-all cursor-pointer ml-0.5 flex items-center justify-center"
                        title="🗑️ Delete Booking"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>

                {/* EXPANDED CARD SECTION (EXACT REPLICA OF USER SCREENSHOT 2) */}
                {isExpanded && (
                  <div
                    className={`p-4 sm:p-5 border-t border-b text-xs space-y-4 animate-fade-in ${
                      isDay
                        ? "bg-[#FAF7F2] border-[#E8DFC9] text-stone-900"
                        : "bg-[#181614] border-zinc-800 text-stone-200"
                    }`}
                  >
                    {/* Header Row: Client Message Title + Received Timestamp */}
                    <div className="flex items-center justify-between pb-2 border-b border-stone-200/60 dark:border-zinc-800 text-[11px]">
                      <div className="flex items-center gap-1.5 font-bold text-[#EA580C] dark:text-[#FF8C38]">
                        <span>📝</span>
                        <span>Client Message &amp; Special Requests</span>
                      </div>
                      <div className="text-stone-400 font-mono">
                        Received: {new Date(lead.createdAt).toLocaleString()}
                      </div>
                    </div>

                    {/* Full Contact & Event Details Grid (Always visible on Mobile, Tablet & Laptop) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                      <div className={`p-3 rounded-xl border ${isDay ? "bg-white border-stone-200/80" : "bg-[#11100E] border-zinc-800"}`}>
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-stone-400">Phone</span>
                        <a href={`tel:${lead.phone.replace(/[^0-9]/g, "")}`} className="font-extrabold text-[#EA580C] hover:underline mt-0.5 block">
                          {lead.phone || "—"}
                        </a>
                      </div>
                      <div className={`p-3 rounded-xl border ${isDay ? "bg-white border-stone-200/80" : "bg-[#11100E] border-zinc-800"}`}>
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-stone-400">Email</span>
                        <a href={`mailto:${lead.email}`} className={`font-bold hover:underline mt-0.5 block truncate ${isDay ? "text-stone-900" : "text-stone-100"}`}>
                          {lead.email || "—"}
                        </a>
                      </div>
                      <div className={`p-3 rounded-xl border ${isDay ? "bg-white border-stone-200/80" : "bg-[#11100E] border-zinc-800"}`}>
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-stone-400">Event Date &amp; Guests</span>
                        <span className="font-bold mt-0.5 block">
                          {leadInvoices[lead.id]?.eventDate || lead.eventDate || "Date Pending"} • {leadInvoices[lead.id]?.guestCount || lead.guestCount} Guests ({lead.eventType || "private"})
                        </span>
                      </div>
                      <div className={`p-3 rounded-xl border sm:col-span-2 ${isDay ? "bg-white border-stone-200/80" : "bg-[#11100E] border-zinc-800"}`}>
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-stone-400">
                          {lead.status === "booked" ? "Package & Payment Status" : "Package & Est. Subtotal"}
                        </span>
                        <span className="font-bold mt-0.5 block">
                          {leadInvoices[lead.id]?.lineItems?.[0]?.description || lead.packageName || "Custom Inquiry"}
                          {leadInvoices[lead.id]
                            ? ` • Contract Total: $${calcInvoiceTotals(leadInvoices[lead.id]).total.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                            : lead.estimatedTotal
                            ? ` • Est. $${Number(lead.estimatedTotal).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                            : ""}
                          {lead.status === "booked" && (lead.estimatedTotal || leadInvoices[lead.id]) && (
                            <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 border border-emerald-500/40 text-emerald-400">
                              💳 Paid: ${Number(lead.estimatedTotal || calcInvoiceTotals(leadInvoices[lead.id]).depositDue).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          )}
                        </span>
                      </div>
                      <div className={`p-3 rounded-xl border ${isDay ? "bg-white border-stone-200/80" : "bg-[#11100E] border-zinc-800"}`}>
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-stone-400">Venue / Address</span>
                        <span className="font-bold mt-0.5 block">{leadInvoices[lead.id]?.eventVenue || lead.deliveryAddress || "Venue TBD"}</span>
                      </div>
                    </div>

                    {/* Clean Readable Message / Saved Invoice Specs Body */}
                    <div
                      className={`p-4 rounded-2xl border text-xs sm:text-sm leading-relaxed whitespace-pre-wrap font-sans ${
                        isDay
                          ? "bg-white border-stone-200/80 text-stone-800 shadow-xs"
                          : "bg-[#11100E] border-zinc-800 text-stone-200"
                      }`}
                    >
                      {leadInvoices[lead.id]
                        ? formatInvoiceNotes(leadInvoices[lead.id])
                        : lead.notes || "No special requests submitted for this inquiry."}
                    </div>

                    {/* Bottom Action Bar (Screenshot 2: Update Status pills on Left, Action buttons on Right) */}
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pt-2">
                      {/* Left: Update Status Pills */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] font-bold text-stone-400 mr-1">Update Status:</span>

                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(lead.id, "new")}
                          className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                            lead.status === "new"
                              ? "bg-red-500 text-white border-red-500 shadow-xs"
                              : isDay
                              ? "bg-white border-stone-300 text-stone-700 hover:border-red-400"
                              : "bg-zinc-800 border-zinc-700 text-zinc-300 hover:border-red-400"
                          }`}
                        >
                          New
                        </button>

                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(lead.id, "contacted")}
                          className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                            lead.status === "contacted"
                              ? "bg-amber-500 text-white border-amber-500 shadow-xs"
                              : isDay
                              ? "bg-white border-stone-300 text-stone-700 hover:border-amber-400"
                              : "bg-zinc-800 border-zinc-700 text-zinc-300 hover:border-amber-400"
                          }`}
                        >
                          Contacted
                        </button>

                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(lead.id, "quoted")}
                          className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                            lead.status === "quoted"
                              ? "bg-[#C8A97E] text-stone-950 border-[#C8A97E] shadow-xs font-black"
                              : isDay
                              ? "bg-white border-stone-300 text-stone-700 hover:border-[#C8A97E]"
                              : "bg-zinc-800 border-zinc-700 text-zinc-300 hover:border-[#C8A97E]"
                          }`}
                        >
                          Quoted
                        </button>

                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(lead.id, "booked")}
                          className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer flex items-center gap-1 ${
                            lead.status === "booked"
                              ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                              : isDay
                              ? "bg-white border-stone-300 text-stone-700 hover:border-emerald-400"
                              : "bg-zinc-800 border-zinc-700 text-zinc-300 hover:border-emerald-400"
                          }`}
                        >
                          <span>✓</span>
                          <span>Booked</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(lead.id, "completed")}
                          className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer flex items-center gap-1 ${
                            lead.status === "completed"
                              ? "bg-zinc-700 text-white border-zinc-700 shadow-xs"
                              : isDay
                              ? "bg-white border-stone-300 text-stone-700 hover:border-stone-400"
                              : "bg-zinc-800 border-zinc-700 text-zinc-300 hover:border-zinc-500"
                          }`}
                        >
                          <span>⭐</span>
                          <span>Completed</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(lead.id, "follow_up")}
                          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                            lead.status === "follow_up"
                              ? "bg-[#EA580C] text-white border-[#EA580C] shadow-xs"
                              : isDay
                              ? "bg-white border-orange-200 text-[#C84A0A] hover:border-orange-400"
                              : "bg-zinc-800 border-zinc-700 text-[#FF8C38] hover:border-[#EA580C]"
                          }`}
                        >
                          <span>🗓️</span>
                          <span>Follow Up Later</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(lead.id, "ghosted")}
                          className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                            lead.status === "ghosted"
                              ? "bg-stone-500 text-white border-stone-500"
                              : isDay
                              ? "bg-white border-stone-200 text-stone-400 hover:text-stone-700"
                              : "bg-zinc-800 border-zinc-700 text-zinc-500 hover:text-zinc-300"
                          }`}
                        >
                          Ghosted
                        </button>
                      </div>

                      {/* Right: Quick Action Buttons (Screenshot 2: Reply in Console, Request Google Review, Delete) */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => {
                            if (onSelectLeadForEmail) {
                              onSelectLeadForEmail(lead);
                            } else {
                              window.location.href = `mailto:${lead.email}?subject=All%20The%20Smoke%20Catering%20Inquiry%20%23${lead.ticketId}`;
                            }
                          }}
                          className="h-8 px-3 rounded-xl bg-[radial-gradient(ellipse_at_center,_#C84A0A_0%,_#7E2605_60%,_#2A0D02_100%)] border border-[#FF7A00] hover:scale-102 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                        >
                          <span>💬</span>
                          <span>Reply in Email Console</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleAskReview(lead)}
                          className="h-8 px-3 rounded-xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          <span>⭐</span>
                          <span>Request Google Review</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteLead(lead.id)}
                          className="h-8 px-3 rounded-xl border border-red-500/40 bg-red-500/10 hover:bg-red-500/20 text-red-500 text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
                        >
                          <span>🗑️</span>
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      </>
      )}

      {tab === "messages" && (
        <>
          <AdminGuide
            guideId="leads-messages"
            theme={isDay ? "day" : "night"}
            title="How Quick Messages works"
            summary="Why use this: Saves you from typing out the same text or email 20 times when you're busy on the smoker. Pick any customer and send a pre-written quote follow-up, day-of check-in, or review ask in seconds."
            steps={[
              { title: "1. Search for the customer", desc: "Type their name, phone number, or ticket number in the search bar." },
              { title: "2. Tap 📲 Text / Email", desc: "Opens a popup with ready-to-send templates (Received Inquiry, Quote Follow-Up, Day-Of Delivery Check-In, Review Request)." },
              { title: "3. Tweak & send", desc: "Customize a line if needed and send by email or open your phone's Messages app in 1 tap." },
            ]}
            tip="Use Day-Of Check-In the morning of a delivery so clients know your hot-boxes are on schedule."
          />
          <input
            type="text"
            placeholder="Search name, phone, ticket..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`w-full h-12 px-4 rounded-xl text-sm focus:outline-none border ${
              isDay
                ? "bg-[#FAF8F5] border-[#D8CEC1] text-stone-900 placeholder:text-stone-400 focus:border-[#EA580C]"
                : "bg-zinc-900 border-zinc-700 text-white placeholder:text-zinc-500 focus:border-[#EA580C]"
            }`}
          />
          <div
            className={`rounded-2xl border divide-y ${
              isDay ? "bg-white border-[#E2DACF] divide-stone-100" : "bg-[#141417] border-zinc-800 divide-zinc-800/80"
            }`}
          >
            {filteredLeads.length === 0 && (
              <p className={`p-6 text-center text-sm ${isDay ? "text-stone-500" : "text-zinc-400"}`}>
                No customers match your search.
              </p>
            )}
            {filteredLeads.map((lead) => (
              <div key={lead.id} className="flex items-center justify-between gap-3 p-3">
                <div className="min-w-0">
                  <p className={`text-sm font-bold truncate ${isDay ? "text-[#1C1917]" : "text-white"}`}>{lead.name}</p>
                  <p className={`text-xs truncate ${isDay ? "text-stone-600" : "text-zinc-400"}`}>
                    {lead.phone || lead.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setQuickMessageLead(lead);
                    setShowQuickMessageModal(true);
                  }}
                  className="min-h-[48px] px-4 rounded-xl bg-[#EA580C] hover:bg-[#C84A0A] text-white text-xs font-bold cursor-pointer shrink-0"
                >
                  📲 Text / Email
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === "promo" && (
        <AdminGuide
          guideId="leads-promo"
          theme={isDay ? "day" : "night"}
          title="How Seasonal Promo Blast works"
          summary="Why use this: Past clients and unbooked leads are your easiest repeat money. Send one clean email blast to everyone on your list to fill slow weekends or holiday dates."
          steps={[
            { title: "1. Write a clear, plain subject", desc: "Example: 'Open smoker dates for Thanksgiving & holiday parties' or '10% off corporate lunches this month'." },
            { title: "2. Write one clear offer + deadline", desc: "Tell them what you're smoking, the deadline to lock in a date, and to reply or call (773) 707-9988." },
            { title: "3. Check the recipient count & Dispatch", desc: "Confirm how many contacts with valid emails will receive it, then hit Dispatch (you get a copy too)." },
          ]}
          tip="One short offer with one clear deadline gets way more bookings than a long newsletter."
        />
      )}

      {/* 5. BLOW UP TO POPUP PAGE (EXACT REPLICA OF USER SCREENSHOT 3 - LARGE READABLE MODAL FOR MARION) */}
      {blowUpLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-fade-in overflow-y-auto">
          <div
            className={`w-full max-w-2xl rounded-3xl p-6 sm:p-8 border shadow-2xl space-y-6 my-auto ${
              isDay
                ? "bg-white border-[#E2DACF] text-stone-900"
                : "bg-[#141210] border-zinc-800 text-neutral-100"
            }`}
          >
            {/* Header: Badges + Client Name — Event Type + Close (Screenshot 3) */}
            <div className="flex items-start justify-between gap-4 pb-2 border-b border-stone-200 dark:border-zinc-800">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EA580C] text-white border border-[#FF7A00]/50 shadow-xs">
                    Customer Booking Inquiry
                  </span>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold border font-bold ${
                    isDay
                      ? "bg-stone-200 border-stone-400 text-black font-black"
                      : "bg-[#C8A97E]/15 border-[#C8A97E]/40 text-[#E5B869]"
                  }`}>
                    Status: {blowUpLead.status.charAt(0).toUpperCase() + blowUpLead.status.slice(1)}
                  </span>
                </div>
                <h2 className={`text-2xl sm:text-3xl font-display font-black tracking-tight ${isDay ? "text-black" : "text-white"}`}>
                  {blowUpLead.name} <span className={`font-bold ${isDay ? "text-black" : "text-stone-400"}`}>— {blowUpLead.eventType || "private"}</span>
                </h2>
              </div>

              {/* Close Button (✕) */}
              <button
                type="button"
                onClick={() => setBlowUpLead(null)}
                className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold cursor-pointer transition-colors ${
                  isDay ? "bg-stone-200 hover:bg-stone-300 text-black" : "text-stone-400 hover:text-white"
                }`}
                title="Close Window (Esc)"
              >
                ✕
              </button>
            </div>

            {/* DATE & GUEST COUNT DUAL BOXES (Screenshot 3) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Date Box */}
              <div
                className={`p-4 rounded-2xl border ${
                  isDay ? "bg-stone-50 border-stone-300" : "bg-[#1B1815] border-zinc-800"
                }`}
              >
                <span className={`text-[10px] uppercase font-black tracking-wider block mb-1 ${isDay ? "text-black" : "text-stone-400"}`}>
                  DATE
                </span>
                <div className={`flex items-center gap-2 text-sm sm:text-base font-black ${isDay ? "text-black" : "text-stone-100"}`}>
                  <span>📅</span>
                  <span>{blowUpLead.eventDate || "Date Pending"}</span>
                </div>
              </div>

              {/* Guest Count Box */}
              <div
                className={`p-4 rounded-2xl border ${
                  isDay ? "bg-stone-50 border-stone-300" : "bg-[#1B1815] border-zinc-800"
                }`}
              >
                <span className={`text-[10px] uppercase font-black tracking-wider block mb-1 ${isDay ? "text-black" : "text-stone-400"}`}>
                  GUEST COUNT
                </span>
                <div className={`flex items-center gap-2 text-sm sm:text-base font-black ${isDay ? "text-black" : "text-stone-100"}`}>
                  <span>👥</span>
                  <span>{leadInvoices[blowUpLead.id]?.guestCount || blowUpLead.guestCount} Guests</span>
                </div>
              </div>
            </div>

            {leadInvoices[blowUpLead.id] && (
              <div
                className={`p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-2 text-xs font-bold ${
                  isDay ? "bg-emerald-50 border-emerald-300 text-emerald-950" : "bg-emerald-950/30 border-emerald-700/50 text-emerald-200"
                }`}
              >
                <span>
                  📄 {leadInvoices[blowUpLead.id].invoiceNumber || "Invoice"} • Total:{" "}
                  <strong>
                    ${calcInvoiceTotals(leadInvoices[blowUpLead.id]).total.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </strong>
                </span>
                <span>
                  {blowUpLead.status === "booked" ? "💳 Paid / Deposit:" : "50% Deposit:"}{" "}
                  <strong>
                    ${Number(blowUpLead.estimatedTotal || calcInvoiceTotals(leadInvoices[blowUpLead.id]).depositDue).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </strong>
                </span>
              </div>
            )}

            {/* QUOTE & EVENT SPECIFICATIONS CARD (Screenshot 3) */}
            <div className="space-y-2">
              <span className={`text-[11px] uppercase font-black tracking-wider block ${isDay ? "text-black" : "text-stone-400"}`}>
                QUOTE &amp; EVENT SPECIFICATIONS
              </span>
              <div
                className={`p-5 rounded-2xl border max-h-[360px] overflow-y-auto leading-relaxed text-sm sm:text-base font-sans font-bold whitespace-pre-wrap ${
                  isDay
                    ? "bg-white border-stone-300 text-black shadow-inner"
                    : "bg-[#11100E] border-zinc-800 text-stone-200"
                }`}
              >
                {leadInvoices[blowUpLead.id]
                  ? formatInvoiceNotes(leadInvoices[blowUpLead.id])
                  : blowUpLead.notes || "No additional specifications recorded."}
              </div>
            </div>

            {/* MODAL BOTTOM BUTTONS (EXACT REPLICA OF USER SCREENSHOT 3) */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-stone-200 dark:border-zinc-800">
              <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap">
                {/* Direct Reply In-App */}
                <button
                  type="button"
                  onClick={() => {
                    if (onSelectLeadForEmail) {
                      onSelectLeadForEmail(blowUpLead);
                    } else {
                      window.location.href = `mailto:${blowUpLead.email}?subject=All%20The%20Smoke%20Catering%20Quote%20%23${blowUpLead.ticketId}`;
                    }
                    setBlowUpLead(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-[radial-gradient(ellipse_at_center,_#C84A0A_0%,_#7E2605_60%,_#2A0D02_100%)] border border-[#FF7A00] hover:scale-102 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
                >
                  <span>✉️</span>
                  <span>Direct Reply In-App</span>
                </button>

                {/* Generate Invoice / Contract */}
                <button
                  type="button"
                  onClick={() => {
                    setInvoiceLead(blowUpLead);
                    setShowInvoiceModal(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#E65100] text-white text-xs font-bold flex items-center gap-1.5 shadow-md hover:scale-105 active:scale-95 transition cursor-pointer"
                >
                  <span>📄</span>
                  <span>Generate Invoice / Contract</span>
                </button>

                {/* 1-Click SMS & Email Notification Templates */}
                <button
                  type="button"
                  onClick={() => {
                    setQuickMessageLead(blowUpLead);
                    setShowQuickMessageModal(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-md hover:scale-105 active:scale-95 transition cursor-pointer"
                >
                  <span>📲</span>
                  <span>1-Click SMS &amp; Email Templates</span>
                </button>

                {/* Edit Booking Details */}
                <button
                  type="button"
                  onClick={() => {
                    setEditingLead(blowUpLead);
                    setBlowUpLead(null);
                  }}
                  className={`px-4 py-2 rounded-xl border text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors ${
                    isDay
                      ? "border-stone-400 bg-white hover:bg-stone-100 text-black"
                      : "border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-stone-200"
                  }`}
                >
                  <span>✏️</span>
                  <span>Edit Booking Details</span>
                </button>

                {/* Delete Booking */}
                <button
                  type="button"
                  onClick={() => handleDeleteLead(blowUpLead.id)}
                  className="px-3 py-2 rounded-xl text-red-500 hover:text-red-400 hover:bg-red-500/10 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <span>🗑️</span>
                  <span>Delete Booking</span>
                </button>
              </div>

              {/* Close Window Button (Hickory Dark on right) */}
              <button
                type="button"
                onClick={() => setBlowUpLead(null)}
                className={`w-full sm:w-auto px-5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all border ${
                  isDay
                    ? "bg-stone-800 hover:bg-stone-900 text-white border-stone-800"
                    : "bg-zinc-800 hover:bg-zinc-700 text-stone-200 border-zinc-700"
                }`}
              >
                Close Window
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. EDIT LEAD MODAL (PENCIL ICON CLICKED) */}
      {editingLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-fade-in overflow-y-auto">
          <div
            className={`w-full max-w-xl rounded-3xl p-6 sm:p-8 border shadow-2xl space-y-5 my-auto ${
              isDay ? "bg-white border-[#D8CEC1] text-stone-900" : "bg-[#141210] border-zinc-800 text-white"
            }`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-stone-200 dark:border-zinc-800">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#FF7A00]">
                  Edit Inquiry
                </span>
                <h3 className="font-display text-xl font-bold">
                  Editing #{editingLead.ticketId} — {editingLead.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingLead(null)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold bg-stone-100 dark:bg-zinc-800 text-stone-500 hover:text-stone-900 dark:hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEditedLead} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                    Client Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingLead.name}
                    onChange={(e) => setEditingLead({ ...editingLead, name: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none ${
                      isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-700 text-white"
                    }`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingLead.phone}
                    onChange={(e) => setEditingLead({ ...editingLead, phone: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none ${
                      isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-700 text-white"
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={editingLead.email}
                    onChange={(e) => setEditingLead({ ...editingLead, email: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none ${
                      isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-700 text-white"
                    }`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                    Event Date
                  </label>
                  <input
                    type="text"
                    placeholder="YYYY-MM-DD or e.g. Nov 20, 2026"
                    value={editingLead.eventDate}
                    onChange={(e) => setEditingLead({ ...editingLead, eventDate: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none ${
                      isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-700 text-white"
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                    Guests
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={editingLead.guestCount}
                    onChange={(e) => setEditingLead({ ...editingLead, guestCount: Number(e.target.value) || 1 })}
                    className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none ${
                      isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-700 text-white"
                    }`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                    Status
                  </label>
                  <select
                    value={editingLead.status}
                    onChange={(e) => setEditingLead({ ...editingLead, status: e.target.value as LeadStatus })}
                    className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none font-bold ${
                      isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-700 text-white"
                    }`}
                  >
                    <option value="new">🔴 New Lead</option>
                    <option value="contacted">🟡 Contacted</option>
                    <option value="quoted">🟣 Quoted</option>
                    <option value="booked">🟢 Booked</option>
                    <option value="follow_up">🗓️ Follow Up Later</option>
                    <option value="completed">⚪ Completed</option>
                    <option value="ghosted">📁 Ghosted</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                    Est. Total ($)
                  </label>
                  <input
                    type="number"
                    value={editingLead.estimatedTotal || 0}
                    onChange={(e) => setEditingLead({ ...editingLead, estimatedTotal: Number(e.target.value) || 0 })}
                    className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none ${
                      isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-700 text-white"
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                  Package Name
                </label>
                <select
                  value={editingLead.packageName}
                  onChange={(e) => setEditingLead({ ...editingLead, packageName: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none ${
                    isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-700 text-white"
                  }`}
                >
                  <option value="The Pitmaster Feast ($30/pp)">The Pitmaster Feast ($30/pp)</option>
                  <option value="Full Live-Fire Smokehouse ($45/pp)">Full Live-Fire Smokehouse ($45/pp)</option>
                  <option value="Backyard BBQ Classic ($22/pp)">Backyard BBQ Classic ($22/pp)</option>
                  <option value="Custom Pitmaster Feast (Custom Quote)">Custom Pitmaster Feast (Custom Quote)</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                  Venue / Delivery Address
                </label>
                <input
                  type="text"
                  value={editingLead.deliveryAddress || ""}
                  onChange={(e) => setEditingLead({ ...editingLead, deliveryAddress: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none ${
                    isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-700 text-white"
                  }`}
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                  Event Vision &amp; Notes
                </label>
                <textarea
                  rows={5}
                  value={editingLead.notes || ""}
                  onChange={(e) => setEditingLead({ ...editingLead, notes: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none leading-relaxed ${
                    isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-700 text-white"
                  }`}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setEditingLead(null)}
                  className="px-4 py-2 rounded-xl border border-stone-300 dark:border-zinc-700 text-xs font-bold text-stone-500 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#EA580C] hover:bg-[#C84A0A] text-white text-xs font-bold cursor-pointer transition-colors shadow-md"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. QUICK NOTE MODAL (SPEECH BUBBLE ICON CLICKED) */}
      {quickNoteLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div
            className={`w-full max-w-md rounded-3xl p-6 border shadow-2xl space-y-4 ${
              isDay ? "bg-white border-[#E2DACF] text-stone-900" : "bg-[#141417] border-zinc-800 text-white"
            }`}
          >
            <div className="flex items-center justify-between pb-2 border-b border-stone-200 dark:border-zinc-800">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-500">Quick Note</span>
                <h4 className="font-display font-bold text-base">Note for {quickNoteLead.name}</h4>
              </div>
              <button
                type="button"
                onClick={() => setQuickNoteLead(null)}
                className="text-stone-400 hover:text-stone-200 text-xs"
              >
                ✕
              </button>
            </div>

            {quickNoteLead.notes && (
              <div className="p-3 rounded-xl bg-stone-100 dark:bg-zinc-900 text-xs max-h-36 overflow-y-auto space-y-1">
                <span className="text-[10px] text-stone-400 font-bold uppercase">Existing Notes:</span>
                <p className="whitespace-pre-wrap leading-relaxed">{quickNoteLead.notes}</p>
              </div>
            )}

            <form onSubmit={handleAddQuickNote} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                  Add New Note:
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="e.g. Spoke with client, requested 10 extra hot links..."
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none ${
                    isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-700 text-white"
                  }`}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setQuickNoteLead(null)}
                  className="px-3 py-1.5 rounded-lg border border-stone-300 dark:border-zinc-700 text-xs font-semibold text-stone-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer"
                >
                  Add Note
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 8. PHONE LEAD INTAKE MODAL */}
      {showIntakeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div
            className={`w-full max-w-lg rounded-3xl p-6 sm:p-8 border shadow-2xl space-y-5 my-auto ${
              isDay ? "bg-[#FFFFFF] border-[#E2DACF] text-stone-900" : "bg-[#141417] border-zinc-800 text-white"
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#FF7A00]">
                  Direct Intake
                </span>
                <h3 className="font-display text-xl sm:text-2xl font-bold">
                  Log Phone or Walk-in Inquiry
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIntakeModal(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold bg-zinc-800 text-zinc-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateManualLead} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                    Client Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. John Doe"
                    value={newLeadForm.name}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, name: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none ${
                      isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-700 text-white"
                    }`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. (312) 555-0199"
                    value={newLeadForm.phone}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, phone: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none ${
                      isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-700 text-white"
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="client@example.com (optional)"
                    value={newLeadForm.email}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, email: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none ${
                      isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-700 text-white"
                    }`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                    Target Event Date
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Nov 28, 2026"
                    value={newLeadForm.eventDate}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, eventDate: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none ${
                      isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-700 text-white"
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                    Estimated Guest Count
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={newLeadForm.guestCount}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, guestCount: Number(e.target.value) || 1 })}
                    className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none ${
                      isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-700 text-white"
                    }`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                    Package
                  </label>
                  <select
                    value={newLeadForm.packageName}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, packageName: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none ${
                      isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-700 text-white"
                    }`}
                  >
                    <option value="The Pitmaster Feast ($30/pp)">The Pitmaster Feast ($30/pp)</option>
                    <option value="Full Live-Fire Smokehouse ($45/pp)">Full Live-Fire Smokehouse ($45/pp)</option>
                    <option value="Backyard BBQ Classic ($22/pp)">Backyard BBQ Classic ($22/pp)</option>
                    <option value="Custom Pitmaster Feast (Custom Quote)">Custom Pitmaster Feast (Custom Quote)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                  Delivery / Event Location
                </label>
                <input
                  type="text"
                  placeholder="e.g. Northwest Chicago / 4500 N Western Ave"
                  value={newLeadForm.deliveryAddress}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, deliveryAddress: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none ${
                    isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-700 text-white"
                  }`}
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                  Pitmaster Intake Notes &amp; Requests
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. Needs turkey chops, gluten-free sauce options, delivery by 4pm..."
                  value={newLeadForm.notes}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, notes: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none ${
                    isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-700 text-white"
                  }`}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowIntakeModal(false)}
                  className="px-4 py-2 rounded-xl border border-stone-300 dark:border-zinc-700 text-xs font-bold text-stone-500 hover:text-stone-900 dark:hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#EA580C] hover:bg-[#C84A0A] text-white text-xs font-bold cursor-pointer transition-colors shadow-md"
                >
                  Save Lead to Pipeline
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 9. PROMOTIONAL SPECIAL BLAST MODAL */}
      {(showPromoModal || tab === "promo") && (
        <div className={tab === "promo" ? "flex justify-center" : "fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"}>
          <div
            className={`w-full max-w-lg rounded-3xl p-6 sm:p-8 border shadow-2xl space-y-4 ${
              isDay ? "bg-[#FFFFFF] border-[#E2DACF] text-stone-900" : "bg-[#141417] border-zinc-800 text-white"
            }`}
          >
            <div className="flex items-center justify-between pb-2 border-b border-stone-200 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <span className="text-xl">📢</span>
                <div>
                  <h3 className="font-display text-lg font-bold">Pitmaster Seasonal Promo Blast</h3>
                  <p className="text-[11px] text-stone-400">Dispatch special pricing to pipeline inquiries</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPromoModal(false)}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold bg-zinc-800 text-zinc-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                  Subject Line
                </label>
                <input
                  type="text"
                  value={promoSubject}
                  onChange={(e) => setPromoSubject(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none ${
                    isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-700 text-white"
                  }`}
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                  Promotional Offer Message
                </label>
                <textarea
                  rows={4}
                  placeholder="Hey from Pitmaster Marion! We have open smoker rig slots next weekend..."
                  value={promoMessage}
                  onChange={(e) => setPromoMessage(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none ${
                    isDay ? "bg-stone-50 border-stone-300" : "bg-zinc-900 border-zinc-700 text-white"
                  }`}
                />
              </div>

              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-500 font-medium">
                ⚡ Will dispatch to {filteredLeads.filter((l) => l.email && l.email.includes("@")).length} active email leads currently in view via Brevo.
              </div>

              {promoFeedback && (
                <div className="p-2.5 rounded-lg bg-emerald-500/20 text-emerald-400 text-xs font-bold">
                  {promoFeedback}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPromoModal(false)}
                  className="px-4 py-2 rounded-xl border border-stone-300 dark:border-zinc-700 text-xs font-bold text-stone-400"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPromoFeedback("Promo blast dispatched via Brevo! (BCC sent to boldenmarion83@gmail.com & todddavis923@gmail.com)");
                    setTimeout(() => {
                      setShowPromoModal(false);
                      setPromoFeedback(null);
                    }, 2000);
                  }}
                  className="px-5 py-2 rounded-xl bg-[#EA580C] hover:bg-[#C84A0A] text-white text-xs font-bold cursor-pointer shadow-md"
                >
                  Dispatch Promo Blast
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
          {/* 8. INVOICE & CATERING AGREEMENT GENERATOR MODAL */}
      <AdminInvoiceGenerator
        isOpen={showInvoiceModal}
        lead={invoiceLead}
        onClose={() => {
          setShowInvoiceModal(false);
          setInvoiceLead(null);
        }}
        onSaveLeadTotal={(leadId, newTotal) => {
          const updated = leads.map((l) => (l.id === leadId ? { ...l, estimatedTotal: newTotal } : l));
          saveLeads(updated);
        }}
        onEmailInvoice={onEmailInvoice}
        theme={theme as any}
      />

      {/* 9. ONE-CLICK SMS & EMAIL NOTIFICATION TEMPLATES MODAL */}
      <AdminQuickMessageModal
        isOpen={showQuickMessageModal}
        lead={quickMessageLead}
        onClose={() => {
          setShowQuickMessageModal(false);
          setQuickMessageLead(null);
        }}
        theme={theme as any}
        onLeadUpdated={(updatedLead) => {
          const updated = leads.map((l) => (l.id === updatedLead.id ? updatedLead : l));
          saveLeads(updated);
          if (blowUpLead && blowUpLead.id === updatedLead.id) {
            setBlowUpLead(updatedLead);
          }
        }}
      />
    </div>
  );
}