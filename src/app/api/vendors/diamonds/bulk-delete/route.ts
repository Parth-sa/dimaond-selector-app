import { NextRequest, NextResponse } from "next/server";
import { loadManualDiamondsSync, saveManualDiamonds } from "@/lib/diamond-storage";

export async function POST(request: NextRequest) {
  let shopParam = "";
  try {
    const formData = await request.formData();
    const diamondIds = formData.getAll("diamondIds[]") as string[];
    const url = new URL(request.url);
    const shop = url.searchParams.get("shop") || "ab159-ysv5urnh.myshopify.com";
    shopParam = `&shop=${shop}`;

    if (!diamondIds || diamondIds.length === 0) {
      return NextResponse.redirect(
        new URL(`/apps/diamond-selector/vendors/diamonds?error=No%20diamonds%20selected${shopParam}`, request.url),
        303
      );
    }

    const currentDiamonds = loadManualDiamondsSync(shop);
    const filtered = currentDiamonds.filter((d) => !diamondIds.includes(String(d.id)));
    const deletedCount = currentDiamonds.length - filtered.length;

    if (deletedCount > 0) {
      await saveManualDiamonds(shop, filtered);
    }

    return NextResponse.redirect(
      new URL(`/apps/diamond-selector/vendors/diamonds?success=bulk-deleted&count=${deletedCount}${shopParam}`, request.url),
      303
    );
  } catch (error) {
    console.error("[diamonds/bulk-delete] Error:", error);
    return NextResponse.redirect(
      new URL(`/apps/diamond-selector/vendors/diamonds?error=Failed%20to%20delete%20diamonds${shopParam}`, request.url),
      303
    );
  }
}
