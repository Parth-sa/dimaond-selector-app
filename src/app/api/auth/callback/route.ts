import { NextResponse } from "next/server";
import {
  buildEmbeddedAppUrl,
  normalizeShopDomain
} from "@/lib/shopify/config";
import { verifyQueryHmac } from "@/lib/shopify/hmac";
import { upsertInstallation } from "@/lib/shopify/installations";
import {
  buildInstallationFromTokenResponse,
  exchangeAuthorizationCodeForOfflineAccessToken
} from "@/lib/shopify/token-exchange";

const OAUTH_STATE_COOKIE = "shopify_oauth_state";

function readCookie(request: Request, name: string) {
  const cookieHeader = request.headers.get("cookie") ?? "";
  const parts = cookieHeader.split(/;\s*/);
  const match = parts.find((part) => part.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const shop = normalizeShopDomain(url.searchParams.get("shop"));
  const host = url.searchParams.get("host");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const storedState = readCookie(request, OAUTH_STATE_COOKIE);

  if (!shop) {
    return NextResponse.json({ error: "Invalid Shopify shop." }, { status: 400 });
  }

  if (!verifyQueryHmac(url.searchParams)) {
    return NextResponse.json({ error: "Shopify callback HMAC validation failed." }, { status: 400 });
  }

  if (!code) {
    return NextResponse.redirect(buildEmbeddedAppUrl(shop, host));
  }

  if (!state || !storedState || state !== storedState) {
    return NextResponse.json({ error: "Shopify callback state validation failed." }, { status: 400 });
  }

  const tokenResponse = await exchangeAuthorizationCodeForOfflineAccessToken(shop, code);
  await upsertInstallation(buildInstallationFromTokenResponse(shop, tokenResponse, "oauth"));

  const response = NextResponse.redirect(buildEmbeddedAppUrl(shop, host));
  response.cookies.set(OAUTH_STATE_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    path: "/",
    maxAge: 0
  });

  return response;
}
