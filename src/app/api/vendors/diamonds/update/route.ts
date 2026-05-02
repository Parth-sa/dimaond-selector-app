import { NextRequest, NextResponse } from "next/server";
import { loadManualDiamondsSync, saveManualDiamonds } from "@/lib/diamond-storage";
import { getSelectorSettings } from "@/lib/selector-data";
import { parseManualDiamondInput } from "@/lib/manual-diamond";

export async function POST(request: NextRequest) {
  let shopParam = "";
  let diamondId = "";
  try {
    const formData = await request.formData();
    diamondId = formData.get("diamondId")?.toString() || "";
    const url = new URL(request.url);
    const shop = url.searchParams.get("shop") || "ab159-ysv5urnh.myshopify.com";
    shopParam = `&shop=${shop}`;

    if (!diamondId) {
      return NextResponse.redirect(
        new URL(`/apps/diamond-selector/vendors/diamonds?error=Missing%20diamond%20ID${shopParam}`, request.url),
        303
      );
    }

    const settings = getSelectorSettings();
    const input = parseManualDiamondInput(formData);
    const diamonds = loadManualDiamondsSync(shop);

    const existingIndex = diamonds.findIndex((d) => String(d.id) === diamondId);

    if (existingIndex === -1) {
      return NextResponse.redirect(
        new URL(`/apps/diamond-selector/vendors/diamonds?error=Diamond%20not%20found${shopParam}`, request.url),
        303
      );
    }

    const existingDiamond = diamonds[existingIndex];

    diamonds[existingIndex] = {
      ...existingDiamond,
      title: input.title,
      vendorRef: input.vendorRef,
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
      cardCaption: input.cardCaption,
      origin: input.origin,
      description: input.description,
      compatibleSettingIds: buildCompatibleSettingIds(input.shape, input.carat, settings)
    };

    await saveManualDiamonds(shop, diamonds);

    return NextResponse.redirect(
      new URL(`/apps/diamond-selector/vendors/diamonds?success=updated${shopParam}`, request.url),
      303
    );
  } catch (error) {
    console.error("[diamonds/update] Error:", error);
    const message = error instanceof Error ? error.message : "Failed to update diamond";
    return NextResponse.redirect(
      new URL(`/apps/diamond-selector/vendors/diamonds/edit?id=${diamondId}&error=${encodeURIComponent(message)}${shopParam}`, request.url),
      303
    );
  }
}

function buildCompatibleSettingIds(shape: string, carat: number, settings: any[]) {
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
