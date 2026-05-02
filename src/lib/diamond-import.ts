import type { SettingRecord, DiamondRecord, DiamondType, DiamondAvailability } from "@/lib/types";

export interface SpreadsheetRow {
  [key: string]: string;
}

export interface ManualDiamondInput {
  title: string;
  vendorRef: string;
  shape: DiamondType;
  growthType: "natural" | "lab-grown";
  carat: number;
  color: string;
  clarity: string;
  certificate: string;
  certificateUrl: string;
  imageUrl: string;
  cut: string;
  polish: string;
  symmetry: string;
  measurements: string;
  tablePercent: number;
  depthPercent: number;
  fluorescence: string;
  price: number;
  availability: DiamondAvailability;
  cardCaption: string;
  origin: string;
  description: string;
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

function mapShape(rawShape: string | undefined, description: string | undefined): DiamondType {
  const normalized = `${rawShape ?? ""} ${description ?? ""}`.toLowerCase();

  if (normalized.includes("emerald")) return "emerald";
  if (normalized.includes("princess")) return "princess";
  if (normalized.includes("pear")) return "pear";
  if (normalized.includes("oval")) return "oval";
  if (normalized.includes("cushion")) return "cushion";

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

function buildCompatibleSettingIds(shape: DiamondType, carat: number, settings: SettingRecord[]) {
  const compatibleSettings = settings.filter(
    (setting) =>
      setting.allowedDiamondTypes.includes(shape) &&
      carat >= setting.minCarat &&
      carat <= setting.maxCarat
  );

  return compatibleSettings.length > 0
    ? compatibleSettings.map((setting) => setting.id)
    : settings.map((setting) => setting.id);
}

export function buildManualDiamondRecord(
  input: ManualDiamondInput,
  settings: SettingRecord[],
  id: string,
  publishedAt: string
): DiamondRecord {
  const numId = Number(id) || Date.now();
  return {
    id: numId,
    sku: `MANUAL-${id}`,
    vendorRef: input.vendorRef,
    title: input.title,
    shape: input.shape,
    growthType: input.growthType,
    carat: input.carat,
    color: input.color,
    clarity: input.clarity,
    certificate: input.certificate,
    certificateUrl: input.certificateUrl,
    imageUrl: input.imageUrl,
    cut: input.cut,
    polish: input.polish,
    symmetry: input.symmetry,
    measurements: input.measurements,
    tablePercent: input.tablePercent,
    depthPercent: input.depthPercent,
    fluorescence: input.fluorescence,
    price: input.price,
    availability: input.availability,
    publicationState: "published",
    compatibleSettingIds: buildCompatibleSettingIds(input.shape, input.carat, settings),
    accentColor: mapAccentColor(input.color),
    cardCaption: input.cardCaption,
    origin: input.origin,
    description: input.description,
    publishedAt
  };
}

export function parseManualDiamondInput(formData: FormData): ManualDiamondInput {
  const title = toString(formData.get("title")?.toString(), "").trim();
  const vendorRef = toString(formData.get("vendorRef")?.toString(), "manual-vendor");
  const shape = normalizeShape(formData.get("shape")?.toString(), formData.get("title")?.toString());
  const growthType =
    formData.get("growthType")?.toString() === "natural" ? "natural" : "lab-grown";
  const carat = toNumber(formData.get("carat")?.toString(), 0);
  const color = toString(formData.get("color")?.toString(), "D");
  const clarity = toString(formData.get("clarity")?.toString(), "VS1");
  const certificate = toString(formData.get("certificate")?.toString(), "GIA");
  const certificateUrl = "";
  const imageUrl = "";
  const cut = toString(formData.get("cut")?.toString(), "EX");
  const polish = toString(formData.get("polish")?.toString(), "EX");
  const symmetry = toString(formData.get("symmetry")?.toString(), "EX");
  const measurements = "";
  const tablePercent = 0;
  const depthPercent = 0;
  const fluorescence = "None";
  const price = toNumber(formData.get("price")?.toString(), 0);
  const availability =
    formData.get("availability")?.toString() === "sold"
      ? "sold"
      : formData.get("availability")?.toString() === "reserved"
        ? "reserved"
        : "available";
  const cardCaption = `${cut} cut, ${polish} ${polish}, ${symmetry} symmetry`;
  const origin = "";
  const description = `${shape} ${carat.toFixed(2)}ct diamond certified by ${certificate}`;

  if (!title) {
    throw new Error("Diamond title is required.");
  }

  if (!Number.isFinite(carat) || carat <= 0) {
    throw new Error("Carat must be greater than zero.");
  }

  if (!Number.isFinite(price) || price < 0) {
    throw new Error("Price must be a valid number.");
  }

  return {
    title,
    vendorRef,
    shape,
    growthType,
    carat,
    color,
    clarity,
    certificate,
    certificateUrl,
    imageUrl,
    cut,
    polish,
    symmetry,
    measurements,
    tablePercent,
    depthPercent,
    fluorescence,
    price,
    availability,
    cardCaption,
    origin,
    description
  };
}

function normalizeShape(rawShape: string | undefined, title: string | undefined): DiamondType {
  const normalized = `${rawShape ?? ""} ${title ?? ""}`.toLowerCase();
  if (normalized.includes("emerald")) return "emerald";
  if (normalized.includes("princess")) return "princess";
  if (normalized.includes("pear")) return "pear";
  if (normalized.includes("oval")) return "oval";
  if (normalized.includes("cushion")) return "cushion";
  return "round";
}

export async function parseUploadedDiamondRows(file: File): Promise<SpreadsheetRow[]> {
  const filename = file.name.toLowerCase();

  if (filename.endsWith(".csv")) {
    const content = await file.text();
    const rows = parseCsv(content);

    if (rows.length < 2) {
      return [];
    }

    const headers = rows[0];

    return rows
      .slice(1)
      .filter((row) => row.length > 0 && row.some((cell) => cell.trim().length > 0))
      .map((row) => {
        const record: SpreadsheetRow = {};

        headers.forEach((header, index) => {
          record[header] = row[index] ?? "";
        });

        return record;
      });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const XLSX = await import("xlsx");
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const firstSheet = workbook.SheetNames[0];

  if (!firstSheet) {
    return [];
  }

  const sheet = workbook.Sheets[firstSheet];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: "" }) as SpreadsheetRow[];
  return rows;
}

export function buildImportedDiamondRecord(
  row: SpreadsheetRow,
  index: number,
  publishedAt: string,
  settings: SettingRecord[],
  vendorRefFallback: string
): DiamondRecord {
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
    id: Date.now() + index,
    sku,
    vendorRef: toString(row.vendorRef, vendorRefFallback),
    title: `${shape} ${carat.toFixed(2)} ct ${toString(row.Color, "D")} ${toString(row.Purity, "VS1")}`,
    shape,
    growthType,
    carat,
    color: toString(row.Color, "D"),
    clarity: toString(row.Purity, "VS1"),
    certificate: toString(row.Lab, "GIA"),
    certificateUrl: toString(row.CertificateUrl, ""),
    imageUrl: toString(row.ImageUrl, ""),
    cut: toString(row.Cut, "EX"),
    polish: toString(row.Polish, "EX"),
    symmetry: toString(row.Symm, "EX"),
    measurements: "",
    tablePercent: 0,
    depthPercent: 0,
    fluorescence: "None",
    price,
    availability,
    publicationState: availability === "available" ? "published" : "draft",
    compatibleSettingIds: buildCompatibleSettingIds(shape, carat, settings),
    accentColor: "",
    cardCaption: "",
    origin: "",
    description: `${shape} ${carat.toFixed(2)}ct diamond certified by ${toString(row.Lab, "GIA")}`,
    publishedAt,
    variantId: undefined
  };
}
