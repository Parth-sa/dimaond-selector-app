import { NextResponse } from "next/server";
import { fetchShopSummary } from "@/lib/shopify/admin-client";
import {
  buildAppUrl,
  getPublicShopifyConfigSummary
} from "@/lib/shopify/config";
import { resolveShopifyRequestContext } from "@/lib/shopify/embedded-auth";
import { summarizeInstallation } from "@/lib/shopify/installations";

function toErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unknown Shopify bootstrap error.";
}

export async function POST(request: Request) {
  try {
    const context = await resolveShopifyRequestContext(request, {
      allowTokenExchange: true,
      required: true
    });
    if (!context) {
          throw new Error("Unable to resolve Shopify request context.");
        }
    const config = getPublicShopifyConfigSummary();
    const manualInstallUrl = config.devStoreUrl && config.appUrlConfigured
      ? buildAppUrl(`/api/auth/install?shop=${config.devStoreUrl}`)
      : null;

    return NextResponse.json({
      connected: true,
      currentShop: await fetchShopSummary(context.installation),
      currentInstallation: summarizeInstallation(context.installation),
      config,
      manualInstallUrl
    });
  } catch (error) {
    return NextResponse.json(
      {
        connected: false,
        error: toErrorMessage(error),
        config: getPublicShopifyConfigSummary()
      },
      { status: 401 }
    );
  }
}
