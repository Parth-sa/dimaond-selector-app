import { NextRequest, NextResponse } from "next/server";
import { deleteManualDiamond, loadManualDiamondsSync } from "@/lib/diamond-storage";

export async function POST(request: NextRequest) {
  let shopParam = "";
  try {
    const formData = await request.formData();
    const diamondId = formData.get("diamondId")?.toString();
    const url = new URL(request.url);
    const shop = url.searchParams.get("shop") || "ab159-ysv5urnh.myshopify.com";
    shopParam = `&shop=${shop}`;

    if (!diamondId) {
      return NextResponse.redirect(
        new URL(`/apps/diamond-selector/vendors/diamonds?error=Missing%20diamond%20ID${shopParam}`, request.url),
        303
      );
    }

    deleteManualDiamond(shop, diamondId);

    return NextResponse.redirect(
      new URL(`/apps/diamond-selector/vendors/diamonds?success=deleted${shopParam}`, request.url),
      303
    );
  } catch (error) {
    console.error("[diamonds/delete] Error:", error);
    return NextResponse.redirect(
      new URL(`/apps/diamond-selector/vendors/diamonds?error=Failed%20to%20delete%20diamond${shopParam}`, request.url),
      303
    );
  }
}
