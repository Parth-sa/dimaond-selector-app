import { NextRequest, NextResponse } from "next/server";
import { upsertManualDiamondImage } from "@/lib/diamond-storage";

function getPayloadFromQuery(request: NextRequest) {
  return {
    shop: request.nextUrl.searchParams.get("shop") || "ab159-ysv5urnh.myshopify.com",
    diamondId: request.nextUrl.searchParams.get("diamondId") || "",
    imageUrl: request.nextUrl.searchParams.get("imageUrl") || ""
  };
}

function validatePayload(diamondId: string, imageUrl: string) {
  if (!diamondId.trim()) {
    return "diamondId is required.";
  }

  if (!imageUrl.trim()) {
    return "imageUrl is required.";
  }

  return null;
}

export async function GET(request: NextRequest) {
  const { shop, diamondId, imageUrl } = getPayloadFromQuery(request);
  const error = validatePayload(diamondId, imageUrl);

  if (error) {
    return NextResponse.json({ error }, { status: 400 });
  }

  const result = await upsertManualDiamondImage(shop, diamondId.trim(), imageUrl.trim());
  return NextResponse.json({
    ok: true,
    shop,
    diamondId: String(result.diamond.id),
    imageUrl: result.diamond.imageUrl,
    replaced: result.replaced,
    diamond: result.diamond
  });
}

export async function POST(request: NextRequest) {
  const payload = (await request.json()) as {
    shop?: string;
    diamondId?: string;
    imageUrl?: string;
  };

  const shop = payload.shop?.trim() || "ab159-ysv5urnh.myshopify.com";
  const diamondId = payload.diamondId?.trim() || "";
  const imageUrl = payload.imageUrl?.trim() || "";
  const error = validatePayload(diamondId, imageUrl);

  if (error) {
    return NextResponse.json({ error }, { status: 400 });
  }

  const result = await upsertManualDiamondImage(shop, diamondId, imageUrl);
  return NextResponse.json({
    ok: true,
    shop,
    diamondId: String(result.diamond.id),
    imageUrl: result.diamond.imageUrl,
    replaced: result.replaced,
    diamond: result.diamond
  });
}
