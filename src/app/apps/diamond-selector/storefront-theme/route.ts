import { NextRequest, NextResponse } from "next/server";
import { getSelectorThemeSettings } from "@/lib/selector-theme-settings";

export async function GET(request: NextRequest) {
  const shop = request.nextUrl.searchParams.get("shop") || "ab159-ysv5urnh.myshopify.com";
  return NextResponse.json({
    ok: true,
    shop,
    settings: getSelectorThemeSettings(shop)
  });
}
