"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { AdminTheme } from "./AdminPortal";
import { PitmasterLead } from "./AdminLeadsPipeline";
import { SITE_CONFIG } from "@/config/site-config";

function AutoTextarea({
  value,
  onChange,
  placeholder,
  className = "",
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full resize-none overflow-hidden bg-transparent focus:outline-none ${className}`}
    />
  );
}

export interface InvoiceLineItem {
  id: string;
  description: string;
  scope?: string;
  quantity: number;
  unitPrice: number;
  total: number;
  isPerPerson?: boolean;
  feeEligible?: boolean;
}

export interface OptionalAddOnItem {
  id: string;
  name: string;
  details: string;
  rate: string;
}

export interface InvoiceData {
  invoiceNumber: string;
  issueDate: string;
  eventDate: string;
  servingWindow: string;
  clientName: string;
  companyName: string;
  clientEmail: string;
  clientPhone: string;
  eventVenue: string;
  serviceStyle: string;
  guestCount: number;
  lineItems: InvoiceLineItem[];
  deliveryFee: number;
  serviceFee: number;
  serviceFeePercent?: number;
  serviceFeeLabel?: string;
  taxRate: number; // e.g. 0.0 or 0.105
  discount: number;
  depositPercent: number; // e.g. 50
  notesAndTerms: string;
  keyNotes?: string;
  optionalAddOns?: OptionalAddOnItem[];
  // 2-Stage Workflow & Payment methods
  invoiceStage?: "quote" | "finalized";
  enableStripe: boolean;
  stripePaymentLink: string;
  lastStripeDeposit?: number;
  zelleRecipient: string;
  checkPayableTo: string;
}

export interface AttachedInvoiceSummary {
  leadId: string;
  invoiceNumber: string;
  invoiceUrl: string;
  stripeUrl?: string;
  eventDate: string;
  guestCount: number;
  packageName: string;
  totalAmount: number;
  depositDue: number;
}

interface AdminInvoiceGeneratorProps {
  theme?: AdminTheme;
  lead?: PitmasterLead | null;
  isOpen: boolean;
  onClose: () => void;
  onSaveLeadTotal?: (leadId: string, newTotal: number) => void;
  onEmailInvoice?: (lead: PitmasterLead, attachment: AttachedInvoiceSummary) => void;
}

export function AdminInvoiceGenerator({
  theme = "night",
  lead,
  isOpen,
  onClose,
  onSaveLeadTotal,
  onEmailInvoice,
}: AdminInvoiceGeneratorProps) {
  const isDay = theme === "day";

  // Default empty invoice template
  const [invoice, setInvoice] = useState<InvoiceData>({
    invoiceNumber: "ATS-INV-1001",
    issueDate: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    eventDate: "Pending Confirmation",
    servingWindow: "12:30 PM - 2:30 PM",
    clientName: "",
    companyName: "",
    clientEmail: "",
    clientPhone: "",
    eventVenue: "Chicago Area (Pending Venue)",
    serviceStyle: "On-Site Smoker Trailer Rig",
    guestCount: 35,
    lineItems: [
      {
        id: "item-1",
        description: "The Pitmaster Feast ($36.95/pp) — Hardwood Smoked Brisket & St. Louis Ribs",
        quantity: 35,
        unitPrice: 36.95,
        total: 1293.25,
      },
      {
        id: "item-2",
        description: "Scratch Smokehouse Sides: 5-Cheese Mac, Baked Beans & Cornbread Squares",
        quantity: 1,
        unitPrice: 0,
        total: 0,
      },
      {
        id: "item-3",
        description: "Insulated Chafing Warmers, Disposable Serviceware & Stainless Tongs Kit",
        quantity: 1,
        unitPrice: 75,
        total: 75,
      },
    ],
    deliveryFee: 65,
    serviceFee: 0,
    serviceFeePercent: 0,
    serviceFeeLabel: "Full-Service Production Fee",
    taxRate: 0,
    discount: 0,
    depositPercent: 50,
    notesAndTerms: `1. 50% lock-in deposit is non-refundable and required to reserve Marion's smoker trailer and calendar date.
2. Remaining 50% balance due upon trailer rig arrival and meat presentation on event day.
3. Live-fire cooks require level ground parking for the 18ft offset rig with 10ft clearance.
4. Food is held in heated insulated cambros at 160°F+ adhering to strict Illinois sanitary code.
5. All The Smoke BBQ & Catering is NOT liable for any damages incurred while our equipment is in use.`,
    keyNotes: "",
    optionalAddOns: [],
    invoiceStage: "quote",
    enableStripe: false,
    stripePaymentLink: "",
    zelleRecipient: `${SITE_CONFIG.primaryAdminEmail} or ${SITE_CONFIG.phoneFormatted}`,
    checkPayableTo: "All The Smoke Catering (Marion Bolden)",
  });

  const [copiedToast, setCopiedToast] = useState<string | null>(null);
  const [generatingStripe, setGeneratingStripe] = useState(false);
  const [preparingEmail, setPreparingEmail] = useState(false);

  // Populate from saved Supabase invoice (if any) or lead defaults whenever modal opens
  useEffect(() => {
    if (!lead || !isOpen) return;

    const gCount = Number(lead.guestCount) || 35;
    const priceMatch = lead.packageName?.match(/\$(\d+(?:\.\d{1,2})?)/);
    const parsedPkgPrice = priceMatch ? Number(priceMatch[1]) : NaN;
    const pkgPrice =
      Number.isFinite(parsedPkgPrice) && parsedPkgPrice > 0
        ? parsedPkgPrice
        : lead.packageName?.toLowerCase().includes("southside")
        ? 29.95
        : lead.packageName?.toLowerCase().includes("live-fire") || lead.packageName?.includes("48")
        ? 48.95
        : 36.95;
    const basePkgTotal = Math.round(gCount * pkgPrice * 100) / 100;

    const invNum = lead.ticketId ? lead.ticketId.replace("ATS-QUOTE", "ATS-INV") : `ATS-INV-${Math.floor(1000 + Math.random() * 9000)}`;
    const leadStorageKey = `ats_stripe_payment_link_${lead.id || invNum}`;
    const rawSavedStripeLink = typeof window !== "undefined" ? localStorage.getItem(leadStorageKey) || "" : "";
    const savedStripeLink = rawSavedStripeLink.includes("live_example_link") ? "" : rawSavedStripeLink;
    const savedStripeEnabled = typeof window !== "undefined" ? localStorage.getItem("ats_stripe_enabled") === "true" : false;

    const defaultInvoice: InvoiceData = {
      invoiceNumber: invNum,
      issueDate: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      eventDate: lead.eventDate || "Date Pending",
      servingWindow: "12:30 PM - 2:30 PM",
      clientName: lead.name || "",
      companyName: lead.eventType === "corporate" ? lead.name + " Event" : "",
      clientEmail: lead.email || "",
      clientPhone: lead.phone || "",
      eventVenue: lead.deliveryAddress || "Chicago Area",
      serviceStyle: lead.serviceStyle || "On-Site Smoker Trailer Rig",
      guestCount: gCount,
      lineItems: [
        {
          id: "item-1",
          description: `${lead.packageName || "The Pitmaster Feast"} (${gCount} guests)`,
          quantity: gCount,
          unitPrice: pkgPrice,
          total: basePkgTotal,
        },
        {
          id: "item-2",
          description: "Scratch Sides: Southern Baked Beans, 5-Cheese Mac, Peach Cobbler & Honey Butter Cornbread",
          quantity: 1,
          unitPrice: 0,
          total: 0,
        },
        {
          id: "item-3",
          description: "Full Buffet Chafer Setup (Deep Disposable Steam Pans, Sternos, Heavy Utensils)",
          quantity: 1,
          unitPrice: 75,
          total: 75,
        },
      ],
      deliveryFee: 65,
      serviceFee: 0,
      serviceFeeLabel: "Full-Service Production Fee",
      taxRate: 0,
      discount: 0,
      depositPercent: 50,
      notesAndTerms: `1. 50% lock-in deposit is non-refundable and required to reserve Marion's smoker trailer and calendar date.
2. Remaining 50% balance due upon trailer rig arrival and meat presentation on event day.
3. Live-fire cooks require level ground parking for the 18ft offset rig with 10ft clearance.
4. Food is held in heated insulated cambros at 160°F+ adhering to strict Illinois sanitary code.
5. All The Smoke BBQ & Catering is NOT liable for any damages incurred while our equipment is in use.`,
      enableStripe: false,
      stripePaymentLink: savedStripeLink,
      invoiceStage: "quote",
      zelleRecipient: `${SITE_CONFIG.primaryAdminEmail} or ${SITE_CONFIG.phoneFormatted}`,
      checkPayableTo: "All The Smoke Catering (Marion Bolden)",
    };

    setInvoice(defaultInvoice);

    let cancelled = false;
    fetch(`/api/invoice?id=${encodeURIComponent(lead.id)}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.ok || !data?.invoice) return;
        const saved = data.invoice;
        const cleanSavedStripe =
          saved.stripePaymentLink && !String(saved.stripePaymentLink).includes("live_example_link")
            ? saved.stripePaymentLink
            : "";
        const inferredStage: "quote" | "finalized" =
          saved.invoiceStage === "finalized" || (saved.enableStripe && cleanSavedStripe)
            ? "finalized"
            : "quote";
        setInvoice((prev) => ({
          ...prev,
          ...saved,
          invoiceStage: inferredStage,
          serviceFee: Number(saved.serviceFee) || 0,
          serviceFeePercent: saved.serviceFeePercent !== undefined ? Number(saved.serviceFeePercent) : undefined,
          taxRate: Number(saved.taxRate) || 0,
          deliveryFee: Number(saved.deliveryFee) || 0,
          discount: Number(saved.discount) || 0,
          depositPercent: Number(saved.depositPercent) || 50,
          enableStripe: Boolean(saved.enableStripe),
          stripePaymentLink: cleanSavedStripe || prev.stripePaymentLink,
        }));
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [lead, isOpen]);

  // Calculations (2-decimal cent precision)
  const round2 = (n: number) => Math.round((Number(n) || 0) * 100) / 100;
  const formatUsd = (n: number) =>
    n.toLocaleString("en-US", {
      minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
      maximumFractionDigits: 2,
    });

  const subtotal = round2(invoice.lineItems.reduce((sum, item) => sum + (Number(item.total) || 0), 0));
  const feeEligibleSubtotal = round2(
    invoice.lineItems
      .filter((item) => item.feeEligible !== false && !/smoker|rig|table|chair|linen|rental/i.test(item.description))
      .reduce((sum, item) => sum + (Number(item.total) || 0), 0)
  );
  const serviceFeeAmount =
    typeof invoice.serviceFeePercent === "number" && invoice.serviceFeePercent > 0
      ? round2(feeEligibleSubtotal * (invoice.serviceFeePercent / 100))
      : round2(invoice.serviceFee || 0);
  const taxAmount = round2(subtotal * (Number(invoice.taxRate) || 0));
  const totalAmount = round2(
    Math.max(0, subtotal + serviceFeeAmount + taxAmount + (Number(invoice.deliveryFee) || 0) - (Number(invoice.discount) || 0))
  );
  const depositDue = round2(totalAmount * ((Number(invoice.depositPercent) || 50) / 100));
  const balanceDue = round2(totalAmount - depositDue);
  const isStripeStale = Boolean(
    invoice.enableStripe &&
      invoice.stripePaymentLink &&
      typeof invoice.lastStripeDeposit === "number" &&
      Math.abs(invoice.lastStripeDeposit - depositDue) > 0.01
  );

  const showToast = (msg: string) => {
    setCopiedToast(msg);
    setTimeout(() => setCopiedToast(null), 3000);
  };

  const handleGuestCountChange = (nextGuestsRaw: number) => {
    const nextGuests = Math.max(1, Number(nextGuestsRaw) || 1);
    setInvoice((prev) => {
      const prevGuests = Number(prev.guestCount) || 0;
      const updatedItems = prev.lineItems.map((item) => {
        const looksPerPerson =
          item.isPerPerson === true ||
          (prevGuests > 0 && item.quantity === prevGuests && item.unitPrice > 0) ||
          /guests|\/pp/i.test(item.description);
        if (!looksPerPerson) return item;
        return {
          ...item,
          quantity: nextGuests,
          total: round2(nextGuests * Number(item.unitPrice || 0)),
        };
      });
      return { ...prev, guestCount: nextGuests, lineItems: updatedItems };
    });
  };

  const handleLoadPreset = (preset: "corporate" | "dropoff") => {
    const gCount = Math.max(1, Number(invoice.guestCount) || Number(lead?.guestCount) || 35);
    const priceMatch = lead?.packageName?.match(/\$(\d+(?:\.\d{1,2})?)/);
    const parsedPkgPrice = priceMatch ? Number(priceMatch[1]) : NaN;
    const pkgPrice =
      Number.isFinite(parsedPkgPrice) && parsedPkgPrice > 0
        ? parsedPkgPrice
        : lead?.packageName?.toLowerCase().includes("southside")
        ? 29.95
        : lead?.packageName?.toLowerCase().includes("live-fire") || lead?.packageName?.includes("48")
        ? 48.95
        : 36.95;

    if (preset === "corporate") {
      setInvoice((prev) => ({
        ...prev,
        serviceStyle: "On-Site 250-Gal Mobile Offset Smoker + Buffet Service",
        servingWindow: prev.servingWindow === "12:30 PM - 2:30 PM" ? "TBD (3-Hour Service Window)" : prev.servingWindow,
        deliveryFee: 0,
        serviceFeePercent: 20,
        serviceFee: 0,
        serviceFeeLabel: "Full-Service Production Fee (20% on Food & Staffing)",
        taxRate: 0.105,
        lineItems: [
          {
            id: "item-1",
            description: `${lead?.packageName || "The Live-Fire Prime Package"} (${gCount} Guests @ $${pkgPrice}/pp)`,
            scope: "Includes 2 prime smoked meats, 4 scratch sides, warm brioche rolls, signature bourbon glaze, house pickles & full chafer/Sterno buffet setup.",
            quantity: gCount,
            unitPrice: pkgPrice,
            total: round2(gCount * pkgPrice),
            isPerPerson: true,
            feeEligible: true,
          },
          {
            id: "item-2",
            description: "250-Gal Mobile Offset Smoker (4-Hour Live-Fire Experience)",
            scope: "Mobile pit rig, hardwood fuel/fire supplies, transport, setup/breakdown & pitmaster live-fire service ($225/hr each additional hour).",
            quantity: 1,
            unitPrice: 1250,
            total: 1250,
            feeEligible: false,
          },
          {
            id: "item-3",
            description: "Full-Service Buffet & Event Staffing (2 Attendants • 5-Hour Service)",
            scope: "Includes 1-hour setup, 3-hour active buffet service & replenishment, active table bussing, and 1-hour post-event breakdown/cleanup.",
            quantity: 10,
            unitPrice: 37.5,
            total: 375,
            feeEligible: true,
          },
          {
            id: "item-4",
            description: "Tables, Chairs & Linens (Coordinated Rental Estimate)",
            scope: "Est. ~5-8 tables, 60 chairs, linens, vendor delivery/pickup & coordination (finalized upon venue confirmation).",
            quantity: 1,
            unitPrice: 625,
            total: 625,
            feeEligible: false,
          },
          {
            id: "item-5",
            description: `Guest Disposables (${gCount} Guests - Heavy-Duty Set)`,
            scope: "Heavy-duty plates, cutlery kits, wet naps & napkins included.",
            quantity: gCount,
            unitPrice: 0,
            total: 0,
            isPerPerson: true,
            feeEligible: false,
          },
        ],
        keyNotes:
          prev.keyNotes ||
          "- Indoor Venue Backup Plan: 250-gal trailer requires ~25-30 ft outdoor clearance. If venue has no trailer access, the $1,250 rig fee is waived and a $100 Chicagoland hot-box delivery fee applies instead.\n- Vegetarian / Vegan Guests: Included at no extra charge within guest count - confirm dietary counts 7 days prior.",
      }));
      showToast("📋 Loaded Full-Service Corporate Template!");
    } else {
      setInvoice((prev) => ({
        ...prev,
        serviceStyle: "Heated Drop-Off Catering Delivery",
        deliveryFee: 65,
        serviceFeePercent: 0,
        serviceFee: 0,
        taxRate: 0,
        lineItems: [
          {
            id: "item-1",
            description: `${lead?.packageName || "The Pitmaster Feast"} (${gCount} Guests @ $${pkgPrice}/pp)`,
            scope: "Hot smoked meats, scratch sides, warm rolls, signature sauces & pickles.",
            quantity: gCount,
            unitPrice: pkgPrice,
            total: round2(gCount * pkgPrice),
            isPerPerson: true,
            feeEligible: true,
          },
          {
            id: "item-2",
            description: "Full Buffet Chafer Setup (Deep Disposable Steam Pans, Sternos, Heavy Utensils)",
            scope: "Ready-to-serve hot buffet setup.",
            quantity: 1,
            unitPrice: 75,
            total: 75,
            feeEligible: true,
          },
        ],
      }));
      showToast("🚚 Loaded Standard Drop-Off Template!");
    }
  };

  const handleQuickAddPreset = (preset: {
    description: string;
    scope: string;
    quantity: number;
    unitPrice: number;
    isPerPerson?: boolean;
    feeEligible?: boolean;
  }) => {
    const newItem: InvoiceLineItem = {
      id: `item-${Date.now()}-${Math.floor(Math.random() * 100)}`,
      description: preset.description,
      scope: preset.scope,
      quantity: preset.quantity,
      unitPrice: preset.unitPrice,
      total: round2(preset.quantity * preset.unitPrice),
      isPerPerson: preset.isPerPerson,
      feeEligible: preset.feeEligible,
    };
    setInvoice((prev) => ({ ...prev, lineItems: [...prev.lineItems, newItem] }));
    showToast(`+ Added ${preset.description.split("(")[0].trim()}`);
  };

  // Line Item Handlers
  const handleUpdateItem = (id: string, field: keyof InvoiceLineItem, value: any) => {
    setInvoice((prev) => {
      const updatedItems = prev.lineItems.map((item) => {
        if (item.id === id) {
          const updated = { ...item, [field]: value };
          if (field === "quantity" || field === "unitPrice") {
            updated.total = round2(Number(updated.quantity || 0) * Number(updated.unitPrice || 0));
          }
          return updated;
        }
        return item;
      });
      return { ...prev, lineItems: updatedItems };
    });
  };

  const handleAddItem = () => {
    const newItem: InvoiceLineItem = {
      id: `item-${Date.now()}`,
      description: "Additional Smoker Cut / Side Pan",
      quantity: 1,
      unitPrice: 50,
      total: 50,
    };
    setInvoice((prev) => ({
      ...prev,
      lineItems: [...prev.lineItems, newItem],
    }));
  };

  const handleRemoveItem = (id: string) => {
    if (invoice.lineItems.length <= 1) return;
    setInvoice((prev) => ({
      ...prev,
      lineItems: prev.lineItems.filter((item) => item.id !== id),
    }));
  };

  // Stripe Settings Handlers (Persistent in browser)
  const handleToggleStripe = (enabled: boolean) => {
    setInvoice((prev) => ({ ...prev, enableStripe: enabled }));
    if (typeof window !== "undefined") {
      localStorage.setItem("ats_stripe_enabled", String(enabled));
    }
    showToast(enabled ? "💳 Stripe checkout enabled on invoice!" : "Stripe disabled (using Zelle/Check)");
  };

  const handleStripeLinkChange = (url: string) => {
    setInvoice((prev) => ({ ...prev, stripePaymentLink: url }));
    if (typeof window !== "undefined") {
      const leadStorageKey = `ats_stripe_payment_link_${lead?.id || invoice.invoiceNumber}`;
      localStorage.setItem(leadStorageKey, url);
    }
  };

  const handleGenerateStripeDepositLink = async () => {
    if (depositDue < 1) {
      showToast("Deposit must be at least $1.00");
      return;
    }
    setGeneratingStripe(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId: lead?.id,
          ticketId: lead?.ticketId || invoice.invoiceNumber,
          clientName: invoice.clientName,
          clientEmail: invoice.clientEmail,
          amountUsd: depositDue,
          description: `${invoice.invoiceNumber} — ${invoice.depositPercent}% Catering Deposit (${invoice.clientName || "Client"})`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.url) {
        showToast(data?.error || "Could not create Stripe link");
      } else {
        handleStripeLinkChange(data.url);
        navigator.clipboard?.writeText(data.url);
        showToast("💳 Live Stripe deposit link created & copied!");
      }
    } catch {
      showToast("Network error creating Stripe link");
    } finally {
      setGeneratingStripe(false);
    }
  };

  // Print Action
  const handlePrint = () => {
    window.print();
  };

  // Save Live Invoice (Draft Quote OR Finalized w/ Fresh Stripe Deposit Link) & Open Email Composer
  const handleEmailInvoice = async (finalize = false) => {
    if (!lead || !onEmailInvoice) return;
    setPreparingEmail(true);
    try {
      let liveStripeUrl =
        finalize && invoice.stripePaymentLink && !invoice.stripePaymentLink.includes("live_example_link")
          ? invoice.stripePaymentLink
          : "";

      const needsFreshStripe =
        finalize &&
        depositDue >= 1 &&
        (!liveStripeUrl || isStripeStale);

      if (needsFreshStripe) {
        try {
          const checkoutRes = await fetch("/api/checkout", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              leadId: lead.id,
              ticketId: lead.ticketId || invoice.invoiceNumber,
              clientName: invoice.clientName,
              clientEmail: invoice.clientEmail,
              amountUsd: depositDue,
              description: `${invoice.invoiceNumber} — ${invoice.depositPercent}% Catering Deposit (${invoice.clientName || "Client"})`,
            }),
          });
          const checkoutData = await checkoutRes.json();
          if (checkoutRes.ok && checkoutData?.ok && checkoutData?.url) {
            liveStripeUrl = checkoutData.url;
            handleStripeLinkChange(liveStripeUrl);
          }
        } catch {
          // Continue saving invoice even if Stripe link generation hits a transient error
        }
      }

      const invoicePayload: InvoiceData = {
        ...invoice,
        serviceFee: serviceFeeAmount,
        invoiceStage: finalize ? "finalized" : "quote",
        enableStripe: finalize,
        stripePaymentLink: finalize ? liveStripeUrl : "",
        lastStripeDeposit: finalize && liveStripeUrl ? depositDue : invoice.lastStripeDeposit,
      };
      setInvoice(invoicePayload);
      if (typeof window !== "undefined") {
        localStorage.setItem("ats_stripe_enabled", String(finalize));
      }

      const invoiceId = lead.id || invoice.invoiceNumber;
      const saveRes = await fetch("/api/invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId,
          leadId: lead.id,
          invoice: invoicePayload,
        }),
      });
      const saveData = await saveRes.json();
      if (!saveRes.ok || !saveData?.ok || !saveData?.url) {
        showToast(saveData?.error || "Could not save live invoice link");
        return;
      }

      if (onSaveLeadTotal) {
        onSaveLeadTotal(lead.id, totalAmount);
      }

      onEmailInvoice(lead, {
        leadId: lead.id,
        invoiceNumber: invoice.invoiceNumber,
        invoiceUrl: saveData.url,
        stripeUrl: finalize ? liveStripeUrl || undefined : undefined,
        eventDate: invoice.eventDate,
        guestCount: invoice.guestCount,
        packageName: invoice.lineItems[0]?.description || lead.packageName || "Catering Package",
        totalAmount,
        depositDue,
      });
      onClose();
    } catch {
      showToast("Network error preparing invoice email");
    } finally {
      setPreparingEmail(false);
    }
  };

  // Copy SMS / Text Friendly Summary
  const handleCopySMS = () => {
    const text = `🔥 All The Smoke BBQ & Catering — Event Agreement
Client: ${invoice.clientName}
Event Date: ${invoice.eventDate}
Guest Count: ${invoice.guestCount} Guests
Service: ${invoice.serviceStyle}

Total Event Balance: $${totalAmount.toLocaleString()}
⭐ 50% Lock-In Deposit: $${depositDue.toLocaleString()} (Due Now)
Remaining Balance: $${balanceDue.toLocaleString()} (Due Day-Of)

Payment Options:
• Zelle: ${invoice.zelleRecipient}
• Check Payable To: ${invoice.checkPayableTo}
${invoice.enableStripe && invoice.stripePaymentLink ? `• Card/Stripe: ${invoice.stripePaymentLink}\n` : ""}
Questions? Call Marion Bolden: (773) 707-9988
Website: https://allthesmokecatering.com`;

    navigator.clipboard.writeText(text);
    showToast("📋 Copied SMS invoice summary to clipboard!");
  };

  // Save full itemized invoice to Supabase & update lead estimatedTotal
  const handleSaveToLead = async () => {
    if (!lead) return;
    if (onSaveLeadTotal) {
      onSaveLeadTotal(lead.id, totalAmount);
    }
    try {
      await fetch("/api/invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId: lead.id,
          leadId: lead.id,
          invoice,
        }),
      });
      await fetch("/api/admin/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: lead.id, estimatedTotal: totalAmount }),
      });
      showToast(`✓ Saved invoice & lead total ($${formatUsd(totalAmount)})`);
    } catch {
      showToast(`✓ Updated local lead total to $${formatUsd(totalAmount)}`);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex flex-col items-center justify-start p-3 sm:p-5 md:p-6 overflow-y-auto">
      {/* Top Action Bar (Hidden on print) */}
      <div className="sticky top-0 z-50 w-full max-w-4xl shrink-0 mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 bg-[#18181A]/95 border border-zinc-700/80 p-3 rounded-2xl shadow-2xl print:hidden">
        <div className="flex items-center justify-between gap-2.5 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="p-2 rounded-xl bg-[#FF7A00]/20 text-[#FF7A00] text-lg font-bold shrink-0">📄</span>
            <div className="min-w-0">
              <h2 className="text-white text-xs sm:text-base font-bold font-display tracking-wide truncate">
                SMOKEHOUSE INVOICE &amp; CATERING CONTRACT
              </h2>
              <p className="text-xs text-zinc-400 hidden sm:block">
                Itemized quote, 50% lock-in deposit, and payment terms for Marion&apos;s clients.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="sm:hidden w-9 h-9 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white flex items-center justify-center font-bold text-sm shrink-0 transition"
            title="Close Invoice Generator"
          >
            ✕
          </button>
        </div>

        <div className="flex items-center justify-end gap-2 flex-wrap">
          {lead && (
            <button
              type="button"
              onClick={handleSaveToLead}
              className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold transition flex items-center gap-1.5"
              title="Save total back to lead in pipeline"
            >
              <span>💾</span>
              <span className="hidden md:inline">Save Invoice</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopySMS}
            className="px-3 py-1.5 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/40 text-xs font-bold transition flex items-center gap-1.5"
            title="Copy text message summary to clipboard"
          >
            <span>📱</span>
            <span className="hidden sm:inline">Copy SMS</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#E65100] text-white text-xs font-bold transition shadow-md flex items-center gap-1.5 active:scale-95"
            title="Print or Save as PDF"
          >
            <span>🖨️</span>
            <span>Print / PDF</span>
          </button>

          {lead && onEmailInvoice && (
            <>
              <button
                type="button"
                onClick={() => handleEmailInvoice(false)}
                disabled={preparingEmail}
                className="px-3 py-1.5 rounded-xl bg-zinc-700 hover:bg-zinc-600 disabled:opacity-60 text-white text-xs font-bold transition shadow-md flex items-center gap-1.5 cursor-pointer active:scale-95"
                title="Send as Initial Quote / Estimate (no Stripe link yet)"
              >
                <span>✉️</span>
                <span>{preparingEmail ? "Preparing..." : "Email Quote"}</span>
              </button>
              <button
                type="button"
                onClick={() => handleEmailInvoice(true)}
                disabled={preparingEmail}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold transition shadow-md flex items-center gap-1.5 cursor-pointer active:scale-95"
                title="Finalize invoice, generate live Stripe 50% deposit link & email client"
              >
                <span>✅</span>
                <span>{preparingEmail ? "Finalizing..." : "Finalize & Email"}</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onClose}
            className="hidden sm:flex w-8 h-8 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white items-center justify-center font-bold text-sm transition"
            title="Close Invoice Generator"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Toast Notification */}
      {copiedToast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs sm:text-sm shadow-xl flex items-center gap-2 animate-bounce print:hidden">
          <span>✓</span>
          <span>{copiedToast}</span>
        </div>
      )}

      {/* MAIN INVOICE SHEET (Formatted for Screen & Standard Letter Print) */}
      <div className="mb-8 w-full max-w-4xl shrink-0 bg-white text-neutral-900 rounded-2xl shadow-2xl p-4 sm:p-10 md:p-12 print:m-0 print:p-8 print:shadow-none print:w-full print:max-w-none text-xs sm:text-sm font-sans relative overflow-x-hidden">
        
        {/* 1. SMOKEHOUSE HEADER */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-6 pb-6 border-b-2 border-neutral-900">
          <div className="flex items-center gap-4">
            <div className="relative w-16 h-16 sm:w-20 sm:h-20 shrink-0">
              <Image
                src="/brand/allthesmoke-logo.png"
                alt="All The Smoke Catering Logo"
                fill
                className="object-contain"
              />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-[#FF7A00]">
                Chicagoland Premier Live-Fire Smokehouse
              </span>
              <h1 className="text-xl sm:text-2xl font-black font-display tracking-tight text-neutral-900">
                ALL THE SMOKE BBQ & CATERING
              </h1>
              <p className="text-xs text-neutral-600 font-medium">
                Marion Bolden • Executive Pitmaster & Owner
              </p>
              <p className="text-xs text-neutral-500 mt-0.5">
                (773) 707-9988 • info@allthesmokecatering.com • allthesmokecatering.com
              </p>
            </div>
          </div>

          {/* Invoice # & Dates */}
          <div className="text-left sm:text-right w-full sm:w-auto">
            <span
              className={`inline-block px-2.5 py-1 rounded font-black text-xs uppercase tracking-wider mb-1.5 ${
                invoice.invoiceStage === "finalized" || invoice.enableStripe
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-[#FF7A00]/15 text-[#E65100]"
              }`}
            >
              {invoice.invoiceStage === "finalized" || invoice.enableStripe
                ? "Finalized Agreement & Invoice"
                : "Initial Quote & Estimate"}
            </span>
            <div className="space-y-0.5 text-xs">
              <p className="font-mono font-bold text-base text-neutral-900">
                Invoice #:{" "}
                <input
                  type="text"
                  value={invoice.invoiceNumber}
                  onChange={(e) => setInvoice({ ...invoice, invoiceNumber: e.target.value })}
                  className="font-mono font-bold text-neutral-900 bg-transparent border-b border-dashed border-neutral-400 focus:outline-none focus:border-[#FF7A00] w-32 px-1 text-right print:border-none"
                />
              </p>
              <p className="text-neutral-600">
                Issued:{" "}
                <input
                  type="text"
                  value={invoice.issueDate}
                  onChange={(e) => setInvoice({ ...invoice, issueDate: e.target.value })}
                  className="text-neutral-900 bg-transparent border-b border-dashed border-neutral-400 focus:outline-none focus:border-[#FF7A00] w-28 px-1 text-right print:border-none"
                />
              </p>
              <p className="text-neutral-600">
                Event Date:{" "}
                <input
                  type="text"
                  value={invoice.eventDate}
                  onChange={(e) => setInvoice({ ...invoice, eventDate: e.target.value })}
                  className="font-bold text-neutral-900 bg-transparent border-b border-dashed border-neutral-400 focus:outline-none focus:border-[#FF7A00] w-36 px-1 text-right print:border-none"
                />
              </p>
            </div>
          </div>
        </div>

        {/* 2. CLIENT & EVENT DETAILS (2-Column Grid) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 my-6 py-4 bg-stone-50 rounded-xl p-4 border border-stone-200 print:bg-transparent print:border-stone-300">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">
              Catering Client & Contact:
            </h3>
            <div className="space-y-1">
              <input
                type="text"
                placeholder="Client Full Name"
                value={invoice.clientName}
                onChange={(e) => setInvoice({ ...invoice, clientName: e.target.value })}
                className="font-bold text-base text-neutral-900 w-full border-b border-stone-300 bg-transparent focus:outline-none focus:border-[#FF7A00] print:border-none"
              />
              <input
                type="text"
                placeholder="Company / Organization (Optional)"
                value={invoice.companyName}
                onChange={(e) => setInvoice({ ...invoice, companyName: e.target.value })}
                className="text-xs text-neutral-600 w-full border-b border-stone-300 bg-transparent focus:outline-none focus:border-[#FF7A00] print:border-none"
              />
              <div className="flex flex-col sm:flex-row gap-2 text-xs text-neutral-600 pt-1">
                <input
                  type="text"
                  placeholder="Phone Number"
                  value={invoice.clientPhone}
                  onChange={(e) => setInvoice({ ...invoice, clientPhone: e.target.value })}
                  className="border-b border-stone-300 bg-transparent focus:outline-none focus:border-[#FF7A00] w-full sm:flex-1 min-w-0 print:border-none"
                />
                <input
                  type="text"
                  placeholder="Email Address"
                  value={invoice.clientEmail}
                  onChange={(e) => setInvoice({ ...invoice, clientEmail: e.target.value })}
                  className="border-b border-stone-300 bg-transparent focus:outline-none focus:border-[#FF7A00] w-full sm:flex-1 min-w-0 print:border-none"
                />
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">
              Event Logistics & Setup:
            </h3>
            <div className="space-y-1">
              <div className="flex items-start gap-2">
                <span className="text-neutral-500 font-medium shrink-0">Service Style:</span>
                <AutoTextarea
                  value={invoice.serviceStyle}
                  onChange={(val) => setInvoice({ ...invoice, serviceStyle: val })}
                  className="font-bold text-neutral-900 border-b border-stone-300 focus:border-[#FF7A00] flex-1 print:border-none"
                />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-neutral-500 font-medium shrink-0">Guest Count:</span>
                  <input
                    type="number"
                    value={invoice.guestCount}
                    onChange={(e) => handleGuestCountChange(Number(e.target.value))}
                    className="font-bold text-neutral-900 border-b border-stone-300 bg-transparent focus:outline-none focus:border-[#FF7A00] w-16 print:border-none"
                  />
                </div>
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="text-neutral-500 font-medium shrink-0 sm:ml-2">Window:</span>
                  <input
                    type="text"
                    value={invoice.servingWindow}
                    onChange={(e) => setInvoice({ ...invoice, servingWindow: e.target.value })}
                    className="text-xs font-semibold text-neutral-900 border-b border-stone-300 bg-transparent focus:outline-none focus:border-[#FF7A00] w-full min-w-0 print:border-none"
                  />
                </div>
              </div>
              <div className="flex items-start gap-2 pt-1">
                <span className="text-neutral-500 font-medium shrink-0">Location:</span>
                <input
                  type="text"
                  placeholder="Venue Address / Delivery Location"
                  value={invoice.eventVenue}
                  onChange={(e) => setInvoice({ ...invoice, eventVenue: e.target.value })}
                  className="text-xs text-neutral-800 border-b border-stone-300 bg-transparent focus:outline-none focus:border-[#FF7A00] w-full print:border-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* 1-TAP PRESET SWITCHER (Hidden on print) */}
        <div className="mt-4 mb-2 flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-stone-100 border border-stone-200 print:hidden">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-600">
            Quick Template:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleLoadPreset("dropoff")}
              className="px-3 py-1 rounded-lg bg-white hover:bg-stone-50 border border-stone-300 text-neutral-800 text-[11px] font-bold cursor-pointer transition"
            >
              🚚 Standard Drop-Off
            </button>
            <button
              type="button"
              onClick={() => handleLoadPreset("corporate")}
              className="px-3 py-1 rounded-lg bg-[#EA580C] hover:bg-[#C84A0A] text-white text-[11px] font-bold cursor-pointer transition shadow-sm"
            >
              📋 Full-Service Corporate
            </button>
          </div>
        </div>

        {/* 3. ITEMIZED MENU & SERVICES TABLE */}
        <div className="my-6 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-neutral-900 text-[11px] font-black uppercase tracking-wider text-neutral-600">
                <th className="py-2.5 w-7/12">Menu Selection & Service Description</th>
                <th className="py-2.5 text-center w-1/12">Qty (Hrs)</th>
                <th className="py-2.5 text-right w-2/12">Rate</th>
                <th className="py-2.5 text-right w-2/12">Total</th>
                <th className="py-2.5 w-8 print:hidden"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {invoice.lineItems.map((item) => (
                <tr key={item.id} className="group">
                  <td className="py-2.5 pr-3 align-top">
                    <AutoTextarea
                      value={item.description}
                      onChange={(val) => handleUpdateItem(item.id, "description", val)}
                      className="font-semibold text-neutral-900 border-b border-transparent hover:border-stone-300 focus:border-[#FF7A00] print:border-none"
                    />
                    <AutoTextarea
                      placeholder="Scope & pricing basis (optional)"
                      value={item.scope || ""}
                      onChange={(val) => handleUpdateItem(item.id, "scope", val)}
                      className="text-[11px] leading-snug text-neutral-600 border-b border-transparent hover:border-stone-300 focus:border-[#FF7A00] mt-0.5 print:border-none"
                    />
                  </td>
                  <td className="py-2.5 px-1 sm:px-2 text-center">
                    <input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => handleUpdateItem(item.id, "quantity", Number(e.target.value))}
                      className="w-10 sm:w-12 text-center font-bold text-neutral-900 bg-transparent border-b border-transparent hover:border-stone-300 focus:border-[#FF7A00] focus:outline-none print:border-none"
                    />
                  </td>
                  <td className="py-2.5 px-1 sm:px-2 text-right">
                    <input
                      type="number"
                      step="0.01"
                      value={item.unitPrice}
                      onChange={(e) => handleUpdateItem(item.id, "unitPrice", Number(e.target.value))}
                      className="w-14 sm:w-20 text-right font-mono text-neutral-700 bg-transparent border-b border-transparent hover:border-stone-300 focus:border-[#FF7A00] focus:outline-none print:border-none"
                    />
                  </td>
                  <td className="py-2.5 pl-2 text-right font-mono font-bold text-neutral-900">
                    ${Number(item.total || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-2.5 text-right print:hidden">
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      className="text-stone-400 hover:text-red-500 font-bold px-1 transition opacity-0 group-hover:opacity-100"
                      title="Remove line item"
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Add Line Item & Quick-Add Upsell Pills (Hidden on print) */}
          <div className="mt-3 space-y-2 print:hidden">
            <button
              type="button"
              onClick={handleAddItem}
              className="text-xs font-bold text-[#E65100] hover:text-[#C2410C] flex items-center gap-1.5 transition cursor-pointer"
            >
              <span>+ Add Custom Meat / Side / Equipment Line</span>
            </button>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mr-1">
                Quick-Add:
              </span>
              <button
                type="button"
                onClick={() =>
                  handleQuickAddPreset({
                    description: `3rd Smoked Meat Upgrade (${invoice.guestCount} Guests @ $7.00/pp)`,
                    scope: "Additional third smoked protein added to the buffet spread.",
                    quantity: invoice.guestCount,
                    unitPrice: 7,
                    isPerPerson: true,
                    feeEligible: true,
                  })
                }
                className="px-2 py-1 rounded-md bg-stone-100 hover:bg-orange-50 border border-stone-300 text-[11px] font-semibold text-neutral-800 cursor-pointer"
              >
                + 3rd Meat ($7/pp)
              </button>
              <button
                type="button"
                onClick={() =>
                  handleQuickAddPreset({
                    description: `Non-Alcoholic Beverage Station (${invoice.guestCount} Guests @ $3.50/pp)`,
                    scope: "Southern sweet tea, fresh lemonade, bottled water, assorted sodas, cups & ice.",
                    quantity: invoice.guestCount,
                    unitPrice: 3.5,
                    isPerPerson: true,
                    feeEligible: true,
                  })
                }
                className="px-2 py-1 rounded-md bg-stone-100 hover:bg-orange-50 border border-stone-300 text-[11px] font-semibold text-neutral-800 cursor-pointer"
              >
                + Drinks ($3.50/pp)
              </button>
              <button
                type="button"
                onClick={() =>
                  handleQuickAddPreset({
                    description: "Chicago Smoked Twinkies - Half Pan (20 pcs)",
                    scope: "Brisket & cream cheese stuffed jalapeños wrapped in bacon.",
                    quantity: 1,
                    unitPrice: 70,
                    feeEligible: true,
                  })
                }
                className="px-2 py-1 rounded-md bg-stone-100 hover:bg-orange-50 border border-stone-300 text-[11px] font-semibold text-neutral-800 cursor-pointer"
              >
                + Twinkies Half ($70)
              </button>
              <button
                type="button"
                onClick={() =>
                  handleQuickAddPreset({
                    description: "Chicago Smoked Twinkies - Full Pan (40 pcs)",
                    scope: "Brisket & cream cheese stuffed jalapeños wrapped in bacon.",
                    quantity: 1,
                    unitPrice: 140,
                    feeEligible: true,
                  })
                }
                className="px-2 py-1 rounded-md bg-stone-100 hover:bg-orange-50 border border-stone-300 text-[11px] font-semibold text-neutral-800 cursor-pointer"
              >
                + Twinkies Full ($140)
              </button>
              <button
                type="button"
                onClick={() =>
                  handleQuickAddPreset({
                    description: "250-Gal Mobile Offset Smoker (4-Hour Live-Fire Experience)",
                    scope: "On-site mobile pit rig, hardwood fuel, transport & pitmaster live-fire service ($225/hr add'l).",
                    quantity: 1,
                    unitPrice: 1250,
                    feeEligible: false,
                  })
                }
                className="px-2 py-1 rounded-md bg-stone-100 hover:bg-orange-50 border border-stone-300 text-[11px] font-semibold text-neutral-800 cursor-pointer"
              >
                + Smoker Rig ($1,250)
              </button>
              <button
                type="button"
                onClick={() =>
                  handleQuickAddPreset({
                    description: "Full-Service Buffet & Event Staffing (2 Attendants • 5-Hour Service)",
                    scope: "Includes 1-hour setup, 3-hour active buffet service & replenishment, active table bussing, and 1-hour post-event breakdown/cleanup.",
                    quantity: 10,
                    unitPrice: 37.5,
                    feeEligible: true,
                  })
                }
                className="px-2 py-1 rounded-md bg-stone-100 hover:bg-orange-50 border border-stone-300 text-[11px] font-semibold text-neutral-800 cursor-pointer"
              >
                + 2 Attendants ($375)
              </button>
              <button
                type="button"
                onClick={() =>
                  handleQuickAddPreset({
                    description: "Full-Service Buffet & Event Staffing (8 Attendants • 5-Hour Service)",
                    scope: "Includes 1-hour setup, 3-hour active buffet service & replenishment across 2 double-sided stations, active table bussing, and 1-hour post-event breakdown/cleanup.",
                    quantity: 40,
                    unitPrice: 37.5,
                    feeEligible: true,
                  })
                }
                className="px-2 py-1 rounded-md bg-stone-100 hover:bg-orange-50 border border-stone-300 text-[11px] font-semibold text-neutral-800 cursor-pointer"
              >
                + 8 Attendants ($1,500)
              </button>
              <button
                type="button"
                onClick={() =>
                  handleQuickAddPreset({
                    description: "Tables, Chairs & Linens (Coordinated Rental)",
                    scope: "Tables, 60 chairs, linens, vendor delivery/pickup & coordination.",
                    quantity: 1,
                    unitPrice: 625,
                    feeEligible: false,
                  })
                }
                className="px-2 py-1 rounded-md bg-stone-100 hover:bg-orange-50 border border-stone-300 text-[11px] font-semibold text-neutral-800 cursor-pointer"
              >
                + Rentals ($625)
              </button>
            </div>
          </div>
        </div>

        {/* 4. TOTALS & 50% DEPOSIT MATH */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t-2 border-neutral-900 my-6">
          {/* Left: Smokehouse Terms & Conditions + Key Notes (Auto-sized, zero scrollbars) */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                Contract Terms & Food Safety Policy:
              </h4>
              <AutoTextarea
                value={invoice.notesAndTerms}
                onChange={(val) => setInvoice({ ...invoice, notesAndTerms: val })}
                className="text-[11px] leading-relaxed text-neutral-700 bg-stone-50 border border-stone-200 rounded-lg p-2.5 focus:border-[#FF7A00] print:bg-transparent print:border-none print:p-0"
              />
            </div>

            <div className="space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                Key Notes & Venue Logistics (Optional):
              </h4>
              <AutoTextarea
                placeholder="Indoor backup plan, dietary notes, items pending from client..."
                value={invoice.keyNotes || ""}
                onChange={(val) => setInvoice({ ...invoice, keyNotes: val })}
                className="text-[11px] leading-relaxed text-neutral-700 bg-amber-50/50 border border-amber-200 rounded-lg p-2.5 focus:border-[#FF7A00] print:bg-transparent print:border-none print:p-0"
              />
            </div>
          </div>

          {/* Right: Subtotal, Fees, 50% Deposit Due */}
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1 text-neutral-600">
              <span>Food & Equipment Subtotal:</span>
              <span className="font-mono font-bold text-neutral-900">${formatUsd(subtotal)}</span>
            </div>

            <div className="flex items-center justify-between py-1 text-neutral-600">
              <span>Heated Delivery / Smoker Rig Travel:</span>
              <div className="flex items-center gap-1">
                <span>$</span>
                <input
                  type="number"
                  step="0.01"
                  value={invoice.deliveryFee}
                  onChange={(e) => setInvoice({ ...invoice, deliveryFee: Number(e.target.value) })}
                  className="w-20 font-mono text-right text-neutral-900 bg-transparent border-b border-stone-300 focus:outline-none focus:border-[#FF7A00] print:border-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between py-1 text-neutral-600 gap-2">
              <span>{invoice.serviceFeeLabel || "Service / Production Fee"}:</span>
              <div className="flex items-center gap-1.5">
                <div className="flex items-center gap-0.5 print:hidden">
                  <input
                    type="number"
                    step="1"
                    placeholder="%"
                    value={invoice.serviceFeePercent ?? ""}
                    onChange={(e) => {
                      const pct = e.target.value === "" ? undefined : Number(e.target.value);
                      setInvoice({ ...invoice, serviceFeePercent: pct });
                    }}
                    className="w-11 font-mono text-right text-neutral-900 bg-transparent border-b border-stone-300 focus:outline-none focus:border-[#FF7A00]"
                    title="Auto-calculate % on Food & Staffing (or leave blank for flat $)"
                  />
                  <span>%</span>
                </div>
                {typeof invoice.serviceFeePercent === "number" && invoice.serviceFeePercent > 0 ? (
                  <span className="font-mono font-semibold text-neutral-900">${formatUsd(serviceFeeAmount)}</span>
                ) : (
                  <div className="flex items-center gap-1">
                    <span>$</span>
                    <input
                      type="number"
                      step="0.01"
                      value={invoice.serviceFee}
                      onChange={(e) => setInvoice({ ...invoice, serviceFee: Number(e.target.value), serviceFeePercent: undefined })}
                      className="w-20 font-mono text-right text-neutral-900 bg-transparent border-b border-stone-300 focus:outline-none focus:border-[#FF7A00] print:border-none"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between py-1 text-neutral-600">
              <span>Estimated Sales Tax (%):</span>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-0.5 print:hidden">
                  <input
                    type="number"
                    step="0.1"
                    value={Math.round((invoice.taxRate || 0) * 10000) / 100}
                    onChange={(e) => setInvoice({ ...invoice, taxRate: (Number(e.target.value) || 0) / 100 })}
                    className="w-14 font-mono text-right text-neutral-900 bg-transparent border-b border-stone-300 focus:outline-none focus:border-[#FF7A00]"
                  />
                  <span>%</span>
                </div>
                <span className="font-mono font-semibold text-neutral-900">${formatUsd(taxAmount)}</span>
              </div>
            </div>

            {/* Total Balance */}
            <div className="flex justify-between py-2 border-t border-b border-neutral-900 text-sm font-black text-neutral-900">
              <span>TOTAL CONTRACT BALANCE:</span>
              <span className="font-mono text-base text-[#FF7A00]">${formatUsd(totalAmount)}</span>
            </div>

            {isStripeStale && (
              <div className="p-2 rounded-lg bg-amber-100 border border-amber-400 text-[11px] font-bold text-amber-950 flex items-center justify-between gap-2 print:hidden">
                <span>⚠️ Deposit changed to ${formatUsd(depositDue)} — refresh Stripe link before sending.</span>
                <button
                  type="button"
                  onClick={handleGenerateStripeDepositLink}
                  className="px-2 py-0.5 rounded bg-amber-900 text-white text-[10px] font-bold cursor-pointer shrink-0"
                >
                  Refresh Link
                </button>
              </div>
            )}
            {/* 50% Lock-In Deposit Section (Highlighted) */}
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-300 space-y-1 print:bg-stone-50 print:border-stone-400">
              <div className="flex justify-between items-center">
                <span className="font-bold text-[#9A3412] text-xs uppercase tracking-wider">
                  ⭐ 50% Lock-In Deposit Due Now:
                </span>
                <span className="font-mono font-black text-base text-[#9A3412]">
                  ${formatUsd(depositDue)}
                </span>
              </div>
              <div className="flex justify-between text-[11px] text-neutral-600 pt-1 border-t border-amber-200">
                <span>Remaining 50% Day-Of Balance:</span>
                <span className="font-mono font-bold text-neutral-800">${formatUsd(balanceDue)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 4B. OPTIONAL UPSELLS & À LA CARTE ADD-ONS */}
        <div className="my-6 pt-4 border-t border-stone-200">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-[#9A3412]">
              Optional Upsells &amp; À La Carte Add-Ons
            </h4>
            <button
              type="button"
              onClick={() =>
                setInvoice((prev) => ({
                  ...prev,
                  optionalAddOns: [
                    ...(prev.optionalAddOns || []),
                    { id: `addon-${Date.now()}`, name: "Custom Add-On", details: "Details & serving terms", rate: "+$5.00 / pp" },
                  ],
                }))
              }
              className="text-[11px] font-bold text-[#E65100] hover:text-[#C2410C] print:hidden cursor-pointer"
            >
              + Add Optional Upsell
            </button>
          </div>
          {invoice.optionalAddOns && invoice.optionalAddOns.length > 0 ? (
            <div className="overflow-x-auto rounded-xl border border-stone-200">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-neutral-900 text-white text-[10px] uppercase tracking-wider">
                    <th className="py-2 px-3">Optional Add-On</th>
                    <th className="py-2 px-3">Details &amp; Terms</th>
                    <th className="py-2 px-3 text-right">Rate</th>
                    <th className="py-2 px-2 w-8 print:hidden"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 bg-white">
                  {invoice.optionalAddOns.map((addon) => (
                    <tr key={addon.id}>
                      <td className="py-2 px-3 align-top">
                        <AutoTextarea
                          value={addon.name}
                          onChange={(val) =>
                            setInvoice((prev) => ({
                              ...prev,
                              optionalAddOns: (prev.optionalAddOns || []).map((a) =>
                                a.id === addon.id ? { ...a, name: val } : a
                              ),
                            }))
                          }
                          className="font-semibold text-neutral-900"
                        />
                      </td>
                      <td className="py-2 px-3 align-top">
                        <AutoTextarea
                          value={addon.details}
                          onChange={(val) =>
                            setInvoice((prev) => ({
                              ...prev,
                              optionalAddOns: (prev.optionalAddOns || []).map((a) =>
                                a.id === addon.id ? { ...a, details: val } : a
                              ),
                            }))
                          }
                          className="text-neutral-700 leading-snug"
                        />
                      </td>
                      <td className="py-2 px-3 text-right">
                        <input
                          type="text"
                          value={addon.rate}
                          onChange={(e) =>
                            setInvoice((prev) => ({
                              ...prev,
                              optionalAddOns: (prev.optionalAddOns || []).map((a) =>
                                a.id === addon.id ? { ...a, rate: e.target.value } : a
                              ),
                            }))
                          }
                          className="w-28 text-right font-mono font-bold text-neutral-900 bg-transparent focus:outline-none"
                        />
                      </td>
                      <td className="py-2 px-2 text-right print:hidden">
                        <button
                          type="button"
                          onClick={() =>
                            setInvoice((prev) => ({
                              ...prev,
                              optionalAddOns: (prev.optionalAddOns || []).filter((a) => a.id !== addon.id),
                            }))
                          }
                          className="text-stone-400 hover:text-red-500 font-bold cursor-pointer"
                          title="Remove add-on"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-[11px] text-neutral-400 italic print:hidden">
              No optional add-ons listed (click &quot;+ Add Optional Upsell&quot; if needed).
            </p>
          )}
        </div>

        {/* 5. PAYMENT OPTIONS & STRIPE INTEGRATION */}
        <div className="my-6 p-4 rounded-xl bg-stone-50 border border-stone-300 print:bg-transparent print:border-stone-400">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-neutral-800">
              Payment Instructions to Secure Date:
            </h4>
            
            {/* Stripe Toggle Switch (Hidden on print) */}
            <div className="flex items-center gap-2 print:hidden">
              <span className="text-[11px] font-bold text-neutral-600">Credit Card (Stripe):</span>
              <button
                type="button"
                onClick={() => handleToggleStripe(!invoice.enableStripe)}
                className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                  invoice.enableStripe ? "bg-emerald-600" : "bg-neutral-300"
                }`}
                title="Toggle Stripe card payments on invoice"
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-0.5 ${
                    invoice.enableStripe ? "left-5.5" : "left-0.5"
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {/* Option A: Credit / Debit Card (Stripe) */}
            <div className={`p-2.5 rounded-lg bg-white border ${invoice.enableStripe ? "border-purple-300 ring-1 ring-purple-100" : "border-stone-200"}`}>
              <p className="font-bold text-purple-600 flex items-center gap-1">
                <span>💳 Credit / Debit Card:</span>
              </p>
              {invoice.enableStripe ? (
                <div>
                  {invoice.stripePaymentLink && !invoice.stripePaymentLink.includes("live_example_link") ? (
                    <a
                      href={invoice.stripePaymentLink}
                      target="_blank"
                      rel="noreferrer"
                      className="font-bold text-[#FF7A00] underline block truncate mt-0.5"
                    >
                      Click to Pay via Stripe ➔
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={handleGenerateStripeDepositLink}
                      disabled={generatingStripe}
                      className="font-bold text-[#FF7A00] underline block text-left mt-0.5 cursor-pointer disabled:opacity-60"
                    >
                      {generatingStripe ? "Creating Stripe Link..." : `Generate $${depositDue.toLocaleString()} Stripe Link ➔`}
                    </button>
                  )}
                  <p className="text-[10px] text-neutral-500">Apple Pay / Visa / MC / Bank ACH</p>
                </div>
              ) : (
                <div>
                  <p className="text-neutral-700 text-[11px] mt-0.5">Corporate Check / ACH</p>
                  <p className="text-[10px] text-neutral-500">{invoice.checkPayableTo}</p>
                </div>
              )}
            </div>

            {/* Option B: Zelle */}
            <div className="p-2.5 rounded-lg bg-white border border-stone-200">
              <p className="font-bold text-[#FF7A00]">📱 Zelle:</p>
              <p className="font-mono font-semibold text-neutral-900 mt-0.5">{invoice.zelleRecipient}</p>
              <p className="text-[10px] text-neutral-500">Recipient: Marion Bolden</p>
            </div>

            {/* Option C: Corporate Check */}
            <div className="p-2.5 rounded-lg bg-white border border-stone-200">
              <p className="font-bold text-emerald-700">🏦 Corporate Check:</p>
              <p className="font-mono font-semibold text-neutral-900 mt-0.5">{invoice.checkPayableTo}</p>
              <p className="text-[10px] text-neutral-500">Memo: {invoice.invoiceNumber}</p>
            </div>
          </div>

          {/* If Stripe is Enabled, show input & 1-click live link generator (Hidden on print) */}
          {invoice.enableStripe && (
            <div className="mt-3 pt-3 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center gap-2 print:hidden">
              <span className="text-[11px] font-bold text-neutral-600 shrink-0">Stripe Payment Link URL:</span>
              <input
                type="text"
                placeholder="https://checkout.stripe.com/..."
                value={invoice.stripePaymentLink}
                onChange={(e) => handleStripeLinkChange(e.target.value)}
                className="text-xs font-mono bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 w-full focus:outline-none focus:border-purple-600"
              />
              <button
                type="button"
                onClick={handleGenerateStripeDepositLink}
                disabled={generatingStripe}
                className="min-h-[40px] px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white text-xs font-bold shrink-0 whitespace-nowrap cursor-pointer transition-colors"
              >
                {generatingStripe ? "Creating..." : `💳 Generate $${depositDue.toLocaleString()} Link`}
              </button>
            </div>
          )}
        </div>

        {/* 6. CLIENT ACCEPTANCE SIGNATURE SECTION */}
        <div className="pt-8 border-t border-neutral-900 grid grid-cols-1 sm:grid-cols-2 gap-8 my-6">
          <div>
            <div className="border-b border-neutral-800 pb-1 mb-1">
              <p className="text-xs text-neutral-400">Client Authorized Signature:</p>
            </div>
            <p className="text-[11px] font-bold text-neutral-800">
              Client: {invoice.clientName || "_________________________"}
            </p>
            <p className="text-[10px] text-neutral-500">I accept the menu selections, guest count, and 50% deposit policy.</p>
          </div>

          <div>
            <div className="border-b border-neutral-800 pb-1 mb-1 flex justify-between items-baseline">
              <span className="font-display font-black text-sm tracking-wider text-[#FF7A00]">
                Marion Bolden
              </span>
              <span className="text-xs text-neutral-500">Date: {invoice.issueDate}</span>
            </div>
            <p className="text-[11px] font-bold text-neutral-800">Executive Pitmaster • All The Smoke Catering</p>
            <p className="text-[10px] text-neutral-500">Thank you for your business. We look forward to smoking for you!</p>
          </div>
        </div>
      </div>
    </div>
  );
}

