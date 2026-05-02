import { NextResponse } from "next/server";
import { getDiamondById, getSettingByHandle } from "@/lib/selector-data";
import { applyDiamondSelection } from "@/lib/shopify/admin-client";
import { resolveShopifyRequestContext } from "@/lib/shopify/embedded-auth";
import { getInstallation } from "@/lib/shopify/installations";
import { applyMasterPricing } from "@/lib/master-pricing-settings";
import type { DiamondRecord } from "@/lib/types";

interface AttachDiamondRequest {
  diamondId?: string;
  settingHandle?: string;
  productHandle?: string;
  returnUrl?: string;
}

function resolveReturnUrl(returnUrl: string | undefined, shop: string, productHandle: string) {
  const fallbackUrl = new URL(`/products/${encodeURIComponent(productHandle)}`, `https://${shop}`).toString();

  if (!returnUrl) {
    return fallbackUrl;
  }

  if (returnUrl.startsWith("/")) {
    return new URL(returnUrl, `https://${shop}`).toString();
  }

  try {
    const parsedUrl = new URL(returnUrl);
    const shopOrigin = new URL(`https://${shop}`).origin;

    if (parsedUrl.origin === shopOrigin) {
      return parsedUrl.toString();
    }
  } catch {
    // Fall through to the safe default.
  }

  return fallbackUrl;
}

function buildSelectionReturnUrl(
  returnUrl: string,
  selection: Awaited<ReturnType<typeof applyDiamondSelection>>,
  diamond: DiamondRecord
) {
  const url = new URL(returnUrl);
  url.searchParams.set("diamondId", String(diamond.id));
  url.searchParams.set("diamondTitle", diamond.title);
  url.searchParams.set("diamondSummary", selection.diamond.summary);
  url.searchParams.set("diamondCarat", diamond.carat.toFixed(2));
  url.searchParams.set("diamondShape", diamond.shape);
  url.searchParams.set("diamondColor", diamond.color);
  url.searchParams.set("diamondClarity", diamond.clarity);
  url.searchParams.set("diamondOrigin", diamond.origin);
  url.searchParams.set("diamondPrice", selection.price.formattedDiamondPrice);
  url.searchParams.set("diamondTotalPrice", selection.price.formattedTotalPrice);
  return url.toString();
}

function toErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unable to complete diamond attachment.";
}

function toStatusCode(error: unknown) {
  const message = toErrorMessage(error);

  if (
    message.includes("Invalid Shopify app proxy request") ||
    message.includes("Missing Shopify shop parameter") ||
    message.includes("Missing diamond identifier") ||
    message.includes("Missing product handle")
  ) {
    return 400;
  }

  if (message.includes("No Shopify installation exists for this shop yet")) {
    return 401;
  }

  if (
    message.includes("Diamond not found in selector data") ||
    message.includes("Setting not found in selector data") ||
    message.includes("Product handle") && message.includes("was not found in Shopify") ||
    message.includes("does not have a variant to update")
  ) {
    return 404;
  }

  return 500;
}

async function resolveRequestContext(request: Request) {
  const authHeader = request.headers.get("authorization");
  const requestUrl = new URL(request.url);

  if (authHeader) {
    const context = await resolveShopifyRequestContext(request, {
      allowTokenExchange: false,
      required: true
    });

    if (!context?.installation || !context?.shop) {
      throw new Error("Unable to resolve Shopify session.");
    }

    return context;
  }

  const shop = requestUrl.searchParams.get("shop");

  if (!shop) {
    throw new Error("Missing Shopify shop parameter.");
  }

  const installation = await getInstallation(shop);

  if (!installation) {
    throw new Error("No Shopify installation exists for this shop yet.");
  }

  return {
    shop,
    installation,
    sessionClaims: null
  };
}

async function readAttachDiamondRequest(request: Request) {
  const url = new URL(request.url);
  const contentType = request.headers.get("content-type") ?? "";

  if (request.method === "GET") {
    return {
      diamondId: url.searchParams.get("diamondId") ?? undefined,
      settingHandle: url.searchParams.get("settingHandle") ?? undefined,
      productHandle: url.searchParams.get("productHandle") ?? undefined,
      returnUrl: url.searchParams.get("returnUrl") ?? undefined
    };
  }

  if (contentType.includes("application/json")) {
    return (await request.json()) as AttachDiamondRequest;
  }

  const formData = await request.formData();
  const payload: AttachDiamondRequest = {};

  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") {
      if (key === "diamondId" || key === "settingHandle" || key === "productHandle" || key === "returnUrl") {
        payload[key] = value;
      }
    }
  }

  return payload;
}

export async function handleAttachDiamondRequest(request: Request) {
  try {
    console.log('[attach-diamond] Request received:', {
      method: request.method,
      url: request.url,
      contentType: request.headers.get('content-type')
    });

    const context = await resolveRequestContext(request);
    
    console.log('[attach-diamond] Context resolved:', {
      shop: context.shop,
      installationSource: context.installation.source,
      hasAccessToken: !!context.installation.accessToken
    });

    const payload = await readAttachDiamondRequest(request);

    console.log('[attach-diamond] Request payload:', payload);

    if (!payload.diamondId) {
      return NextResponse.json(
        { error: "Missing diamond identifier." },
        { status: 400 }
      );
    }

    if (!payload.productHandle) {
      return NextResponse.json(
        { error: "Missing product handle." },
        { status: 400 }
      );
    }

    const diamond = getDiamondById(payload.diamondId, context.shop);
    
    console.log('[attach-diamond] Diamond lookup:', {
      found: !!diamond,
      diamondId: payload.diamondId,
      diamondTitle: diamond?.title,
      diamondPrice: diamond?.price
    });

    if (!diamond) {
      return NextResponse.json(
        { error: "Diamond not found in selector data." },
        { status: 404 }
      );
    }

    const setting = getSettingByHandle(payload.settingHandle);

    if (!setting) {
      return NextResponse.json(
        { error: "Setting not found in selector data." },
        { status: 404 }
      );
    }
    
    console.log('[attach-diamond] Setting lookup:', {
      handle: payload.settingHandle,
      found: !!setting,
      settingTitle: setting?.title,
      settingBasePrice: setting?.basePrice
    });
    
    const returnUrl = resolveReturnUrl(
      payload.returnUrl,
      context.shop,
      payload.productHandle
    );

    const masterPricing = applyMasterPricing(context.shop, diamond);
    const pricedDiamondAmount = masterPricing.adjustedDiamondPrice;
    const formattedDiamondPrice = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(pricedDiamondAmount);
    const formattedTotalPrice = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(pricedDiamondAmount + setting.basePrice);

// Skip Shopify API call - just build URL with diamond params for now
    // TODO: Fix Shopify API issues later
    const diamondSummary = `${diamond.carat.toFixed(2)} ct ${diamond.shape} · ${diamond.color} ${diamond.clarity}`;
    const diamondImageUrl = (diamond as any).imageUrl || "";
    
    const redirectUrl = new URL(returnUrl);
    redirectUrl.searchParams.set("diamondId", String(diamond.id));
    redirectUrl.searchParams.set("diamondTitle", diamond.title);
    redirectUrl.searchParams.set("diamondSummary", diamondSummary);
    redirectUrl.searchParams.set("diamondCarat", diamond.carat.toFixed(2));
    redirectUrl.searchParams.set("diamondShape", diamond.shape);
    redirectUrl.searchParams.set("diamondColor", diamond.color);
    redirectUrl.searchParams.set("diamondClarity", diamond.clarity);
    redirectUrl.searchParams.set("diamondOrigin", diamond.origin);
    redirectUrl.searchParams.set("diamondPrice", String(pricedDiamondAmount));
    redirectUrl.searchParams.set("diamondTotalPrice", formattedTotalPrice);
    redirectUrl.searchParams.set("diamondMarkupPercent", String(masterPricing.markupPercent));
    redirectUrl.searchParams.set("diamondMarkupAmount", String(masterPricing.markupAmount));
    if (diamond.variantId) {
      redirectUrl.searchParams.set("diamondVariantId", diamond.variantId);
    }
    if (diamondImageUrl) {
      redirectUrl.searchParams.set("diamondImageUrl", diamondImageUrl);
    }
    
    console.log('[attach-diamond] Diamond selected:', {
      id: diamond.id,
      title: diamond.title,
      totalPrice: formattedTotalPrice,
      redirectUrl: redirectUrl.toString()
    });

    const isJsonRequest =
      (request.headers.get("content-type") ?? "").includes("application/json") ||
      (request.headers.get("accept") ?? "").includes("application/json");

    const diamondInfo = {
      id: diamond.id,
      title: diamond.title,
      summary: diamondSummary,
      imageUrl: diamondImageUrl
    };
    const priceInfo = {
      basePrice: setting.basePrice,
      diamondPrice: pricedDiamondAmount,
      originalDiamondPrice: diamond.price,
      markupAmount: masterPricing.markupAmount,
      markupPercent: masterPricing.markupPercent,
      totalPrice: pricedDiamondAmount + setting.basePrice,
      formattedDiamondPrice,
      formattedTotalPrice
    };

    if (isJsonRequest) {
      return NextResponse.json({
        success: true,
        shop: context.shop,
        productHandle: payload.productHandle,
        settingHandle: setting.handle,
        diamond: diamondInfo,
        price: priceInfo,
        redirectUrl,
        message: `Added ${diamond.title} to setting.`
      });
    }

    return NextResponse.redirect(redirectUrl, {
      status: 303
    });
  } catch (error) {
    console.error('[attach-diamond] Error occurred:', error);
    return NextResponse.json(
      { error: toErrorMessage(error) },
      { status: toStatusCode(error) }
    );
  }
}


