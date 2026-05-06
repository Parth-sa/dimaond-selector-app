import { NextResponse } from "next/server";
import { normalizeShopDomain } from "@/lib/shopify/config";
import { verifyWebhookHmac } from "@/lib/shopify/hmac";

/**
 * Product update webhook
 * Triggered when a product is updated in Shopify
 * Use this to sync product data, invalidate caches, etc.
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  const hmac = request.headers.get("x-shopify-hmac-sha256");

  if (!verifyWebhookHmac(rawBody, hmac)) {
    return NextResponse.json({ error: "Webhook HMAC validation failed." }, { status: 401 });
  }

  try {
    const payload = JSON.parse(rawBody);
    const shop = normalizeShopDomain(request.headers.get("x-shopify-shop-domain"));
    const productId = payload.id;
    const productTitle = payload.title;

    if (productId && shop) {
      // Handle product update
      // - Invalidate caches
      // - Update diamond selector data if needed
      // - Sync pricing changes
      console.log(`Product ${productId} (${productTitle}) updated for shop ${shop}`);
      
      // TODO: Implement cache invalidation and data sync based on your app's needs
    }

    return new NextResponse(null, { status: 200 });
  } catch (error) {
    console.error("Error processing product update webhook:", error);
    return new NextResponse(null, { status: 200 });
  }
}
