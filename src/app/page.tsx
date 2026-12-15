import React from "react";
import Image from "next/image";
import { SITE_CONFIG } from "@/config/site-config";
import { OrderTrayProvider } from "@/context/OrderTrayContext";
import { Hero } from "@/components/home/Hero";
import { AboutSection } from "@/components/home/AboutSection";
import { PackageGrid } from "@/components/catering/PackageGrid";
import { WeekendDropCard } from "@/components/home/WeekendDropCard";
import { HolidaySeafoodSpotlight } from "@/components/home/HolidaySeafoodSpotlight";
import { ButcherBlockMenu } from "@/components/home/ButcherBlockMenu";
import { DeliveryChecker } from "@/components/delivery/DeliveryChecker";
import { GoogleBusinessMap } from "@/components/home/GoogleBusinessMap";
import { TikTokReels } from "@/components/social/TikTokReels";
import { TestimonialSection } from "@/components/home/TestimonialSection";
import { Footer } from "@/components/layout/Footer";
import { QuoteModal } from "@/components/forms/QuoteModal";
import { ContactSection } from "@/components/home/ContactSection";
import { FaqSection } from "@/components/home/FaqSection";
import { SmokehouseOrderTray } from "@/components/tray/SmokehouseOrderTray";
import { SmokehouseTrayButton } from "@/components/tray/SmokehouseTrayButton";
import { CustomerPWAInstallPrompt } from "@/components/pwa/CustomerPWAInstallPrompt";

export default function HomePage() {
  return (
    <OrderTrayProvider>
      <main className="min-h-screen bg-[#0A0A0A] text-neutral-100 flex flex-col relative">
        {/* 1. Hero: Deep Obsidian (#0A0A0A) + Amber Ember Radial Glow + Timed Platter Carousel */}
        <Hero />

        {/* 2. About All The Smoke Catering: Warm Butcher Paper & Stone Linen (#F5F0EB) */}
        <AboutSection />

        {/* 3. Spotlight 3x3 Packages: Rich Charcoal (#121214) with Glowing Orange Active State */}
        <PackageGrid />

        {/* 3.5. Weekend Smokehouse Drop & Holiday Seafood Special Pans */}
        <WeekendDropCard />
        <HolidaySeafoodSpotlight />

        {/* 4. Pitmaster Menu: Warm Butcher Paper (#FAF8F5) with Sticky Category Pills, Weekly Chalkboard & Inline ZIP Calculator */}
        <ButcherBlockMenu />

        {/* 4.5. Chicagoland Delivery Radius Calculator & Zone Matrix */}
        <DeliveryChecker />

        {/* 4.6. Real Google Business Profile Map Embed */}
        <GoogleBusinessMap />

        {/* 5. TikTok Pitmaster Reels: Authentic Live-Fire Proof & Video Demonstrations (#0A0A0A) */}
        <TikTokReels />

        {/* 6. Client Proof & Verified Google Reviews Showcase */}
        <TestimonialSection />

        {/* 7. Smokehouse FAQ: Warm Butcher Paper & Stone Linen (#F5F0EB) + Google Schema */}
        <FaqSection />

        {/* 7. Contact & Smokehouse Quote Intake: 2-Column Live-Fire Intake Form (#0E0D0C) */}
        <ContactSection />

        {/* Footer with statutory notices, hub details, and official master circular crest */}
        <Footer />

        {/* Multi-Step Interactive Quote & Booking Modal (For Large Event Packages) */}
        <QuoteModal />

        {/* Slide-Over Smokehouse Order Tray (For Party Pans & Bulk Meats) */}
        <SmokehouseOrderTray />

        {/* Floating Quick Action Trigger for Active Tray */}
        <SmokehouseTrayButton />

        {/* Public Customer PWA Install Prompt Banner */}
        <CustomerPWAInstallPrompt />
      </main>
    </OrderTrayProvider>
  );
}
