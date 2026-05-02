import { NextResponse } from "next/server";
import { loadManualDiamondsSync } from "@/lib/diamond-storage";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const LEGACY_VARIANT_MAP: Record<string, string> = {
  "166241209": "416228383848",
  "166241210": "432959699807",
  "166241213": "439362356808",
  "166241215": "494422463151",
  "166241216": "482800135399",
  "166241218": "464804897063",
  "166241269": "470055850666",
  "166241289": "448704129869",
  "166241291": "467045933728",
  "166241293": "425912986890",
  "166241295": "485638877271",
  "166241300": "445806628007",
  "166241305": "429219138207",
  "166241311": "459346979673",
  "166241317": "464633648610",
  "166241323": "413502955535",
  "166241329": "410049412438",
  "166241339": "430641059644",
  "166241348": "480184633615",
  "166241352": "455573912124",
  "166241357": "462739426270",
  "166241365": "414396570866",
  "166241372": "430523411817",
  "166241381": "465926060646",
  "48280839454969": "48310125232377",
  "48280839553273": "48310128574713",
  "48280839520505": "48310129131769"
};

function readJsonFile<T>(filePath: string): T | null {
  if (!existsSync(filePath)) {
    return null;
  }

  const raw = readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
  return JSON.parse(raw) as T;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const shop = url.searchParams.get("shop") || "ab159-ysv5urnh.myshopify.com";

  try {
    const diamonds = loadManualDiamondsSync(shop);
    const variantMap: Record<string, string> = { ...LEGACY_VARIANT_MAP };
    
    // Build SKU -> shopifyVariantId mapping from file
    const skuToVariantMap: Record<string, string> = {};
    const mappingPath = path.join(process.cwd(), "data", "manual_diamonds", "shopify-variant-mapping.json");
    const mappingData = readJsonFile<Array<{
        sku: string;
        diamondId: string;
        shopifyVariantId: string;
      }>>(mappingPath);

    if (mappingData) {
      for (const mapping of mappingData) {
        if (mapping.shopifyVariantId) {
          // Map: "manual-round" -> 48310124970233
          skuToVariantMap[mapping.diamondId] = mapping.shopifyVariantId;
          // Map: "MANUAL-manual-round" -> 48310124970233
          skuToVariantMap[mapping.sku] = mapping.shopifyVariantId;
        }
      }
    }
    
    // Map each diamond by ID
    for (const diamond of diamonds) {
      if (diamond.id && diamond.sku) {
        const skuKey = diamond.sku.replace("MANUAL-", "");
        const directVariantId =
          typeof diamond.variantId === "string" && diamond.variantId.trim().length > 0
            ? diamond.variantId.trim()
            : "";
        const mappedVariantId =
          skuToVariantMap[String(diamond.id)] ||
          skuToVariantMap[diamond.sku] ||
          skuToVariantMap[skuKey] ||
          "";
        const shopifyVariantId =
          directVariantId ||
          mappedVariantId ||
          LEGACY_VARIANT_MAP[String(diamond.id)] ||
          "";
        
        if (shopifyVariantId) {
          variantMap[String(diamond.id)] = shopifyVariantId;
        }
      }
    }

    return NextResponse.json(variantMap);
  } catch (error) {
    console.error("[Diamond variants API] Error:", error);
    return NextResponse.json({ error: "Failed to load variants" }, { status: 500 });
  }
}
