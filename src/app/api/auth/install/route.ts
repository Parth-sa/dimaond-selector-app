import { NextResponse } from "next/server";
import {
  assertShopifyConfig,
  buildAppUrl,
  createNonce,
  normalizeShopDomain
} from "@/lib/shopify/config";

const OAUTH_STATE_COOKIE = "shopify_oauth_state";

export async function GET(request: Request) {
  const shop = normalizeShopDomain(new URL(request.url).searchParams.get("shop"));

  if (!shop) {
    return NextResponse.json(
      { error: "A valid ?shop=your-store.myshopify.com query parameter is required." },
      { status: 400 }
    );
  }

  const config = assertShopifyConfig();
  const state = createNonce();
  const authorizeUrl = new URL(`https://${shop}/admin/oauth/authorize`);

  authorizeUrl.searchParams.set("client_id", config.apiKey);
  authorizeUrl.searchParams.set("scope", config.scopes.join(","));
  authorizeUrl.searchParams.set("redirect_uri", buildAppUrl("/api/auth/callback"));
  authorizeUrl.searchParams.set("state", state);

  const response = NextResponse.redirect(authorizeUrl);
  response.cookies.set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    path: "/",
    maxAge: 10 * 60
  });

  return response;
}
