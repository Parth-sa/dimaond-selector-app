import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { loadManualDiamondsSync } from "@/lib/diamond-storage";
import type { DiamondRecord, SettingRecord } from "@/lib/types";

const CSV_PATH = path.join(process.cwd(), "data", "diamond_stock.csv");
const VDB_LAST_SYNC_PATH = path.join(process.cwd(), "data", "manual_diamonds", "vdb-last-sync.json");

const settings: SettingRecord[] = [
  {
    id: "setting-1",
    handle: "solstice-signet",
    title: "Solstice Signet",
    metal: "platinum",
    style: "modern",
    description: "A bold signet ring suited for dramatic gemstones.",
    basePrice: 820,
    published: true,
    allowedDiamondTypes: ["round", "cushion", "princess"],
    minCarat: 0.75,
    maxCarat: 3.5,
    heroTitle: "Center stage ring",
    heroCopy:
      "Sculpted for statement stones, the Solstice Signet pairs with impeccable light performance.",
    summaryPoints: ["Wide gallery molding", "Low-profile secure bezel", "Textured inner band"],
    accentColor: "#e4b065"
  },
  {
    id: "setting-2",
    handle: "aurora-halo",
    title: "Aurora Halo",
    metal: "rose-gold",
    style: "vintage",
    description: "Delicate halo setting with warm rose gold sparkle.",
    basePrice: 640,
    published: true,
    allowedDiamondTypes: ["round", "pear", "oval"],
    minCarat: 0.35,
    maxCarat: 2.3,
    heroTitle: "Crowned brilliance",
    heroCopy:
      "Fine pave and milgrain details complement every angle of the center stone.",
    summaryPoints: ["Double halo", "Hidden pave shoulders", "Tapered band"],
    accentColor: "#d04b3d"
  },
  {
    id: "setting-3",
    handle: "lunar-solitaire",
    title: "Lunar Solitaire",
    metal: "white-gold",
    style: "classic",
    description: "Timeless solitaire ring with floating prongs.",
    basePrice: 520,
    published: true,
    allowedDiamondTypes: ["round", "emerald", "princess"],
    minCarat: 0.5,
    maxCarat: 2.0,
    heroTitle: "Floating brilliance",
    heroCopy: "Minimalist prongs let the center diamond take the spotlight.",
    summaryPoints: ["Tapered profile", "Hand-polished finish", "Comfort fit"],
    accentColor: "#2a4f6f"
  }
];

const fallbackDiamonds: DiamondRecord[] = [
  {
    id: 1,
    sku: "DLV-001",
    vendorRef: "VISTA",
    title: "Luminous Round",
    shape: "round",
    growthType: "natural",
    carat: 1.45,
    color: "D",
    clarity: "VS1",
    certificate: "GIA",
    certificateUrl: "",
    imageUrl: "",
    cut: "Excellent",
    polish: "Excellent",
    symmetry: "Excellent",
    measurements: "7.2 x 7.2 x 4.4 mm",
    tablePercent: 58,
    depthPercent: 61.2,
    fluorescence: "None",
    price: 12350,
    availability: "available",
    publicationState: "published",
    compatibleSettingIds: ["setting-1", "setting-2", "setting-3"],
    accentColor: "#f7edcc",
    cardCaption: "Precision-branded round ideal for halo and solitaire looks",
    origin: "South Africa",
    description: "Exceptional light return with pinpoint facets tuned for brilliance.",
    publishedAt: "2026-04-01T10:25:00.000Z"
  }
];

interface CsvRow {
  [key: string]: string;
}

function parseCsv(content: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let index = 0; index < content.length; index += 1) {
    const character = content[index];
    const nextCharacter = content[index + 1];

    if (inQuotes) {
      if (character === '"') {
        if (nextCharacter === '"') {
          cell += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += character;
      }
      continue;
    }

    if (character === '"') {
      inQuotes = true;
      continue;
    }

    if (character === ",") {
      row.push(cell);
      cell = "";
      continue;
    }

    if (character === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      continue;
    }

    if (character !== "\r") {
      cell += character;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows;
}

function toNumber(value: string | undefined, fallback = 0) {
  if (!value) {
    return fallback;
  }

  const normalized = value.replace(/,/g, "").trim();
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toString(value: string | undefined, fallback = "") {
  return value?.trim() || fallback;
}

function mapShape(rawShape: string | undefined, description: string | undefined): DiamondRecord["shape"] {
  const normalized = `${rawShape ?? ""} ${description ?? ""}`.toLowerCase();

  if (normalized.includes("emerald")) {
    return "emerald";
  }

  if (normalized.includes("princess")) {
    return "princess";
  }

  if (normalized.includes("pear")) {
    return "pear";
  }

  if (normalized.includes("oval")) {
    return "oval";
  }

  if (normalized.includes("cushion")) {
    return "cushion";
  }

  return "round";
}

function mapAccentColor(color: string | undefined) {
  switch ((color ?? "").trim().toUpperCase()) {
    case "D":
      return "#f7edcc";
    case "E":
      return "#f3e8cf";
    case "F":
      return "#f7d5ce";
    case "G":
      return "#d5e1f7";
    case "H":
      return "#f4e1c5";
    case "I":
      return "#e6d7c4";
    case "J":
      return "#d1c1b1";
    default:
      return "#e9dfcf";
  }
}

function mapGrowthType(treatmentA: string | undefined, treatmentB: string | undefined) {
  const normalized = `${treatmentA ?? ""} ${treatmentB ?? ""}`.toLowerCase();

  if (normalized.includes("cvd") || normalized.includes("hpht")) {
    return "lab-grown";
  }

  return "natural";
}

function buildCompatibleSettingIds(shape: DiamondRecord["shape"], carat: number) {
  const compatibleSettings = settings.filter(
    (setting) =>
      setting.allowedDiamondTypes.includes(shape) &&
      carat >= setting.minCarat &&
      carat <= setting.maxCarat
  );

  return compatibleSettings.length > 0 ? compatibleSettings.map((setting) => setting.id) : settings.map((setting) => setting.id);
}

function mapRowToDiamond(row: CsvRow, index: number, publishedAt: string): DiamondRecord {
  const shape = mapShape(row.Shape, row.SHAPEDISCRIPTION);
  const carat = toNumber(row.Cts, 0);
  const reportNo = toString(row.ReportNo, `${index + 1}`);
  const sku = toString(row.MFGID, `CSV-${reportNo}`);
  const price = toNumber(row.PartyValue, toNumber(row.PartyRate, 0) * carat);
  const growthType = mapGrowthType(row["Treatment value"], row.Treatment_value);
  const availability = /available/i.test(toString(row.StnStatus, ""))
    ? "available"
    : "reserved";

  return {
    id: 1000 + Number(reportNo) || Date.now(),
    sku,
    vendorRef: sku,
    title: `${toString(row.SHAPEDISCRIPTION, shape)} ${carat.toFixed(2)} ct`,
    shape,
    growthType,
    carat,
    color: toString(row.Color, "D"),
    clarity: toString(row.Purity, "VS1"),
    certificate: toString(row.Lab, "IGI"),
    certificateUrl: toString(row.CertificateUrl, ""),
    imageUrl: toString(row.ImageUrl, ""),
    cut: toString(row.Cut, "EX"),
    polish: toString(row.Polish, "EX"),
    symmetry: toString(row.Symm, "EX"),
    measurements: toString(row.Measurements, `${toString(row.Length)} x ${toString(row.Width)} mm`),
    tablePercent: toNumber(row.TablePer, 0),
    depthPercent: toNumber(row.DepthPer, 0),
    fluorescence: toString(row.Fls, "None"),
    price,
    availability,
    publicationState: availability === "available" ? "published" : "draft",
    compatibleSettingIds: buildCompatibleSettingIds(shape, carat),
    accentColor: mapAccentColor(row.Color),
    cardCaption: `${toString(row.Cut, "Cut")} cut, ${toString(row.Polish, "polish")} polish, ${toString(row.Symm, "symmetry")}.`,
    origin: toString(row.Country, "Unknown"),
    description: `${toString(row.SHAPEDISCRIPTION, "Diamond")} certified by ${toString(row.Lab, "unknown lab")} (${toString(row.ReportNo, "no report")}).`,
    publishedAt
  };
}

function loadDiamondsFromCsv() {
  if (!existsSync(CSV_PATH)) {
    return fallbackDiamonds;
  }

  try {
    const raw = readFileSync(CSV_PATH, "utf8");
    const rows = parseCsv(raw);

    if (rows.length < 2) {
      return fallbackDiamonds;
    }

    const headers = rows[0];
    const publishedAt = statSync(CSV_PATH).mtime.toISOString();

    const diamonds = rows
      .slice(1)
      .filter((row) => row.length > 0 && row.some((cell) => cell.trim().length > 0))
      .map((row, index) => {
        const record: CsvRow = {};

        headers.forEach((header, headerIndex) => {
          record[header] = row[headerIndex] ?? "";
        });

        return mapRowToDiamond(record, index, publishedAt);
      });

    return diamonds.length > 0 ? diamonds : fallbackDiamonds;
  } catch {
    return fallbackDiamonds;
  }
}

function loadVdbDiamonds(): DiamondRecord[] {
  return [];
}

function triggerBackgroundSync() {
  fetch("/api/sync/vdb", { method: "GET" }).catch(() => {});
}

function loadAllDiamonds(shop?: string) {
  return [
    ...loadDiamondsFromCsv(),
    ...loadManualDiamondsSync(shop || "ab159-ysv5urnh.myshopify.com"),
    ...loadVdbDiamonds()
  ];
}

export function getSelectorSettings() {
  return settings;
}

export function getSettingByHandle(handle?: string): SettingRecord | null {
  if (!handle) {
    return null;
  }

  return settings.find((setting) => setting.handle === handle) ?? null;
}

export function getSelectorDiamonds(shop?: string) {
  return loadAllDiamonds(shop);
}

export function getDiamondById(id: string | number, shop?: string) {
  return loadAllDiamonds(shop).find((diamond) => diamond.id === id || String(diamond.id) === String(id)) ?? null;
}
