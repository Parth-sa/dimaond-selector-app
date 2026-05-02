import { getInstallation, upsertInstallation } from "@/lib/shopify/installations";
import {
  buildInstallationFromTokenResponse,
  exchangeSessionTokenForOfflineAccessToken,
  refreshOfflineAccessToken
} from "@/lib/shopify/token-exchange";
import {
  extractBearerToken,
  verifySessionToken,
  type ShopifySessionTokenClaims
} from "@/lib/shopify/session-token";
import type { ShopifyInstallation } from "@/lib/shopify/installations";

export interface ShopifyRequestContext {
  shop: string;
  installation: ShopifyInstallation;
  sessionClaims: ShopifySessionTokenClaims | null;
}

function shouldRefreshInstallation(installation: ShopifyInstallation) {
  if (!installation.expiresAt || !installation.refreshToken) {
    return false;
  }

  return new Date(installation.expiresAt).getTime() - Date.now() < 5 * 60 * 1000;
}

export async function ensureFreshInstallation(installation: ShopifyInstallation) {
  if (!shouldRefreshInstallation(installation)) {
    return installation;
  }

  const refreshed = await refreshOfflineAccessToken(
    installation.shop,
    installation.refreshToken as string
  );
  const refreshedInstallation = buildInstallationFromTokenResponse(
    installation.shop,
    refreshed,
    installation.source
  );
  const nextInstallation = {
    ...installation,
    ...refreshedInstallation,
    scope:
      refreshedInstallation.scope.length > 0
        ? refreshedInstallation.scope
        : installation.scope,
    createdAt: installation.createdAt,
    refreshToken: refreshedInstallation.refreshToken ?? installation.refreshToken,
    refreshTokenExpiresAt:
      refreshedInstallation.refreshTokenExpiresAt ?? installation.refreshTokenExpiresAt,
    updatedAt: new Date().toISOString()
  } satisfies ShopifyInstallation;

  await upsertInstallation(nextInstallation);
  return nextInstallation;
}

export async function resolveShopifyRequestContext(
  request: Request,
  options?: {
    allowTokenExchange?: boolean;
    required?: boolean;
  }
): Promise<ShopifyRequestContext | null> {
  const allowTokenExchange = options?.allowTokenExchange ?? true;
  const required = options?.required ?? true;
  const bearerToken = extractBearerToken(request.headers.get("authorization"));

  if (bearerToken) {
    const sessionClaims = verifySessionToken(bearerToken);
    let installation = await getInstallation(sessionClaims.shop);

    if (!installation && allowTokenExchange) {
      const tokenResponse = await exchangeSessionTokenForOfflineAccessToken(
        sessionClaims.shop,
        bearerToken
      );
      installation = buildInstallationFromTokenResponse(
        sessionClaims.shop,
        tokenResponse,
        "token-exchange"
      );
      await upsertInstallation(installation);
    }

    if (!installation) {
      if (!required) {
        return null;
      }

      throw new Error("No Shopify installation exists for this shop yet.");
    }

    installation = await ensureFreshInstallation(installation);

    return {
      shop: sessionClaims.shop,
      installation,
      sessionClaims
    };
  }

  const installation = await getInstallation();

  if (!installation) {
    if (!required) {
      return null;
    }

    throw new Error(
      "Shopify session token is missing and no static or stored installation is configured."
    );
  }

  return {
    shop: installation.shop,
    installation: await ensureFreshInstallation(installation),
    sessionClaims: null
  };
}
