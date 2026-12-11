import React, { Suspense } from "react";
import type { Metadata } from "next";
import { PublicInvoiceClient } from "@/components/PublicInvoiceClient";

export const metadata: Metadata = {
  title: "Catering Invoice & Agreement | All The Smoke BBQ & Catering",
  description: "Review your All The Smoke BBQ & Catering invoice and lock in your event date.",
  robots: { index: false, follow: false },
};

export default function InvoicePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0A0A0A] text-[#FAF8F5] flex items-center justify-center p-6">
          <p className="text-sm text-neutral-300">Loading invoice...</p>
        </div>
      }
    >
      <PublicInvoiceClient />
    </Suspense>
  );
}
