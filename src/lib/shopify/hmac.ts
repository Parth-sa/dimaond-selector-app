import { createHmac, timingSafeEqual } from "node:crypto";
import { assertShopifyConfig } from "@/lib/shopify/config";

function toBuffer(value: string, encoding: BufferEncoding | "base64url") {
  if (encoding === "base64url") {
    let normalized = value.replace(/-/g, "+").replace(/_/g, "/");

    while (normalized.length % 4) {
      normalized += "=";
    }

    return Buffer.from(normalized, "base64");
  }

  return Buffer.from(value, encoding);
}

export function safeCompareStrings(left: string, right: string, encoding: BufferEncoding | "base64url" = "utf8") {
  const leftBuffer = toBuffer(left, encoding);
  const rightBuffer = toBuffer(right, encoding);

  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return timingSafeEqual(leftBuffer, rightBuffer);
}

export function verifyQueryHmac(searchParams: URLSearchParams) {
  const providedHmac = searchParams.get("hmac") ?? searchParams.get("signature");

  if (!providedHmac) {
    return false;
  }

  const { apiSecret } = assertShopifyConfig();
  const message = Array.from(searchParams.entries())
    .filter(([key]) => key !== "hmac" && key !== "signature")
    .map(([key, value]) => `${key}=${value}`)
    .sort()
    .join("&");

  const digest = createHmac("sha256", apiSecret).update(message).digest("hex");
  return safeCompareStrings(digest, providedHmac, "hex");
}

export function verifyWebhookHmac(rawBody: string, providedHmac: string | null) {
  if (!providedHmac) {
    return false;
  }

  const { apiSecret } = assertShopifyConfig();
  const digest = createHmac("sha256", apiSecret).update(rawBody, "utf8").digest("base64");
  return safeCompareStrings(digest, providedHmac, "utf8");
}
