import type { Metadata } from "next";
import Link from "next/link";
import { SITE_CONFIG } from "@/config/site-config";
import { Footer } from "@/components/layout/Footer";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Privacy Policy for All The Smoke BBQ & Catering in Chicago, IL — how customer inquiry, booking, and Stripe payment information is handled.",
  alternates: {
    canonical: "https://allthesmokecatering.com/privacy/",
  },
};

export default function PrivacyPolicyPage() {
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
            ★ Privacy &amp; Data Protection ★
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Privacy Policy
          </h1>
          <p className="text-xs sm:text-sm text-stone-400">
            Effective Date: November 2026 • {SITE_CONFIG.brandName} (Operated by {SITE_CONFIG.legalName})
          </p>
        </div>

        <div className="space-y-7 text-sm sm:text-base text-stone-300 leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#F4EFEA]">
              1. Information We Collect
            </h2>
            <p>
              When you request a catering quote, place a weekend drop pre-order, or submit a review on{" "}
              <span className="text-[#F4EFEA] font-semibold">https://{SITE_CONFIG.primaryDomain}</span>, we
              collect only the information you voluntarily provide: your name, email address, phone number,
              event date, guest count, venue/delivery neighborhood, and menu preferences.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#F4EFEA]">
              2. How We Use Your Information
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>To prepare and send custom catering quotes, invoices, and event confirmations.</li>
              <li>To coordinate delivery windows, on-site smoker setup, and order fulfillment.</li>
              <li>To respond to questions by phone, SMS, or email.</li>
              <li>We never sell, rent, or trade customer contact information to third-party marketers.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#F4EFEA]">
              3. Payment Processing (Stripe)
            </h2>
            <p>
              All online credit and debit card payments are processed securely by{" "}
              <strong>Stripe</strong>. {SITE_CONFIG.brandName} never sees, collects, or stores your full
              credit card number or CVV on our servers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#F4EFEA]">
              4. Service Providers &amp; Data Security
            </h2>
            <p>
              We use trusted infrastructure partners (including Cloudflare, Supabase, Brevo, and Stripe)
              solely to host our website, store booking records, deliver transactional emails, and process
              payments over encrypted HTTPS connections.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#F4EFEA]">
              5. Your Choices &amp; Data Deletion
            </h2>
            <p>
              You may request to review, update, or delete your inquiry or contact details at any time by
              emailing{" "}
              <a href={`mailto:${SITE_CONFIG.brandEmail}`} className="text-[#FF7A00] font-bold hover:underline">
                {SITE_CONFIG.brandEmail}
              </a>{" "}
              or calling{" "}
              <a href={`tel:${SITE_CONFIG.phoneFormatted}`} className="text-[#FF7A00] font-bold hover:underline">
                {SITE_CONFIG.phone}
              </a>
              .
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
