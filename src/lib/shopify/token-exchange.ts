import { assertShopifyConfig } from "@/lib/shopify/config";
import type { ShopifyInstallation } from "@/lib/shopify/installations";

interface AccessTokenResponse {
  access_token: string;
  scope?: string;
  expires_in?: number;
  refresh_token?: string;
  refresh_token_expires_in?: number;
}

async function postForToken(shop: string, body: URLSearchParams) {
  const response = await fetch(`https://${shop}/admin/oauth/access_token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json"
    },
    body: body.toString(),
    cache: "no-store"
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Shopify access token request failed: ${text}`);
  }

  return (await response.json()) as AccessTokenResponse;
}

export async function exchangeSessionTokenForOfflineAccessToken(shop: string, sessionToken: string) {
  const config = assertShopifyConfig();
  const body = new URLSearchParams({
    client_id: config.apiKey,
    client_secret: config.apiSecret,
    grant_type: "urn:ietf:params:oauth:grant-type:token-exchange",
    subject_token: sessionToken,
    subject_token_type: "urn:ietf:params:oauth:token-type:id_token",
    requested_token_type: "urn:shopify:params:oauth:token-type:offline-access-token"
  });

  if (config.useExpiringOfflineTokens) {
    body.set("access_token_expires_in", "3600");
  }

  return postForToken(shop, body);
}

export async function exchangeAuthorizationCodeForOfflineAccessToken(shop: string, code: string) {
  const config = assertShopifyConfig();
  const body = new URLSearchParams({
    client_id: config.apiKey,
    client_secret: config.apiSecret,
    code
  });

  if (config.useExpiringOfflineTokens) {
    body.set("access_token_expires_in", "3600");
  }

  return postForToken(shop, body);
}

export async function refreshOfflineAccessToken(shop: string, refreshToken: string) {
  const config = assertShopifyConfig();
  const body = new URLSearchParams({
    client_id: config.apiKey,
    client_secret: config.apiSecret,
    grant_type: "refresh_token",
    refresh_token: refreshToken
  });

  return postForToken(shop, body);
}

export function buildInstallationFromTokenResponse(
  shop: string,
  response: AccessTokenResponse,
  source: ShopifyInstallation["source"]
): ShopifyInstallation {
  const now = new Date();
  const expiresAt = response.expires_in
    ? new Date(now.getTime() + response.expires_in * 1000).toISOString()
    : null;
  const refreshTokenExpiresAt = response.refresh_token_expires_in
    ? new Date(now.getTime() + response.refresh_token_expires_in * 1000).toISOString()
    : null;

  return {
    shop,
    accessToken: response.access_token,
    scope: (response.scope ?? "")
      .split(",")
      .map((scope) => scope.trim())
      .filter(Boolean),
    source,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    expiresAt,
    refreshToken: response.refresh_token ?? null,
    refreshTokenExpiresAt
  };
}
