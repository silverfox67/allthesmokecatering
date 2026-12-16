"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SITE_CONFIG } from "@/config/site-config";

interface InvoiceLineItem {
  id: string;
  description: string;
  scope?: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

interface OptionalAddOnItem {
  id: string;
  name: string;
  details: string;
  rate: string;
}

interface PublicInvoiceData {
  invoiceNumber: string;
  issueDate: string;
  eventDate: string;
  clientName: string;
  companyName?: string;
  clientEmail?: string;
  clientPhone?: string;
  eventVenue?: string;
  serviceStyle?: string;
  guestCount: number;
  servingWindow?: string;
  lineItems: InvoiceLineItem[];
  deliveryFee: number;
  serviceFee?: number;
  serviceFeeLabel?: string;
  taxRate: number;
  discount: number;
  depositPercent: number;
  notesAndTerms?: string;
  keyNotes?: string;
  optionalAddOns?: OptionalAddOnItem[];
  invoiceStage?: "quote" | "finalized";
  enableStripe?: boolean;
  stripePaymentLink?: string;
  zelleRecipient?: string;
  checkPayableTo?: string;
}

export function PublicInvoiceClient() {
  const searchParams = useSearchParams();
  const invoiceId = searchParams.get("id") || "";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [invoice, setInvoice] = useState<PublicInvoiceData | null>(null);
  const [leadId, setLeadId] = useState<string>("");
  const [creatingCheckout, setCreatingCheckout] = useState(false);

  useEffect(() => {
    if (!invoiceId) {
      setError("No invoice ID provided in this link.");
      setLoading(false);
      return;
    }

    let cancelled = false;
    fetch(`/api/invoice?id=${encodeURIComponent(invoiceId)}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        if (!data?.ok || !data?.invoice) {
          setError(data?.error || "We could not find this catering invoice.");
        } else {
          setInvoice(data.invoice);
          setLeadId(data.leadId || "");
        }
      })
      .catch(() => {
        if (!cancelled) setError("Network error loading your catering invoice.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [invoiceId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] text-[#FAF8F5] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-2 border-[#FF7A00] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-semibold text-neutral-300">Loading your Smokehouse Invoice...</p>
        </div>
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] text-[#FAF8F5] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#141417] border border-zinc-800 rounded-2xl p-6 text-center space-y-4">
          <h1 className="text-xl font-bold text-white">Invoice Unavailable</h1>
          <p className="text-sm text-neutral-300">{error || "This invoice link may have expired."}</p>
          <p className="text-xs text-neutral-400">
            Questions? Call Pitmaster Marion Bolden directly at{" "}
            <a href={`tel:${SITE_CONFIG.phone}`} className="text-[#FF7A00] font-bold underline">
              {SITE_CONFIG.phoneFormatted}
            </a>
            .
          </p>
          <a
            href="/"
            className="inline-flex items-center justify-center min-h-[48px] px-5 py-2.5 rounded-xl bg-[#EA580C] text-white font-bold text-sm"
          >
            Back to All The Smoke Catering
          </a>
        </div>
      </div>
    );
  }

  const round2 = (n: number) => Math.round((Number(n) || 0) * 100) / 100;
  const formatUsd = (n: number) =>
    n.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const lineItems = Array.isArray(invoice.lineItems) ? invoice.lineItems : [];
  const subtotal = round2(lineItems.reduce((sum, item) => sum + (Number(item.total) || 0), 0));
  const serviceFeeAmount = round2(invoice.serviceFee || 0);
  const taxAmount = round2(subtotal * (Number(invoice.taxRate) || 0));
  const totalAmount = round2(
    Math.max(
      0,
      subtotal + serviceFeeAmount + taxAmount + (Number(invoice.deliveryFee) || 0) - (Number(invoice.discount) || 0)
    )
  );
  const depositPercent = Number(invoice.depositPercent) || 50;
  const depositDue = round2(totalAmount * (depositPercent / 100));
  const balanceDue = round2(totalAmount - depositDue);

  const hasSavedStripeLink = Boolean(
    invoice.stripePaymentLink && !invoice.stripePaymentLink.includes("live_example_link")
  );

  const handlePayViaStripe = async () => {
    if (depositDue < 1) return;
    setCreatingCheckout(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId: leadId || undefined,
          ticketId: invoice.invoiceNumber,
          clientName: invoice.clientName,
          clientEmail: invoice.clientEmail,
          amountUsd: depositDue,
          description: `${invoice.invoiceNumber} — ${depositPercent}% Catering Deposit (${invoice.clientName || "Client"})`,
        }),
      });
      const data = await res.json();
      if (res.ok && data?.ok && data?.url) {
        window.location.href = data.url;
        return;
      }
      if (hasSavedStripeLink && invoice.stripePaymentLink) {
        window.open(invoice.stripePaymentLink, "_blank", "noopener,noreferrer");
      }
    } finally {
      setCreatingCheckout(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] py-4 sm:py-8 px-3 sm:px-6 print:bg-white print:p-0">
      {/* Top Action Bar (Hidden on Print) */}
      <div className="max-w-4xl mx-auto mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[#18181A] border border-zinc-800 p-3.5 rounded-2xl shadow-xl print:hidden">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#FF7A00]">
            All The Smoke BBQ &amp; Catering
          </p>
          <p className="text-sm font-semibold text-white">
            Invoice {invoice.invoiceNumber} • {invoice.clientName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FAF8F5] hover:bg-white text-neutral-900 font-bold text-xs sm:text-sm cursor-pointer transition-colors"
          >
            🖨️ Print / Save PDF
          </button>

          {invoice.enableStripe && depositDue >= 1 && (
            <button
              type="button"
              onClick={handlePayViaStripe}
              disabled={creatingCheckout}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-[#C84A0A] disabled:opacity-60 text-white font-bold text-xs sm:text-sm shadow-lg cursor-pointer transition-colors"
            >
              {creatingCheckout
                ? "Opening Stripe..."
                : `💳 Pay $${depositDue.toLocaleString()} Deposit via Stripe ➔`}
            </button>
          )}
        </div>
      </div>

      {/* Main White Invoice Sheet */}
      <div className="max-w-4xl mx-auto bg-white text-neutral-900 rounded-2xl shadow-2xl p-4 sm:p-10 md:p-12 print:shadow-none print:rounded-none print:p-6 text-xs sm:text-sm font-sans">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5 pb-6 border-b-2 border-neutral-900">
          <div className="flex items-start gap-4">
            <img
              src="/brand/allthesmoke-logo.png"
              alt="All The Smoke Catering Logo"
              className="w-16 h-16 sm:w-20 sm:h-20 object-contain shrink-0"
            />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#FF7A00]">
                Chicagoland Premier Live-Fire Smokehouse
              </p>
              <h1 className="text-xl sm:text-2xl font-black text-neutral-950 tracking-tight uppercase mt-0.5">
                All The Smoke BBQ &amp; Catering
              </h1>
              <p className="text-xs text-neutral-600 mt-1">
                Marion Bolden • Executive Pitmaster &amp; Owner
              </p>
              <p className="text-xs text-neutral-600">
                {SITE_CONFIG.phoneFormatted} • {SITE_CONFIG.primaryAdminEmail} • allthesmokecatering.com
              </p>
            </div>
          </div>

          <div className="sm:text-right space-y-1">
            <span
              className={`inline-block px-3 py-1 rounded-md font-black text-[11px] tracking-wider uppercase ${
                invoice.invoiceStage === "finalized" || invoice.enableStripe
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-[#FF7A00]/10 text-[#C84A0A]"
              }`}
            >
              {invoice.invoiceStage === "finalized" || invoice.enableStripe
                ? "Finalized Agreement & Invoice"
                : "Initial Quote & Estimate"}
            </span>
            <p className="font-mono font-bold text-sm text-neutral-950 pt-1">
              Invoice #: {invoice.invoiceNumber}
            </p>
            <p className="text-xs text-neutral-600">Issued: {invoice.issueDate}</p>
            <p className="text-xs font-semibold text-neutral-900">
              Event Date: {invoice.eventDate}
            </p>
          </div>
        </div>

        {/* Client & Logistics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-5 border-b border-stone-200 my-4 bg-stone-50/70 rounded-xl p-4">
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              Catering Client &amp; Contact:
            </p>
            <p className="font-bold text-neutral-950 text-sm">{invoice.clientName}</p>
            {invoice.companyName && <p className="text-neutral-700">{invoice.companyName}</p>}
            {invoice.clientPhone && <p className="text-neutral-700">{invoice.clientPhone}</p>}
            {invoice.clientEmail && <p className="text-neutral-700">{invoice.clientEmail}</p>}
          </div>

          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              Event Logistics &amp; Setup:
            </p>
            <p className="text-neutral-800">
              <span className="text-neutral-500">Service Style:</span>{" "}
              <span className="font-semibold">{invoice.serviceStyle}</span>
            </p>
            <p className="text-neutral-800">
              <span className="text-neutral-500">Guest Count:</span>{" "}
              <span className="font-semibold">{invoice.guestCount}</span>
              {invoice.servingWindow ? (
                <>
                  {" "}
                  • <span className="text-neutral-500">Window:</span>{" "}
                  <span className="font-semibold">{invoice.servingWindow}</span>
                </>
              ) : null}
            </p>
            {invoice.eventVenue && (
              <p className="text-neutral-800">
                <span className="text-neutral-500">Location:</span>{" "}
                <span className="font-semibold">{invoice.eventVenue}</span>
              </p>
            )}
          </div>
        </div>

        {/* Itemized Table */}
        <div className="overflow-x-auto my-6">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-neutral-900 text-[11px] uppercase tracking-wider text-neutral-600">
                <th className="py-2 pr-3">Menu Selection &amp; Service Description</th>
                <th className="py-2 px-2 text-center">Qty (Hrs)</th>
                <th className="py-2 px-2 text-right">Rate</th>
                <th className="py-2 pl-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {lineItems.map((item) => (
                <tr key={item.id}>
                  <td className="py-3 pr-3 align-top">
                    <p className="font-bold text-neutral-950">{item.description}</p>
                    {item.scope && (
                      <p className="text-[11px] text-neutral-600 mt-0.5 leading-relaxed">
                        {item.scope}
                      </p>
                    )}
                  </td>
                  <td className="py-3 px-2 text-center font-mono align-top">
                    {/staffing|attendant/i.test(item.description) ? `${item.quantity} hrs` : item.quantity}
                  </td>
                  <td className="py-3 px-2 text-right font-mono align-top">
                    ${formatUsd(Number(item.unitPrice || 0))}
                  </td>
                  <td className="py-3 pl-2 text-right font-mono font-bold text-neutral-950 align-top">
                    ${formatUsd(Number(item.total || 0))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals & Terms */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t-2 border-neutral-900">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-2">
              Contract Terms &amp; Food Safety Policy:
            </p>
            <div className="text-xs text-neutral-700 whitespace-pre-line bg-stone-50 border border-stone-200 rounded-xl p-3 leading-relaxed">
              {invoice.notesAndTerms || ""}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex justify-between text-neutral-700">
              <span>Food &amp; Equipment Subtotal:</span>
              <span className="font-mono font-bold text-neutral-950">
                ${formatUsd(subtotal)}
              </span>
            </div>
            {Number(invoice.deliveryFee || 0) > 0 && (
              <div className="flex justify-between text-neutral-700">
                <span>Heated Delivery / Smoker Rig Travel:</span>
                <span className="font-mono font-bold text-neutral-950">
                  ${formatUsd(Number(invoice.deliveryFee || 0))}
                </span>
              </div>
            )}
            {serviceFeeAmount > 0 && (
              <div className="flex justify-between text-neutral-700">
                <span>{invoice.serviceFeeLabel || "Full-Service Production Fee"}:</span>
                <span className="font-mono font-bold text-neutral-950">
                  ${formatUsd(serviceFeeAmount)}
                </span>
              </div>
            )}
            {taxAmount > 0 && (
              <div className="flex justify-between text-neutral-700">
                <span>Estimated Sales Tax ({Math.round(Number(invoice.taxRate || 0) * 10000) / 100}%):</span>
                <span className="font-mono font-bold text-neutral-950">
                  ${formatUsd(taxAmount)}
                </span>
              </div>
            )}
            {Number(invoice.discount) > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount:</span>
                <span className="font-mono font-bold">
                  -${formatUsd(Number(invoice.discount))}
                </span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-neutral-900 text-base font-black text-neutral-950">
              <span>TOTAL CONTRACT BALANCE:</span>
              <span className="font-mono text-[#EA580C]">${formatUsd(totalAmount)}</span>
            </div>

            <div className="mt-3 p-3.5 rounded-xl bg-amber-50 border border-amber-300 space-y-1">
              <div className="flex justify-between font-black text-amber-950 text-sm">
                <span>★ {depositPercent}% LOCK-IN DEPOSIT DUE NOW:</span>
                <span className="font-mono">${formatUsd(depositDue)}</span>
              </div>
              <div className="flex justify-between text-xs text-amber-900">
                <span>Remaining {100 - depositPercent}% Day-Of Balance:</span>
                <span className="font-mono font-semibold">${formatUsd(balanceDue)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Optional Upsells & À La Carte Add-Ons */}
        {Array.isArray(invoice.optionalAddOns) && invoice.optionalAddOns.length > 0 && (
          <div className="mt-6 pt-5 border-t border-stone-200">
            <p className="text-xs font-black uppercase tracking-wider text-[#9A3412] mb-2.5">
              Optional Upsells &amp; À La Carte Add-Ons
            </p>
            <div className="overflow-x-auto rounded-xl border border-stone-200">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-neutral-900 text-white text-[11px] uppercase tracking-wider">
                    <th className="py-2.5 px-3">Optional Add-On</th>
                    <th className="py-2.5 px-3">Details &amp; Terms</th>
                    <th className="py-2.5 px-3 text-right">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 bg-white">
                  {invoice.optionalAddOns.map((addon) => (
                    <tr key={addon.id}>
                      <td className="py-2.5 px-3 font-bold text-neutral-900 align-top">{addon.name}</td>
                      <td className="py-2.5 px-3 text-neutral-700 align-top">{addon.details}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-neutral-950 whitespace-nowrap align-top">
                        {addon.rate}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Key Notes & Venue Logistics */}
        {invoice.keyNotes && invoice.keyNotes.trim() && (
          <div className="mt-6 pt-5 border-t border-stone-200">
            <p className="text-xs font-black uppercase tracking-wider text-[#9A3412] mb-2">
              Key Event Notes &amp; Venue Logistics
            </p>
            <div className="text-xs text-neutral-800 whitespace-pre-line bg-amber-50/60 border border-amber-200 rounded-xl p-4 leading-relaxed">
              {invoice.keyNotes}
            </div>
          </div>
        )}

        {/* Payment Instructions */}
        <div className="mt-6 p-4 rounded-xl bg-stone-50 border border-stone-200">
          <p className="text-xs font-black uppercase tracking-wider text-neutral-800 mb-3">
            Payment Instructions to Secure Date:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div
              className={`p-3 rounded-lg bg-white border ${
                invoice.enableStripe
                  ? "border-purple-300 ring-1 ring-purple-100"
                  : "border-stone-200"
              }`}
            >
              <p className="font-bold text-purple-600">💳 Credit / Debit Card:</p>
              {invoice.enableStripe ? (
                <div className="mt-1">
                  <button
                    type="button"
                    onClick={handlePayViaStripe}
                    disabled={creatingCheckout}
                    className="font-bold text-[#EA580C] underline text-left cursor-pointer disabled:opacity-60"
                  >
                    {creatingCheckout
                      ? "Opening Stripe..."
                      : `Click to Pay $${depositDue.toLocaleString()} via Stripe ➔`}
                  </button>
                  <p className="text-[10px] text-neutral-500 mt-0.5">
                    Apple Pay / Visa / MC / Bank ACH
                  </p>
                </div>
              ) : (
                <div className="mt-1">
                  <p className="text-neutral-700 text-[11px]">Corporate Check / ACH</p>
                  <p className="text-[10px] text-neutral-500">
                    {invoice.checkPayableTo || "All The Smoke Catering (Marion Bolden)"}
                  </p>
                </div>
              )}
            </div>

            <div className="p-3 rounded-lg bg-white border border-stone-200">
              <p className="font-bold text-[#FF7A00]">📱 Zelle:</p>
              <p className="font-mono font-semibold text-neutral-900 mt-1">
                {invoice.zelleRecipient ||
                  `${SITE_CONFIG.primaryAdminEmail} or ${SITE_CONFIG.phoneFormatted}`}
              </p>
              <p className="text-[10px] text-neutral-500 mt-0.5">Recipient: Marion Bolden</p>
            </div>

            <div className="p-3 rounded-lg bg-white border border-stone-200">
              <p className="font-bold text-emerald-700">🏦 Corporate Check:</p>
              <p className="font-mono font-semibold text-neutral-900 mt-1">
                {invoice.checkPayableTo || "All The Smoke Catering (Marion Bolden)"}
              </p>
              <p className="text-[10px] text-neutral-500 mt-0.5">Memo: {invoice.invoiceNumber}</p>
            </div>
          </div>
        </div>

        {/* Footer Signature */}
        <div className="pt-8 border-t border-neutral-900 grid grid-cols-1 sm:grid-cols-2 gap-8 mt-6">
          <div>
            <div className="border-b border-neutral-800 pb-1 mb-1">
              <p className="text-xs text-neutral-400">Client Authorized Signature:</p>
            </div>
            <p className="text-[11px] font-bold text-neutral-800">
              Client: {invoice.clientName || "_________________________"}
            </p>
            <p className="text-[10px] text-neutral-500">
              I accept the menu selections, guest count, and {depositPercent}% deposit policy.
            </p>
          </div>
          <div className="sm:text-right">
            <p className="font-bold text-[#EA580C]">Marion Bolden</p>
            <p className="text-xs font-bold text-neutral-900">
              Executive Pitmaster • All The Smoke Catering
            </p>
            <p className="text-[10px] text-neutral-500">
              Thank you for your business. We look forward to smoking for you!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
