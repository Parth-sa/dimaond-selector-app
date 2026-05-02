import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const VDB_API_URL = process.env.VDB_API_URL || "http://apiservices.vdbapp.com/v2/diamonds";
const TOKEN = process.env.VDB_TOKEN;
const API_KEY = process.env.VDB_API_KEY;

const SHOP_FILE = path.join(process.cwd(), "data", "manual_diamonds", "ab159-ysv5urnh.myshopify.com.json");
const LAST_SYNC_FILE = path.join(process.cwd(), "data", "manual_diamonds", "vdb-last-sync.json");

const SYNC_INTERVAL = 24 * 60 * 60 * 1000;

interface DiamondRecord {
  id: number;
  sku: string;
  vendorRef: string;
  title: string;
  shape: string;
  growthType: string;
  carat: number;
  color: string;
  clarity: string;
  certificate: string;
  certificateUrl: string;
  cut: string;
  polish: string;
  symmetry: string;
  measurements: string;
  tablePercent: number;
  depthPercent: number;
  fluorescence: string;
  price: number;
  availability: string;
  publicationState: string;
  compatibleSettingIds: string[];
  origin: string;
  description: string;
  imageUrl: string;
  publishedAt: string;
}

function transformDiamond(diamond: Record<string, unknown>): DiamondRecord {
  return {
    id: Number(diamond.id),
    sku: (diamond.stock_num as string) || `VDB-${diamond.id}`,
    vendorRef: "VDB",
    title: `${diamond.shape} ${diamond.size}ct ${diamond.color} ${diamond.clarity}`,
    shape: ((diamond.shape as string) || "").toLowerCase(),
    growthType: "natural",
    carat: parseFloat(String(diamond.size)) || 0,
    color: (diamond.color as string) || "",
    clarity: (diamond.clarity as string) || "",
    certificate: (diamond.lab as string) || "",
    certificateUrl: (diamond.cert_url as string) || "",
    cut: (diamond.cut as string) || "",
    polish: (diamond.polish as string) || "",
    symmetry: (diamond.symmetry as string) || "",
    measurements: `${diamond.meas_length}x${diamond.meas_width}x${diamond.meas_depth}`,
    tablePercent: parseFloat(String(diamond.table_percent)) || 0,
    depthPercent: parseFloat(String(diamond.depth_percent)) || 0,
    fluorescence: (diamond.fluor_intensity as string) || "None",
    price: parseFloat(String(diamond.total_sales_price)) || 0,
    availability: diamond.available ? "available" : "unavailable",
    publicationState: "published",
    compatibleSettingIds: ["setting-1", "setting-2", "setting-3"],
    origin: (diamond.country as string) || "Unknown",
    description: `${diamond.shape} ${diamond.size}ct ${diamond.color} ${diamond.clarity} - ${diamond.cut} cut - ${diamond.lab} certified`,
    imageUrl: (diamond.image_url as string) || "",
    publishedAt: new Date().toISOString(),
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const force = searchParams.get("force") === "true";

  if (!TOKEN || !API_KEY) {
    return NextResponse.json(
      { error: "VDB_TOKEN and VDB_API_KEY environment variables are required" },
      { status: 500 }
    );
  }

  try {
    const lastSync = getLastSync();
    const shouldSync = !lastSync || Date.now() - new Date(lastSync).getTime() > SYNC_INTERVAL;

    if (!force && !shouldSync) {
      return NextResponse.json({
        status: "ok",
        message: "Using cached data",
        lastSync,
        source: "cache",
      });
    }

    const diamonds = await fetchDiamonds();
    const transformedDiamonds = diamonds.map(transformDiamond);

    // Load existing diamonds from shop file
    let existingDiamonds: Record<string, unknown>[] = [];
    if (fs.existsSync(SHOP_FILE)) {
      existingDiamonds = JSON.parse(fs.readFileSync(SHOP_FILE, "utf8"));
    }

    // Remove existing VDB diamonds (by vendorRef or legacy id prefix)
    existingDiamonds = existingDiamonds.filter(d => 
      d.vendorRef !== "VDB" && !String(d.id).startsWith("vdb-")
    );

    // Add new VDB diamonds
    const allDiamonds = [...existingDiamonds, ...transformedDiamonds];

    const dir = path.dirname(SHOP_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(SHOP_FILE, JSON.stringify(allDiamonds, null, 2));
    fs.writeFileSync(
      LAST_SYNC_FILE,
      JSON.stringify({
        lastSync: new Date().toISOString(),
        count: transformedDiamonds.length,
      })
    );

    return NextResponse.json({
      status: "success",
      message: `Synced ${transformedDiamonds.length} diamonds`,
      lastSync: new Date().toISOString(),
      count: transformedDiamonds.length,
      source: "api",
    });
  } catch (error) {
    console.error("VDB Sync error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Sync failed" },
      { status: 500 }
    );
  }
}

function getLastSync(): string | null {
  try {
    if (fs.existsSync(LAST_SYNC_FILE)) {
      const data = JSON.parse(fs.readFileSync(LAST_SYNC_FILE, "utf8"));
      return data.lastSync;
    }
  } catch {
    return null;
  }
  return null;
}

async function fetchDiamonds(): Promise<Record<string, unknown>[]> {
  const allDiamonds: Record<string, unknown>[] = [];
  let page = 1;
  const perPage = 500;

  while (true) {
    const url = `${VDB_API_URL}?type=Diamond&markup_mode=true&size_from=0.1&size_to=10&page=${page}&per_page=${perPage}`;
    console.log(`Fetching page ${page}...`);

    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Token token=${TOKEN}, api_key=${API_KEY}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();

    if (data.response?.header?.status === 401) {
      throw new Error("Unauthorized - Invalid credentials");
    }

    const diamonds = data.response?.body?.diamonds || data.diamonds || data.data || [];
    if (diamonds.length === 0) break;

    allDiamonds.push(...diamonds);
    if (diamonds.length < perPage) break;
    page++;
  }

  console.log(`Fetched ${allDiamonds.length} total diamonds`);
  return allDiamonds;
}
