"use client";

import { useEffect, useState } from "react";
import {
  PER_PERSON_PACKAGES,
  TURNKEY_BUNDLES,
  PerPersonPackage,
  TurnkeyPartyBundle,
} from "@/data/catering-packages";

interface RemotePackageOverride {
  id: string;
  name?: string;
  pricePerPerson?: number;
  minimumGuests?: number;
  tagline?: string;
}

interface RemotePartyPanOverride {
  id: string;
  name?: string;
  price?: number;
  serves?: string;
}

interface PriceConfigPayload {
  packages?: RemotePackageOverride[];
  partyPans?: RemotePartyPanOverride[];
}

function mergePackages(
  base: PerPersonPackage[],
  overrides?: RemotePackageOverride[]
): PerPersonPackage[] {
  if (!Array.isArray(overrides) || overrides.length === 0) return base;
  const byId = new Map(overrides.map((o) => [o.id, o]));
  return base.map((pkg) => {
    const ov = byId.get(pkg.id);
    if (!ov) return pkg;
    const price = Number(ov.pricePerPerson);
    const minGuests = Number(ov.minimumGuests);
    return {
      ...pkg,
      name: ov.name?.trim() || pkg.name,
      pricePerPerson: Number.isFinite(price) && price > 0 ? price : pkg.pricePerPerson,
      minimumGuests: Number.isFinite(minGuests) && minGuests > 0 ? minGuests : pkg.minimumGuests,
      tagline: ov.tagline?.trim() || pkg.tagline,
    };
  });
}

function mergeBundles(
  base: TurnkeyPartyBundle[],
  overrides?: RemotePartyPanOverride[]
): TurnkeyPartyBundle[] {
  if (!Array.isArray(overrides) || overrides.length === 0) return base;
  const byId = new Map(overrides.map((o) => [o.id, o]));
  return base.map((bundle) => {
    const ov = byId.get(bundle.id);
    if (!ov) return bundle;
    const price = Number(ov.price);
    return {
      ...bundle,
      name: ov.name?.trim() || bundle.name,
      price: Number.isFinite(price) && price > 0 ? price : bundle.price,
      serves: ov.serves?.trim() || bundle.serves,
    };
  });
}

export function useLiveCateringPricing() {
  const [packages, setPackages] = useState<PerPersonPackage[]>(PER_PERSON_PACKAGES);
  const [bundles, setBundles] = useState<TurnkeyPartyBundle[]>(TURNKEY_BUNDLES);

  useEffect(() => {
    const applyConfig = (cfg: PriceConfigPayload | null | undefined) => {
      if (!cfg) return;
      if (Array.isArray(cfg.packages)) {
        setPackages(mergePackages(PER_PERSON_PACKAGES, cfg.packages));
      }
      if (Array.isArray(cfg.partyPans)) {
        setBundles(mergeBundles(TURNKEY_BUNDLES, cfg.partyPans));
      }
    };

    try {
      const localRaw = localStorage.getItem("ats_price_config");
      if (localRaw) applyConfig(JSON.parse(localRaw));
    } catch {}

    fetch("/api/menu-config")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.success && data.priceConfig) {
          applyConfig(data.priceConfig);
        }
      })
      .catch(() => {});
  }, []);

  return { packages, bundles };
}
