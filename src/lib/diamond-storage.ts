import { existsSync, readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { DiamondRecord } from "@/lib/types";

const DIAMONDS_DIR = path.join(process.cwd(), "data", "manual_diamonds");

/**
 * Returns the file path for a specific shop's diamonds.
 * Each shop gets its own file: data/manual_diamonds/{shop_domain}.json
 */
function getShopFilePath(shop: string) {
  const safeShop = shop.replace(/[^a-z0-9.-]/gi, "_").toLowerCase();
  return path.join(DIAMONDS_DIR, `${safeShop}.json`);
}

async function ensureShopDirectory(shop: string) {
  const filePath = getShopFilePath(shop);
  await mkdir(path.dirname(filePath), { recursive: true });
}

/**
 * Load diamonds for a specific shop.
 */
export function loadManualDiamondsSync(shop: string): DiamondRecord[] {
  try {
    const filePath = getShopFilePath(shop);
    if (!existsSync(filePath)) {
      return [];
    }

    const raw = readFileSync(filePath, "utf8");
    const payload = JSON.parse(raw) as DiamondRecord[];

    if (!Array.isArray(payload)) {
      return [];
    }

    return payload.filter((diamond) => diamond && typeof diamond.id === "number");
  } catch {
    return [];
  }
}

export async function loadManualDiamonds(shop: string): Promise<DiamondRecord[]> {
  return loadManualDiamondsSync(shop);
}

/**
 * Save diamonds for a specific shop.
 */
export async function saveManualDiamonds(shop: string, diamonds: DiamondRecord[]) {
  await ensureShopDirectory(shop);
  const filePath = getShopFilePath(shop);
  await writeFile(filePath, JSON.stringify(diamonds, null, 2), "utf8");
}

/**
 * Upsert diamonds for a specific shop.
 */
export async function upsertManualDiamonds(shop: string, nextDiamonds: DiamondRecord[]) {
  const currentDiamonds = loadManualDiamondsSync(shop);
  const diamondById = new Map<string | number, DiamondRecord>();

  currentDiamonds.forEach((diamond) => {
    diamondById.set(diamond.id, diamond);
  });

  nextDiamonds.forEach((diamond) => {
    diamondById.set(diamond.id, diamond);
  });

  await saveManualDiamonds(shop, Array.from(diamondById.values()));
}

export async function upsertManualDiamondImage(
  shop: string,
  diamondId: string,
  imageUrl: string
) {
  const diamonds = loadManualDiamondsSync(shop);
  const existingIndex = diamonds.findIndex((diamond) => String(diamond.id) === diamondId);

  if (existingIndex >= 0) {
    diamonds[existingIndex] = {
      ...diamonds[existingIndex],
      imageUrl
    };
    await saveManualDiamonds(shop, diamonds);
    return {
      replaced: true,
      diamond: diamonds[existingIndex]
    };
  }

  const newDiamond: DiamondRecord = {
    id: Number(diamondId) || Date.now(),
    sku: `MANUAL-${diamondId}`,
    vendorRef: "manual-vendor",
    title: diamondId,
    shape: "round",
    growthType: "lab-grown",
    carat: 1,
    color: "D",
    clarity: "VS1",
    certificate: "IGI",
    certificateUrl: "",
    imageUrl,
    cut: "EX",
    polish: "EX",
    symmetry: "EX",
    measurements: "1.00 ct",
    tablePercent: 0,
    depthPercent: 0,
    fluorescence: "None",
    price: 0,
    availability: "available",
    publicationState: "published",
    compatibleSettingIds: [],
    accentColor: "#f7edcc",
    cardCaption: "Image placeholder record",
    origin: "Unknown",
    description: `${diamondId} image placeholder record.`,
    publishedAt: new Date().toISOString(),
    variantId: undefined
  };

  diamonds.push(newDiamond);
  await saveManualDiamonds(shop, diamonds);

  return {
    replaced: false,
    diamond: newDiamond
  };
}

/**
 * Delete a diamond for a specific shop.
 */
export function deleteManualDiamond(shop: string, diamondId: string | number) {
  const currentDiamonds = loadManualDiamondsSync(shop);
  const filtered = currentDiamonds.filter((d) => d.id !== diamondId && String(d.id) !== String(diamondId));

  if (filtered.length !== currentDiamonds.length) {
    saveManualDiamonds(shop, filtered);
  }
}

/**
 * Get list of all shops that have diamonds.
 */
export function getShopsWithDiamonds(): string[] {
  try {
    if (!existsSync(DIAMONDS_DIR)) {
      return [];
    }

    const files = require("fs").readdirSync(DIAMONDS_DIR);
    return files
      .filter((f: string) => f.endsWith(".json"))
      .map((f: string) => f.replace(".json", "").replace(/_/g, "-"));
  } catch {
    return [];
  }
}
