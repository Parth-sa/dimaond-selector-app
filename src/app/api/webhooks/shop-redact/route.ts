import { NextResponse } from "next/server";
import { normalizeShopDomain } from "@/lib/shopify/config";
import { verifyWebhookHmac } from "@/lib/shopify/hmac";
import { deleteInstallation } from "@/lib/shopify/installations";

/**
 * GDPR Compliance: Shop data redaction webhook
 * Shopify calls this when a merchant requests data deletion
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  const hmac = request.headers.get("x-shopify-hmac-sha256");

  if (!verifyWebhookHmac(rawBody, hmac)) {
    return NextResponse.json({ error: "Webhook HMAC validation failed." }, { status: 401 });
  }

  const shop = normalizeShopDomain(request.headers.get("x-shopify-shop-domain"));

  if (shop) {
    // Delete all shop data including installation records
    await deleteInstallation(shop);
  }

  return new NextResponse(null, { status: 200 });
}
