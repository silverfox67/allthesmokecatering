import type { Metadata } from "next";
import Link from "next/link";
import { SITE_CONFIG } from "@/config/site-config";
import { Footer } from "@/components/layout/Footer";

export const metadata: Metadata = {
  title: "Terms of Service & Catering Policies",
  description:
    "Terms of Service, booking deposits, cancellation/refund policy, and delivery terms for All The Smoke BBQ & Catering in Chicago, IL.",
  alternates: {
    canonical: "https://allthesmokecatering.com/terms/",
  },
};

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#F4EFEA] flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-zinc-800/80 bg-[#0A0A0A]/95 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="min-h-[48px] inline-flex items-center gap-2 text-sm font-bold text-[#C8A97E] hover:text-[#EA580C] transition-colors"
          >
            <span aria-hidden="true">&larr;</span>
            <span>Back to {SITE_CONFIG.brandName}</span>
          </Link>
          <a
            href={`tel:${SITE_CONFIG.phoneFormatted}`}
            className="min-h-[48px] inline-flex items-center text-xs sm:text-sm font-bold text-[#FF7A00] hover:underline"
          >
            {SITE_CONFIG.phone}
          </a>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        <div className="space-y-3 border-b border-zinc-800 pb-6">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-widest bg-[#EA580C]/15 text-[#FF7A00] border border-[#EA580C]/40">
            ★ Official Service &amp; Payment Terms ★
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Terms of Service
          </h1>
          <p className="text-xs sm:text-sm text-stone-400">
            Effective Date: November 2026 • {SITE_CONFIG.brandName} (Operated by {SITE_CONFIG.legalName})
          </p>
        </div>

        <div className="space-y-7 text-sm sm:text-base text-stone-300 leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#F4EFEA]">
              1. Scope of Services
            </h2>
            <p>
              {SITE_CONFIG.brandName} operates as a booked-to-order live-fire barbecue catering and commissary
              operation serving Chicago, Cook County, and surrounding Chicagoland suburbs. By requesting a
              quote, reserving catering services, or placing a weekend drop order through{" "}
              <span className="text-[#F4EFEA] font-semibold">https://{SITE_CONFIG.primaryDomain}</span>, you
              agree to these Terms of Service.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#F4EFEA]">
              2. Booking Lead Time, Deposits &amp; Payments
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Advance Notice:</strong> Full-service catering, party pans, and whole smoked meats
                require at least <strong>48–72 hours</strong> advance notice and confirmation of smoker
                availability.
              </li>
              <li>
                <strong>Event Deposits:</strong> A booking deposit (typically <strong>50%</strong> of the
                quoted event total unless otherwise stated on your invoice) is required to lock your event
                date on our pit schedule. The remaining balance is due on or before event-day delivery/setup.
              </li>
              <li>
                <strong>Payment Processing:</strong> Card payments are processed securely through{" "}
                <strong>Stripe</strong>. We also accept Zelle and approved business checks.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#F4EFEA]">
              3. Cancellations, Rescheduling &amp; Refund Policy
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>7 or More Days Before Event:</strong> Eligible for a full deposit refund or a 100%
                credit toward a rescheduled date within 90 days.
              </li>
              <li>
                <strong>3 to 6 Days Before Event:</strong> Deposits become non-refundable once specialty
                meats and supplies are procured, but may be applied once toward a rescheduled date within
                60 days (subject to smoker calendar availability).
              </li>
              <li>
                <strong>Within 48 Hours of Event:</strong> Orders and deposits are non-refundable because
                overnight smoking (12–16 hour cooks) and fresh preparation are already underway.
              </li>
              <li>
                <strong>Weekend Drop / Pre-Order Specials:</strong> Refundable if cancelled at least 24 hours
                prior to the scheduled window. Once cooking begins, orders are final unless an item is
                unavailable or arrives unsatisfactory, in which case we will issue a prompt replacement or
                refund.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#F4EFEA]">
              4. Delivery Zones &amp; On-Site Smoker Rig Requirements
            </h2>
            <p>
              Delivery minimums and zone fees apply based on distance from our Northwest Side Chicago hub
              (Zone 1: $150 min / $25 fee; Zone 2: $300 min / $55 fee; Zone 3: $500 min / $85 fee).
              On-site smoker trailer bookings require level-ground parking with 10 ft clearance and venue
              permission for live-fire operation.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#F4EFEA]">
              5. Food Allergies &amp; Dietary Notice
            </h2>
            <p>
              Our kitchen prepares smoked meats, homemade spice rubs, BBQ sauces, dairy-rich sides (such as
              baked mac &amp; cheese), and wheat products. Please notify us of any severe food allergies
              prior to finalizing your menu.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#F4EFEA]">
              6. Privacy &amp; Payment Security
            </h2>
            <p>
              Customer contact and event details submitted on our site are used strictly to prepare quotes,
              invoices, and catering fulfillment. Payment card details are handled directly by Stripe and are
              never stored on our servers.
            </p>
          </section>

          <section className="rounded-2xl bg-[#141417] border border-zinc-800 p-5 space-y-2">
            <h2 className="font-display text-lg font-bold text-[#F4EFEA]">
              7. Contact Information
            </h2>
            <p className="text-sm text-stone-300">
              Questions about bookings, billing, or refunds? Contact{" "}
              <strong>{SITE_CONFIG.legalName}</strong> directly:
            </p>
            <p className="text-sm text-stone-300">
              Phone:{" "}
              <a href={`tel:${SITE_CONFIG.phoneFormatted}`} className="text-[#FF7A00] font-bold hover:underline">
                {SITE_CONFIG.phone}
              </a>{" "}
              • Email:{" "}
              <a href={`mailto:${SITE_CONFIG.brandEmail}`} className="text-[#FF7A00] font-bold hover:underline">
                {SITE_CONFIG.brandEmail}
              </a>
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
