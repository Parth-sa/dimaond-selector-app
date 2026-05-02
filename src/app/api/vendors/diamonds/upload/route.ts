import { upsertManualDiamonds } from "@/lib/diamond-storage";
import { buildImportedDiamondRecord, parseUploadedDiamondRows } from "@/lib/diamond-import";
import { getSelectorSettings } from "@/lib/selector-data";
import { createClientRedirectResponse } from "@/lib/response-pages";

export async function POST(request: Request) {
  const formData = await request.formData();
  const url = new URL(request.url);
  const shop = url.searchParams.get("shop") || "ab159-ysv5urnh.myshopify.com";
  const shopParam = shop ? `&shop=${shop}` : "";

  try {
    const file = formData.get("sheet");
    if (!(file instanceof File)) {
      throw new Error("Please choose a CSV or XLSX file to import.");
    }

    const vendorRefFallback = formData.get("vendorRef")?.toString() ?? "manual-vendor";
    const settings = getSelectorSettings();
    const rows = await parseUploadedDiamondRows(file);
    const publishedAt = new Date().toISOString();
    const importedDiamonds = rows.map((row, index) =>
      buildImportedDiamondRecord(row, index, publishedAt, settings, vendorRefFallback)
    );

    if (importedDiamonds.length === 0) {
      throw new Error("The uploaded sheet did not contain any usable rows.");
    }

    await upsertManualDiamonds(shop, importedDiamonds);

    return createClientRedirectResponse(
      `/apps/diamond-selector/vendors/diamonds?success=imported&count=${importedDiamonds.length}${shopParam}`
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to import the diamond sheet.";
    return createClientRedirectResponse(
      `/apps/diamond-selector/vendors/diamonds?error=${encodeURIComponent(message)}${shopParam}`
    );
  }
}
