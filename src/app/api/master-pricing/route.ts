import { NextRequest, NextResponse } from "next/server";
import { getMasterPricingSettings, saveMasterPricingSettings } from "@/lib/master-pricing-settings";
import type { MasterPricingRule } from "@/lib/types";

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
    settings: getMasterPricingSettings(shop)
  });
}

export async function POST(request: NextRequest) {
  const payload = (await request.json()) as {
    shop?: string;
    rules?: Partial<MasterPricingRule>[];
  };

  const shop = resolveShop(request, payload.shop);
  const settings = await saveMasterPricingSettings(shop, {
    rules: (Array.isArray(payload.rules) ? payload.rules : []) as MasterPricingRule[]
  });

  return NextResponse.json({
    ok: true,
    shop,
    settings
  });
}
