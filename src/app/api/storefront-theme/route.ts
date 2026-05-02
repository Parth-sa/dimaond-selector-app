import { NextRequest, NextResponse } from "next/server";
import { getSelectorThemeSettings, saveSelectorThemeSettings } from "@/lib/selector-theme-settings";

function resolveShop(request: NextRequest, bodyShop?: unknown) {
  const queryShop = request.nextUrl.searchParams.get("shop");
  if (typeof bodyShop === "string" && bodyShop.trim()) {
    return bodyShop.trim();
  }

  if (queryShop && queryShop.trim()) {
    return queryShop.trim();
  }

  return "ab159-ysv5urnh.myshopify.com";
}

export async function GET(request: NextRequest) {
  const shop = resolveShop(request);
  return NextResponse.json({
    shop,
    settings: getSelectorThemeSettings(shop)
  });
}

export async function POST(request: NextRequest) {
  const payload = (await request.json()) as {
    shop?: string;
    fontFamily?: string;
    fontUrl?: string;
    fontSizeScale?: number;
    textColor?: string;
    headingSizeScale?: number;
    bodySizeScale?: number;
    buttonSizeScale?: number;
    headingColor?: string;
    bodyColor?: string;
    buttonTextColor?: string;
    detailsButtonColor?: string;
    viewDetailsButtonColor?: string;
    hideDetailsButtonColor?: string;
  };

  const shop = resolveShop(request, payload.shop);
  const settings = await saveSelectorThemeSettings(shop, {
    fontFamily: payload.fontFamily,
    fontUrl: payload.fontUrl,
    fontSizeScale: payload.fontSizeScale,
    textColor: payload.textColor,
    headingSizeScale: payload.headingSizeScale,
    bodySizeScale: payload.bodySizeScale,
    buttonSizeScale: payload.buttonSizeScale,
    headingColor: payload.headingColor,
    bodyColor: payload.bodyColor,
    buttonTextColor: payload.buttonTextColor,
    detailsButtonColor: payload.detailsButtonColor,
    viewDetailsButtonColor: payload.viewDetailsButtonColor,
    hideDetailsButtonColor: payload.hideDetailsButtonColor
  });

  return NextResponse.json({
    ok: true,
    shop,
    settings
  });
}
