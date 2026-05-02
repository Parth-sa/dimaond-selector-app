import { NextResponse } from "next/server";
import { getInstallation } from "@/lib/shopify/installations";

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
      return NextResponse.json({ error: "No Shopify installation found." }, { status: 401 });
    }

    const productHandle = url.searchParams.get("productHandle") || "";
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

    if (!productHandle || !totalPrice) {
      return NextResponse.json({ error: "Missing productHandle or totalPrice." }, { status: 400 });
    }

    // Fetch product from Shopify Admin API
    const productRes = await fetch(
      `https://${ctx.shop}/admin/api/2026-04/products.json?handle=${encodeURIComponent(productHandle)}`,
      {
        headers: { "X-Shopify-Access-Token": ctx.accessToken }
      }
    );

    if (!productRes.ok) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const { products } = await productRes.json();
    if (!products?.length) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const product = products[0];
    const variant = product.variants?.[0];
    if (!variant) {
      console.error("[draft-order] Product has no variants:", product.id);
      return NextResponse.json({ error: "Product has no variants." }, { status: 400 });
    }

    // Parse total price to number
    const totalPriceNum = parseFloat(totalPrice.replace(/[^0-9.]/g, ""));

    if (isNaN(totalPriceNum) || totalPriceNum <= 0) {
      return NextResponse.json({ error: "Invalid totalPrice." }, { status: 400 });
    }

    console.log("[draft-order] Product found:", {
      productId: product.id,
      productTitle: product.title,
      variantId: variant.id,
      basePrice: variant.price,
      totalPriceToSet: totalPriceNum.toFixed(2)
    });

    // Create Draft Order with custom price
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
                variant_id: variant.id,
                quantity: quantity,
                title: product.title,
                price: totalPriceNum.toFixed(2)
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
            note: `Diamond: ${diamondTitle || diamondId || "Custom"} — Total: ${totalPrice}`,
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
      totalPrice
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
