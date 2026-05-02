import { NextResponse } from "next/server";
import { getInstallation } from "@/lib/shopify/installations";
import { buildAppUrl, getShopifyConfig } from "@/lib/shopify/config";

async function getAccessToken(shop?: string | null): Promise<{ shop: string; accessToken: string } | null> {
  const inst = await getInstallation(shop);
  if (!inst) return null;
  return { shop: inst.shop, accessToken: inst.accessToken };
}

export async function POST(request: Request) {
  try {
    const url = new URL(request.url);
    const requestedShop = url.searchParams.get("shop");
    const ctx = await getAccessToken(requestedShop);
    if (!ctx) {
      console.error("[draft-order] No installation found", { requestedShop });
      const config = getShopifyConfig();
      const installUrl = requestedShop && config.appUrl
        ? buildAppUrl(`/api/auth/install?shop=${requestedShop}`)
        : null;

      return NextResponse.json(
        {
          error: "No Shopify installation found.",
          installUrl
        },
        { status: 401 }
      );
    }

    const installation = await getInstallation(requestedShop);
    const scopes = installation?.scope ?? [];
    if (!scopes.includes("write_orders")) {
      return NextResponse.json(
        {
          error: "Missing write_orders scope. Reinstall the app to grant checkout permissions.",
          reinstallRequired: true
        },
        { status: 403 }
      );
    }

    const productHandle = url.searchParams.get("productHandle") || "";
    const variantIdParam = url.searchParams.get("variantId") || "";
    const diamondId = url.searchParams.get("diamondId") || "";
    const diamondTitle = url.searchParams.get("diamondTitle") || "";
    const diamondPrice = url.searchParams.get("diamondPrice") || "";
    const diamondImageUrl = url.searchParams.get("diamondImageUrl") || "";
    const totalPrice = url.searchParams.get("totalPrice") || "";
    const settingHandle = url.searchParams.get("settingHandle") || "";
    const quantity = parseInt(url.searchParams.get("quantity") || "1", 10);

    console.log("[draft-order] Request received:", {
      shop: ctx.shop,
      productHandle,
      diamondId,
      diamondTitle,
      diamondPrice,
      totalPrice,
      settingHandle,
      quantity,
      accessTokenPrefix: ctx.accessToken?.substring(0, 10) + "..."
    });

    if (!variantIdParam || !totalPrice) {
      return NextResponse.json({ error: "Missing variantId or totalPrice." }, { status: 400 });
    }

    // Parse total price to number
    const totalPriceNum = parseFloat(totalPrice.replace(/[^0-9.]/g, ""));
    const diamondPriceNum = parseFloat(diamondPrice.replace(/[^0-9.]/g, ""));
    const numericVariantId = Number.parseInt(variantIdParam, 10);

    if (
      isNaN(totalPriceNum) ||
      totalPriceNum <= 0 ||
      isNaN(diamondPriceNum) ||
      diamondPriceNum < 0 ||
      !Number.isFinite(numericVariantId) ||
      numericVariantId <= 0
    ) {
      return NextResponse.json({ error: "Invalid totalPrice, diamondPrice, or variantId." }, { status: 400 });
    }

    console.log("[draft-order] Product found:", {
      variantId: numericVariantId,
      productHandle,
      diamondPrice: diamondPriceNum.toFixed(2),
      totalPriceToSet: totalPriceNum.toFixed(2)
    });

    // Create Draft Order with the real setting variant plus a custom-priced diamond line.
    const draftRes = await fetch(
      `https://${ctx.shop}/admin/api/2026-04/draft_orders.json`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Shopify-Access-Token": ctx.accessToken
        },
        body: JSON.stringify({
          draft_order: {
            line_items: [
              {
                variant_id: numericVariantId,
                quantity: quantity
              },
              {
                title: diamondTitle || `Diamond ${diamondId || ""}`.trim() || "Selected diamond",
                quantity: quantity,
                original_unit_price: diamondPriceNum.toFixed(2),
                requires_shipping: false,
                taxable: false,
                custom: true
              }
            ],
            custom_attributes: [
              { key: "Diamond ID", value: diamondId },
              { key: "Diamond Title", value: diamondTitle },
              { key: "Diamond Price", value: diamondPrice },
              { key: "Diamond Image URL", value: diamondImageUrl },
              { key: "Diamond Total Price", value: totalPrice },
              { key: "Setting Handle", value: settingHandle }
            ],
            note: `Product: ${productHandle || settingHandle || "Setting"} | Diamond: ${diamondTitle || diamondId || "Custom"} | Total: ${totalPrice}`,
            use_customer_default_address: true
          }
        })
      }
    );
    if (!draftRes.ok) {
      const errBody = await draftRes.text();
      console.error("[draft-order] Shopify API error:", draftRes.status, errBody);
      return NextResponse.json({ error: `Shopify API error: ${draftRes.status}` }, { status: 500 });
    }

    const { draft_order } = await draftRes.json();
    if (!draft_order?.id) {
      return NextResponse.json({ error: "Draft order creation failed." }, { status: 500 });
    }

    console.log("[draft-order] Success:", {
      draftOrderId: draft_order.id,
      checkoutUrl: draft_order.invoice_url,
      totalPrice,
      diamondPrice: diamondPriceNum.toFixed(2)
    });

    return NextResponse.json({
      success: true,
      draftOrderId: draft_order.id,
      checkoutUrl: draft_order.invoice_url,
      totalPrice
    });
  } catch (error) {
    console.error("[draft-order] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create draft order." },
      { status: 500 }
    );
  }
}
