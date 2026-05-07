import { NextResponse } from "next/server";
import { getInstallation } from "@/lib/shopify/installations";
import { loadManualDiamondsSync, saveManualDiamonds } from "@/lib/diamond-storage";

async function getAccessToken(shop?: string | null): Promise<{ shop: string; accessToken: string } | null> {
  const inst = await getInstallation(shop);
  if (!inst) return null;
  return { shop: inst.shop, accessToken: inst.accessToken };
}

function buildDiamondProductPayload(diamond: {
  id: number;
  sku: string;
  title: string;
  description?: string;
  vendorRef?: string;
  price: number;
}) {
  return {
    product: {
      title: diamond.title,
      body_html: diamond.description || diamond.title,
      vendor: diamond.vendorRef || "Diamond Selector",
      product_type: "Diamond",
      tags: ["app-managed", "diamond", "on-demand"].join(", "),
      status: "active",
      variants: [
        {
          price: String(diamond.price),
          sku: diamond.sku || `DIAMOND-${diamond.id}`,
          inventory_management: null,
          inventory_policy: "continue",
          requires_shipping: false,
          taxable: true
        }
      ]
    }
  };
}

async function updateVariantPrice(shop: string, accessToken: string, variantId: string, price: number) {
  const response = await fetch(`https://${shop}/admin/api/2026-04/variants/${variantId}.json`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": accessToken
    },
    body: JSON.stringify({
      variant: {
        id: Number(variantId),
        price: String(price)
      }
    })
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(`Variant update failed: ${response.status} ${JSON.stringify(payload)}`);
  }
}

export async function POST(request: Request) {
  try {
    const url = new URL(request.url);
    const shop = url.searchParams.get("shop") || "";
    const diamondId = url.searchParams.get("diamondId") || "";
    const diamondPriceParam = url.searchParams.get("diamondPrice") || "";
    const diamondTitleParam = url.searchParams.get("diamondTitle") || "";
    const forceRefresh = url.searchParams.get("forceRefresh") === "1";

    if (!shop || !diamondId) {
      return NextResponse.json({ error: "Missing shop or diamondId." }, { status: 400, headers: CORS_HEADERS });
    }

    const ctx = await getAccessToken(shop);
    if (!ctx) {
      return NextResponse.json({ error: "No Shopify installation found." }, { status: 401, headers: CORS_HEADERS });
    }

    const installation = await getInstallation(shop);
    const scopes = installation?.scope ?? [];
    if (!scopes.includes("write_products")) {
      return NextResponse.json({ error: "Missing write_products scope." }, { status: 403, headers: CORS_HEADERS });
    }

    const diamonds = loadManualDiamondsSync(shop);
    const diamondIndex = diamonds.findIndex((item) => String(item.id) === diamondId);
    if (diamondIndex < 0) {
      return NextResponse.json({ error: "Diamond not found." }, { status: 404, headers: CORS_HEADERS });
    }

    const diamond = diamonds[diamondIndex];
    const requestedDiamondPrice = Number.parseFloat(diamondPriceParam);
    const effectiveDiamondPrice =
      Number.isFinite(requestedDiamondPrice) && requestedDiamondPrice >= 0
        ? requestedDiamondPrice
        : diamond.price;
    const effectiveDiamondTitle = diamondTitleParam.trim() || diamond.title;

    if (diamond.variantId && !forceRefresh) {
      try {
        await updateVariantPrice(ctx.shop, ctx.accessToken, diamond.variantId, effectiveDiamondPrice);
        return NextResponse.json(
          {
            diamondId,
            variantId: diamond.variantId,
            created: false,
            price: effectiveDiamondPrice
          },
          { headers: CORS_HEADERS }
        );
      } catch (error) {
        // If variant not found, clear it and create a new product
        if (error instanceof Error && error.message.includes("404")) {
          diamonds[diamondIndex] = { ...diamond, variantId: undefined };
          await saveManualDiamonds(shop, diamonds);
        } else {
          throw error;
        }
      }
    }

    const response = await fetch(`https://${ctx.shop}/admin/api/2026-04/products.json`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Access-Token": ctx.accessToken
      },
      body: JSON.stringify(buildDiamondProductPayload({
        ...diamond,
        title: effectiveDiamondTitle,
        price: effectiveDiamondPrice
      }))
    });

    const payload = await response.json();
    if (!response.ok) {
      return NextResponse.json(
        { error: `Shopify API error: ${response.status}`, details: payload },
        { status: 500, headers: CORS_HEADERS }
      );
    }

    const variantId = payload?.product?.variants?.[0]?.id;
    if (!variantId) {
      return NextResponse.json({ error: "No variant returned from Shopify." }, { status: 500, headers: CORS_HEADERS });
    }

    diamonds[diamondIndex] = {
      ...diamond,
      variantId: String(variantId)
    };
    await saveManualDiamonds(shop, diamonds);

    return NextResponse.json(
      {
        diamondId,
        variantId: String(variantId),
        created: true,
        price: effectiveDiamondPrice
      },
      { headers: CORS_HEADERS }
    );
  } catch (error) {
    console.error("[diamond-variant] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create diamond variant." },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept"
};

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}
