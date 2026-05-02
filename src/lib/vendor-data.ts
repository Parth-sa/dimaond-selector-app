import { getSelectorDiamonds } from "@/lib/selector-data";
import type { DiamondRecord, VendorDashboardRecord, VendorRecord } from "@/lib/types";

const vendorDirectory: VendorRecord[] = [
  {
    id: "vendor-aurum",
    slug: "aurum-diamond-house",
    name: "Aurum Diamond House",
    contactName: "Riya Mehta",
    email: "ops@aurumdiamondhouse.com",
    phone: "+91 98765 12001",
    region: "Mumbai, India",
    status: "active",
    specialties: ["Lab-grown rounds", "Fast export sync", "Premium QC"],
    notes: "Primary supplier for high-volume premium rounds."
  },
  {
    id: "vendor-northstar",
    slug: "northstar-gems",
    name: "Northstar Gems",
    contactName: "Daniel Brooks",
    email: "hello@northstargems.com",
    phone: "+1 212 555 0184",
    region: "New York, USA",
    status: "active",
    specialties: ["Classic solitaires", "Private label packs", "Short lead times"],
    notes: "Best fit for curated luxury shortlist inventory."
  },
  {
    id: "vendor-lumen",
    slug: "lumen-cutters",
    name: "Lumen Cutters",
    contactName: "Aisha Khan",
    email: "studio@lumencutters.com",
    phone: "+44 20 5555 0189",
    region: "London, UK",
    status: "pending",
    specialties: ["Fancy shapes", "Editorial releases", "New stone drops"],
    notes: "Pending approval for catalog publishing."
  },
  {
    id: "vendor-atelier",
    slug: "atelier-stoneworks",
    name: "Atelier Stoneworks",
    contactName: "Sophia Laurent",
    email: "vendor@atelierstoneworks.com",
    phone: "+33 1 84 60 12 08",
    region: "Paris, France",
    status: "paused",
    specialties: ["Heirloom stones", "Bespoke cuts", "White-glove fulfillment"],
    notes: "Paused while fulfillment SLA is reviewed."
  }
];

function hashValue(value: string) {
  return value.split("").reduce((total, character) => total + character.charCodeAt(0), 0);
}

function assignVendorIndex(diamond: DiamondRecord) {
  return hashValue(`${diamond.id}:${diamond.sku}:${diamond.vendorRef}`) % vendorDirectory.length;
}

function matchesVendorRef(diamond: DiamondRecord, vendor: VendorRecord) {
  const normalized = diamond.vendorRef.trim().toLowerCase();
  return normalized === vendor.id.toLowerCase() || normalized === vendor.slug.toLowerCase();
}

function resolveVendorIndex(diamond: DiamondRecord) {
  const explicitIndex = vendorDirectory.findIndex((vendor) => matchesVendorRef(diamond, vendor));
  return explicitIndex >= 0 ? explicitIndex : assignVendorIndex(diamond);
}

function countTopShapes(diamonds: DiamondRecord[]) {
  const counts = new Map<string, number>();

  diamonds.forEach((diamond) => {
    counts.set(diamond.shape, (counts.get(diamond.shape) ?? 0) + 1);
  });

  return Array.from(counts.entries())
    .sort((left, right) => right[1] - left[1])
    .slice(0, 3)
    .map(([shape, count]) => `${shape} (${count})`);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(new Date(value));
}

function createVendorSnapshot(
  vendor: VendorRecord,
  diamonds: DiamondRecord[],
  vendorIndex: number
): VendorDashboardRecord {
  const inventory = diamonds.filter((diamond) => resolveVendorIndex(diamond) === vendorIndex);
  const availableDiamonds = inventory.filter((diamond) => diamond.availability === "available");
  const totalValue = inventory.reduce((sum, diamond) => sum + diamond.price, 0);
  const averageCarat = inventory.length > 0 ? inventory.reduce((sum, diamond) => sum + diamond.carat, 0) / inventory.length : 0;
  const featuredDiamonds = inventory.slice(0, 4);
  const mostRecentDiamond = inventory
    .slice()
    .sort((left, right) => new Date(right.publishedAt).getTime() - new Date(left.publishedAt).getTime())[0];

  return {
    ...vendor,
    inventoryCount: inventory.length,
    availableCount: availableDiamonds.length,
    averageCarat,
    totalValue,
    lastSyncAt: mostRecentDiamond ? formatDate(mostRecentDiamond.publishedAt) : "Not synced",
    topShapes: countTopShapes(inventory),
    featuredDiamonds
  };
}

export function getVendorDashboardData(selectedSlug?: string) {
  const diamonds = getSelectorDiamonds();
  const vendors = vendorDirectory.map((vendor, index) => createVendorSnapshot(vendor, diamonds, index));
  const selectedVendor =
    vendors.find((vendor) => vendor.slug === selectedSlug) ?? vendors[0] ?? null;

  const totalInventory = vendors.reduce((sum, vendor) => sum + vendor.inventoryCount, 0);
  const totalValue = vendors.reduce((sum, vendor) => sum + vendor.totalValue, 0);
  const activeVendors = vendors.filter((vendor) => vendor.status === "active").length;

  return {
    vendors,
    selectedVendor,
    metrics: {
      totalVendors: vendors.length,
      activeVendors,
      totalInventory,
      totalValue
    }
  };
}
