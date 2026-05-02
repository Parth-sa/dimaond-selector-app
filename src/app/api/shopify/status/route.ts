import { NextResponse } from "next/server";
import { fetchShopSummary } from "@/lib/shopify/admin-client";
import { buildAppUrl, getPublicShopifyConfigSummary } from "@/lib/shopify/config";
import {
  listInstallations,
  summarizeInstallation
} from "@/lib/shopify/installations";
import { resolveShopifyRequestContext } from "@/lib/shopify/embedded-auth";

function toErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unknown Shopify connection error.";
}

export async function GET(request: Request) {
  const config = getPublicShopifyConfigSummary();
  const installations = (await listInstallations()).map(summarizeInstallation);
  const manualInstallUrl = config.devStoreUrl && config.appUrlConfigured
    ? buildAppUrl(`/api/auth/install?shop=${config.devStoreUrl}`)
    : null;

  try {
    const context = await resolveShopifyRequestContext(request, {
      allowTokenExchange: false,
      required: false
    });

    if (!context) {
      throw new Error("Unable to resolve Shopify request context.");
    }

    return NextResponse.json({
      connected: true,
      config,
      manualInstallUrl,
      installations,
      currentShop: await fetchShopSummary(context.installation),
      currentInstallation: summarizeInstallation(context.installation)
    });
  } catch (error) {
    return NextResponse.json(
      {
        connected: false,
        config,
        manualInstallUrl,
        installations,
        error: toErrorMessage(error)
      },
      { status: 500 }
    );
  }
}
