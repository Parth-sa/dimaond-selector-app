import { randomUUID } from "node:crypto";
import { upsertManualDiamonds } from "@/lib/diamond-storage";
import { buildManualDiamondRecord, parseManualDiamondInput } from "@/lib/manual-diamond";
import { getSelectorSettings } from "@/lib/selector-data";
import { createClientRedirectResponse } from "@/lib/response-pages";

export async function POST(request: Request) {
  const formData = await request.formData();
  const url = new URL(request.url);
  const shop = url.searchParams.get("shop") || "ab159-ysv5urnh.myshopify.com";
  const shopParam = shop ? `&shop=${shop}` : "";

  try {
    const mode = formData.get("mode")?.toString() ?? "manual";
    if (mode !== "manual") {
      throw new Error("Use the spreadsheet import form for sheet uploads.");
    }
    const settings = getSelectorSettings();
    const input = parseManualDiamondInput(formData);
    const slug = input.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const publishedAt = new Date().toISOString();
    const manualDiamond = buildManualDiamondRecord(input, settings, `manual-${slug || randomUUID().slice(0, 8)}`, publishedAt);

    await upsertManualDiamonds(shop, [manualDiamond]);

    return createClientRedirectResponse(`/apps/diamond-selector/vendors/diamonds?success=added${shopParam}`);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to save the diamond entry.";
    return createClientRedirectResponse(
      `/apps/diamond-selector/vendors/diamonds?error=${encodeURIComponent(message)}${shopParam}`
    );
  }
}
