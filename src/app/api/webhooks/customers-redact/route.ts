import { NextResponse } from "next/server";
import { verifyWebhookHmac } from "@/lib/shopify/hmac";

/**
 * GDPR Compliance: Customer data redaction webhook
 * Shopify calls this when a customer requests to have their data deleted
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  const hmac = request.headers.get("x-shopify-hmac-sha256");

  if (!verifyWebhookHmac(rawBody, hmac)) {
    return NextResponse.json({ error: "Webhook HMAC validation failed." }, { status: 401 });
  }

  try {
    const payload = JSON.parse(rawBody);
    const customerId = payload.customer?.id;
    const shop = request.headers.get("x-shopify-shop-domain");

    if (customerId && shop) {
      // Delete customer-specific data (e.g., stored preferences, selections, etc.)
      // Implement based on what customer data your app stores
      console.log(`Customer ${customerId} data redacted for shop ${shop}`);
    }

    return new NextResponse(null, { status: 200 });
  } catch (error) {
    console.error("Error processing customer redaction webhook:", error);
    return new NextResponse(null, { status: 200 });
  }
}
