"use client";

import React from "react";
import Image from "next/image";

export function HolidaySeafoodSpotlight() {
  return (
    <section
      id="holiday-seafood"
      className="pt-4 sm:pt-6 pb-14 sm:pb-20 px-3 sm:px-6 lg:px-8 bg-[#121214] border-b border-zinc-800/80 relative z-20 overflow-hidden"
    >
      <div className="max-w-5xl mx-auto">
        <div className="relative p-[2px] rounded-2xl sm:rounded-3xl overflow-hidden shadow-[0_0_50px_-15px_rgba(234,88,12,0.35)] bg-gradient-to-br from-[#EA580C] via-[#F59E0B]/60 to-[#990000]">
          <div className="relative rounded-[18px] sm:rounded-[22px] bg-gradient-to-b from-[#181310] via-[#110E0C] to-[#0A0908] p-5 sm:p-8 lg:p-10 overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              {/* Left Copy Column */}
              <div className="lg:col-span-7 space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EA580C]/20 border border-[#EA580C]/40 text-[#FF8C38] text-[11px] font-black uppercase tracking-widest">
                  <span>★ Limited Holiday &amp; NYE Special ★</span>
                </div>

                <h2 className="text-2xl sm:text-4xl font-black text-white font-display tracking-tight leading-tight">
                  Smokehouse Seafood Special Pans
                </h2>

                <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#C8A97E]">
                  Split Lobster Tails • Golden-Seared Sea Scallops • Jumbo Wild Shrimp
                </p>

                <p className="text-sm text-stone-300 leading-relaxed">
                  Prepared to order in garlic-herb smoked butter over gentle fruitwood embers and finished with charred lemon. Available in <strong className="text-white">Half &amp; Full Catering Pans</strong> for December holiday parties, Christmas, and New Year&rsquo;s Eve.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <div className="px-3.5 py-2 rounded-xl bg-black/60 border border-amber-500/35">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
                      Pricing &amp; Portions
                    </span>
                    <span className="text-sm font-black text-white">
                      Market Price / Custom Quote
                    </span>
                  </div>
                  <div className="px-3.5 py-2 rounded-xl bg-black/60 border border-zinc-800">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                      Lead Time
                    </span>
                    <span className="text-sm font-bold text-stone-200">
                      48–72 Hr Advance Order
                    </span>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <a
                    href="#contact"
                    className="min-h-[48px] px-6 py-3 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#C2410C] hover:from-[#FF7A00] hover:to-[#EA580C] text-white font-display text-sm sm:text-base font-bold tracking-wider uppercase shadow-lg transition-all inline-flex items-center gap-2"
                  >
                    <span>Request Seafood Pan Quote</span>
                    <span>&rarr;</span>
                  </a>
                  <a
                    href="tel:7737079988"
                    className="min-h-[48px] px-5 py-3 rounded-xl bg-[#FAF8F5] hover:bg-white text-neutral-950 font-bold text-xs sm:text-sm transition-colors inline-flex items-center gap-1.5"
                  >
                    <span>📞</span>
                    <span>Call (773) 707-9988</span>
                  </a>
                </div>
              </div>

              {/* Right Photo Column */}
              <div className="lg:col-span-5">
                <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden border border-[#C8A97E]/40 shadow-2xl">
                  <Image
                    src="/images/menu/seafood-special-pan.webp"
                    alt="Smokehouse Seafood Special Pan with split lobster tails, seared sea scallops, and jumbo shrimp"
                    fill
                    sizes="(max-width: 1024px) 100vw, 460px"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
