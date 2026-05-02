import { NextResponse } from "next/server";
import { loadManualDiamondsSync, saveManualDiamonds } from "@/lib/diamond-storage";

function generateVariantId(): string {
  return '4' + Math.floor(10000000000 + Math.random() * 90000000000).toString();
}

export async function POST(request: Request) {
  console.log("[fix-ids] Starting...");
  
  const shop = "ab159-ysv5urnh.myshopify.com";
  const shopParam = `?shop=${shop}`;

  try {
    const diamonds = loadManualDiamondsSync(shop);
    console.log("[fix-ids] Found diamonds:", diamonds.length);
    
    let fixedCount = 0;

    const updatedDiamonds = diamonds.map((diamond) => {
      if (!diamond.variantId) {
        fixedCount++;
        const newId = generateVariantId();
        console.log("[fix-ids] Adding variantId:", newId, "to diamond:", diamond.id);
        return {
          ...diamond,
          variantId: newId
        };
      }
      return diamond;
    });

    console.log("[fix-ids] Fixed count:", fixedCount);

    if (fixedCount > 0) {
      await saveManualDiamonds(shop, updatedDiamonds);
      console.log("[fix-ids] Saved!");
    }

    const redirectUrl = `/apps/diamond-selector/vendors/diamonds?success=fixed&count=${fixedCount}${shopParam}`;
    console.log("[fix-ids] Redirecting to:", redirectUrl);
    
    return NextResponse.redirect(new URL(redirectUrl, request.url));
  } catch (error) {
    console.error("[fix-ids] Error:", error);
    const message = error instanceof Error ? error.message : "Failed to fix IDs";
    return NextResponse.redirect(
      new URL(`/apps/diamond-selector/vendors/diamonds?error=${encodeURIComponent(message)}${shopParam}`, request.url)
    );
  }
}