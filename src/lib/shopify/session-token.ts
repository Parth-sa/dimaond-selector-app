import { createHmac, timingSafeEqual } from "node:crypto";
import { assertShopifyConfig, normalizeShopDomain } from "@/lib/shopify/config";

export interface ShopifySessionTokenClaims {
  aud: string;
  dest: string;
  exp: number;
  nbf?: number;
  iat?: number;
  iss: string;
  sub: string;
  sid?: string;
  jti?: string;
  shop: string;
}

function decodeBase64Url(value: string) {
  let normalized = value.replace(/-/g, "+").replace(/_/g, "/");

  while (normalized.length % 4) {
    normalized += "=";
  }

  return Buffer.from(normalized, "base64");
}

export function extractBearerToken(headerValue: string | null) {
  if (!headerValue) {
    return null;
  }

  const match = headerValue.match(/^Bearer\s+(.+)$/i);
  return match ? match[1] : null;
}

export function verifySessionToken(sessionToken: string): ShopifySessionTokenClaims {
  const { apiKey, apiSecret } = assertShopifyConfig();
  const [encodedHeader, encodedPayload, encodedSignature] = sessionToken.split(".");

  if (!encodedHeader || !encodedPayload || !encodedSignature) {
    throw new Error("Shopify session token is malformed.");
  }

  const expectedSignature = createHmac("sha256", apiSecret)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest();
  const actualSignature = decodeBase64Url(encodedSignature);

  if (
    expectedSignature.length !== actualSignature.length ||
    !timingSafeEqual(expectedSignature, actualSignature)
  ) {
    throw new Error("Shopify session token signature is invalid.");
  }

  const claims = JSON.parse(
    decodeBase64Url(encodedPayload).toString("utf8")
  ) as Omit<ShopifySessionTokenClaims, "shop">;

  if (claims.aud !== apiKey) {
    throw new Error("Shopify session token audience does not match this app.");
  }

  const shop = normalizeShopDomain(claims.dest);

  if (!shop) {
    throw new Error("Shopify session token destination is invalid.");
  }

  const now = Math.floor(Date.now() / 1000);

  if (claims.exp <= now) {
    throw new Error("Shopify session token has expired.");
  }

  if (claims.nbf && claims.nbf > now + 5) {
    throw new Error("Shopify session token is not valid yet.");
  }

  const validIssuers = new Set([
    `${shop}/admin`,
    `${shop}/admin/`,
    `https://${shop}/admin`,
    `https://${shop}/admin/`
  ]);

  if (!validIssuers.has(claims.iss)) {
    throw new Error("Shopify session token issuer is invalid.");
  }

  return {
    ...claims,
    shop
  };
}
