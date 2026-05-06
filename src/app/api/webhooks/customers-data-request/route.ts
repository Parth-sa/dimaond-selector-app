import { NextResponse } from "next/server";
import { verifyWebhookHmac } from "@/lib/shopify/hmac";

/**
 * GDPR Compliance: Customer data request webhook
 * Shopify calls this when a customer requests their data (GDPR right to access)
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
      // Collect all customer data your app has stored
      // Send it via the admin API to Shopify (typically via email)
      // This is where you'd compile customer selections, preferences, etc.
      console.log(`Customer data request for ${customerId} on shop ${shop}`);
      
      // TODO: Implement data collection and submission to Shopify
      // See: https://shopify.dev/docs/apps/webhooks/configuration/mandatory-webhooks#customers-data-request
    }

    return new NextResponse(null, { status: 200 });
  } catch (error) {
    console.error("Error processing customer data request webhook:", error);
    return new NextResponse(null, { status: 200 });
  }
}
