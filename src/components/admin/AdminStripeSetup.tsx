"use client";

import React, { useEffect, useState } from "react";
import { AdminGuide } from "./AdminGuide";

interface StripeStep {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  instructions: string[];
  actionLabel?: string;
  actionUrl?: string;
}

const STORAGE_KEY_STRIPE_STEPS = "ats_stripe_remaining_v2";

const COMPLETED_ITEMS = [
  "Stripe Account Created & Email Verified (Big boodah LLC)",
  "2-Step Verification (2FA) Enabled",
  "Business & Tax Details Approved (Payments & Payouts Active)",
  "Representative ID Verification Complete (Dec 9, 2026)",
  "Web Team Added as Administrator & API / Webhook Keys Connected",
  "Branded All The Smoke Checkout & 1-Click Invoice Deposit Links Live",
];

const REMAINING_STEPS: StripeStep[] = [
  {
    id: "step-bank-payouts",
    number: 1,
    title: "Link Your Business Checking Account for Payouts",
    subtitle: "Your ID and business verification are already approved — this is the only step left so money deposits into your bank.",
    instructions: [
      "Click 'Open Stripe Bank & Payouts' below (dashboard.stripe.com/settings/payouts).",
      "Click '+ Add bank account' (or 'Link bank account').",
      "Sign into your business bank for instant linking, OR enter your 9-digit Routing Number and Checking Account Number manually (use a checking account, not savings).",
      "Leave Payout Schedule on Automatic (Daily or Weekly) so paid catering deposits transfer straight into your bank.",
    ],
    actionLabel: "Open Stripe Bank & Payouts ↗",
    actionUrl: "https://dashboard.stripe.com/settings/payouts",
  },
];

export interface AdminStripeSetupProps {
  theme?: "day" | "night" | "dark" | "butcher-paper";
}

export function AdminStripeSetup({ theme = "night" }: AdminStripeSetupProps) {
  const isDay = theme === "day" || theme === "butcher-paper";
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_STRIPE_STEPS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setCompletedIds(parsed);
      }
    } catch {}
  }, []);

  const toggleStep = (id: string) => {
    const next = completedIds.includes(id)
      ? completedIds.filter((item) => item !== id)
      : [...completedIds, id];
    setCompletedIds(next);
    try {
      localStorage.setItem(STORAGE_KEY_STRIPE_STEPS, JSON.stringify(next));
    } catch {}
  };

  const allDone = completedIds.length === REMAINING_STEPS.length;

  const cardCls = isDay
    ? "bg-[#FAF8F5] border border-[#D8CEC1] text-[#1C1917] shadow-sm"
    : "bg-zinc-900/80 border border-zinc-800 text-zinc-100";
  const subTextCls = isDay ? "text-stone-600" : "text-zinc-400";
  const innerCardCls = isDay
    ? "bg-white border border-[#E4DDD2]"
    : "bg-zinc-950/70 border border-zinc-800";

  return (
    <div className="space-y-6">
      <AdminGuide
        guideId="stripe-setup"
        theme={isDay ? "day" : "night"}
        title="How Stripe Payouts & Invoice Links work"
        summary="Why use this: Your Stripe account is approved and your website's 1-click Invoice Deposit Links are already live. The only thing left on your end is linking your business checking account so Stripe can deposit card payments straight into your bank."
        steps={[
          {
            title: "1. Link your business checking account below",
            desc: "Now that your ID check is complete, Stripe has unlocked Bank & Payouts. Tap Open Stripe Bank & Payouts and add your checking account.",
          },
          {
            title: "2. Send live deposit links from Leads & Quotes",
            desc: "Open any lead (like Sydne Sanders) -> click the 📄 Invoice icon -> toggle Credit Card (Stripe) ON -> click Generate Link to create and copy a live checkout.stripe.com deposit link.",
          },
          {
            title: "3. Automatic Booking Updates",
            desc: "When a customer pays their deposit, Stripe automatically notifies your dashboard and marks that lead as Booked.",
          },
        ]}
        tip="Use a business checking account (not savings) so Stripe payouts clear smoothly."
      />

      {/* Completed & Live Summary */}
      <section className={`rounded-2xl p-5 sm:p-6 space-y-4 ${cardCls}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-emerald-500">
              ✓ Already Completed &amp; Live
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-bold mt-1">
              Stripe Account Approved &amp; Website Wired
            </h2>
            <p className={`text-xs sm:text-sm mt-1 ${subTextCls}`}>
              Your ID check cleared and your web team finished connecting Checkout, branding, and webhooks.
            </p>
          </div>
          <span
            className={`px-3.5 py-2 rounded-full text-xs font-extrabold border shrink-0 self-start md:self-center ${
              allDone
                ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/40"
                : "bg-[#EA580C]/15 text-[#EA580C] border-[#EA580C]/40"
            }`}
          >
            {allDone ? "✓ 100% Complete — Payouts Ready!" : "1 Step Left for Marion"}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          {COMPLETED_ITEMS.map((item) => (
            <div key={item} className={`rounded-xl px-3.5 py-2.5 flex items-center gap-2 ${innerCardCls}`}>
              <span className="text-emerald-500 font-black">✓</span>
              <span className="font-semibold">{item}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Remaining Step(s) */}
      <div className="space-y-4">
        {REMAINING_STEPS.map((step) => {
          const isDone = completedIds.includes(step.id);
          return (
            <section
              key={step.id}
              className={`rounded-2xl p-5 sm:p-6 transition-all ${cardCls} ${
                isDone ? "border-emerald-500/40" : "border-[#EA580C]/50"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <button
                    type="button"
                    onClick={() => toggleStep(step.id)}
                    aria-label={`Mark Step ${step.number} complete`}
                    className={`min-w-[48px] min-h-[48px] rounded-xl font-display text-base font-extrabold flex items-center justify-center shrink-0 transition-all cursor-pointer border ${
                      isDone
                        ? "bg-emerald-600 border-emerald-400 text-white"
                        : isDay
                        ? "bg-white border-[#C8A97E] text-[#1C1917] hover:border-[#EA580C]"
                        : "bg-zinc-950 border-zinc-700 text-white hover:border-[#EA580C]"
                    }`}
                  >
                    {isDone ? "✓" : step.number}
                  </button>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#EA580C]">
                        Remaining Step {step.number} of {REMAINING_STEPS.length}
                      </span>
                      {isDone && (
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                          Completed
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-lg font-bold mt-0.5">{step.title}</h3>
                    <p className={`text-xs mt-0.5 ${subTextCls}`}>{step.subtitle}</p>
                  </div>
                </div>

                {step.actionUrl && step.actionLabel && (
                  <a
                    href={step.actionUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[48px] px-4 rounded-xl bg-[radial-gradient(ellipse_at_center,_#C84A0A_0%,_#7E2605_60%,_#2A0D02_100%)] border border-[#FF7A00] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center shrink-0 whitespace-nowrap"
                  >
                    {step.actionLabel}
                  </a>
                )}
              </div>

              <ol className={`mt-4 space-y-2 pl-4 sm:pl-16 text-xs sm:text-sm list-decimal ${isDone ? subTextCls : ""}`}>
                {step.instructions.map((line, i) => (
                  <li key={i} className="leading-relaxed">
                    {line}
                  </li>
                ))}
              </ol>
            </section>
          );
        })}
      </div>
    </div>
  );
}
