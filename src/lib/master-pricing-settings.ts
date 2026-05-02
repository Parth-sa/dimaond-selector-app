import { existsSync, readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { DiamondRecord, MasterPricingRule, MasterPricingSettings } from "@/lib/types";

const SETTINGS_DIR = path.join(process.cwd(), "data", "master-pricing-settings");

const DEFAULT_MASTER_PRICING_SETTINGS: MasterPricingSettings = {
  rules: []
};

function getSettingsPath(shop: string) {
  const safeShop = shop.replace(/[^a-z0-9.-]/gi, "_").toLowerCase();
  return path.join(SETTINGS_DIR, `${safeShop}.json`);
}

function normalizeRule(input: Partial<MasterPricingRule> | null | undefined, index: number): MasterPricingRule | null {
  const markupPercent = Number(input?.markupPercent);
  const minCarat = Number(input?.minCarat);
  const maxCarat = Number(input?.maxCarat);
  const minPrice = Number(input?.minPrice);
  const maxPrice = Number(input?.maxPrice);

  if (!Number.isFinite(markupPercent)) {
    return null;
  }

  const hasValidCaratRange = Number.isFinite(minCarat) && Number.isFinite(maxCarat) && minCarat <= maxCarat;
  const hasValidPriceRange = Number.isFinite(minPrice) && Number.isFinite(maxPrice) && minPrice <= maxPrice;

  if (!hasValidCaratRange && !hasValidPriceRange) {
    return null;
  }

  return {
    id: typeof input?.id === "string" && input.id.trim() ? input.id.trim() : `rule-${index + 1}`,
    minCarat: hasValidCaratRange ? Math.max(0, minCarat) : undefined,
    maxCarat: hasValidCaratRange ? Math.max(0, maxCarat) : undefined,
    minPrice: hasValidPriceRange ? Math.max(0, minPrice) : undefined,
    maxPrice: hasValidPriceRange ? Math.max(0, maxPrice) : undefined,
    markupPercent: Math.max(0, markupPercent),
    enabled: input?.enabled !== false
  };
}

function normalizeSettings(input: Partial<MasterPricingSettings> | null | undefined): MasterPricingSettings {
  const rawRules = Array.isArray(input?.rules) ? input.rules : [];
  const rules = rawRules
    .map((rule, index) => normalizeRule(rule, index))
    .filter((rule): rule is MasterPricingRule => Boolean(rule))
    .sort((left, right) => {
      const leftKey = left.minCarat ?? left.minPrice ?? 0;
      const rightKey = right.minCarat ?? right.minPrice ?? 0;
      return leftKey - rightKey;
    });

  return { rules };
}

export function getMasterPricingSettings(shop: string): MasterPricingSettings {
  try {
    const filePath = getSettingsPath(shop);
    if (!existsSync(filePath)) {
      return DEFAULT_MASTER_PRICING_SETTINGS;
    }

    const raw = readFileSync(filePath, "utf8");
    return normalizeSettings(JSON.parse(raw) as Partial<MasterPricingSettings>);
  } catch {
    return DEFAULT_MASTER_PRICING_SETTINGS;
  }
}

export async function saveMasterPricingSettings(shop: string, settings: Partial<MasterPricingSettings>) {
  const filePath = getSettingsPath(shop);
  await mkdir(path.dirname(filePath), { recursive: true });
  const nextSettings = normalizeSettings(settings);
  await writeFile(filePath, JSON.stringify(nextSettings, null, 2), "utf8");
  return nextSettings;
}

export function getMatchingMasterPricingRule(shop: string, diamond: Pick<DiamondRecord, "price" | "carat">) {
  const settings = getMasterPricingSettings(shop);
  // Prefer price-based rules if they exist and match; otherwise fall back to carat-based rules
  const priceMatch = settings.rules.find((rule) => {
    if (!rule.enabled) return false;
    if (typeof rule.minPrice === "number" && typeof rule.maxPrice === "number") {
      return diamond.price >= rule.minPrice && diamond.price <= rule.maxPrice;
    }
    return false;
  });

  if (priceMatch) return priceMatch;

  const caratMatch = settings.rules.find((rule) => {
    if (!rule.enabled) return false;
    if (typeof rule.minCarat === "number" && typeof rule.maxCarat === "number") {
      return diamond.carat >= rule.minCarat && diamond.carat <= rule.maxCarat;
    }
    return false;
  });

  return caratMatch ?? null;
}

export function applyMasterPricing(shop: string, diamond: Pick<DiamondRecord, "price" | "carat">) {
  const rule = getMatchingMasterPricingRule(shop, diamond);
  if (!rule) {
    return {
      originalDiamondPrice: diamond.price,
      adjustedDiamondPrice: diamond.price,
      markupAmount: 0,
      markupPercent: 0,
      appliedRule: null
    };
  }

  const markupAmount = diamond.price * (rule.markupPercent / 100);
  const adjustedDiamondPrice = diamond.price + markupAmount;

  return {
    originalDiamondPrice: diamond.price,
    adjustedDiamondPrice,
    markupAmount,
    markupPercent: rule.markupPercent,
    appliedRule: rule
  };
}
