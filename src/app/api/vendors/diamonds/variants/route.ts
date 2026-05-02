import { NextResponse } from "next/server";
import { listInstallations } from "@/lib/shopify/installations";
import { shopifyAdminGraphql } from "@/lib/shopify/admin-client";
import type { ShopifyInstallation } from "@/lib/shopify/installations";

async function getAccessToken(): Promise<ShopifyInstallation | null> {
  const installations = await listInstallations();
  if (!installations.length) return null;
  return installations[0];
}

export async function GET() {
  const installation = await getAccessToken();
  if (!installation) {
    return NextResponse.json({ error: "No installation" }, { status: 401 });
  }

  const data = await shopifyAdminGraphql<{
    products: {
      nodes: Array<{
        title: string;
        handle: string;
        variants: { 
          nodes: Array<{ 
            id: string; 
            title: string;
            sku: string;
          }> 
        };
      }>;
    };
  }>(
    installation,
    `query DiamondProducts {
      products(first: 50, query: "tag:diamond OR title:'Diamond Selection (Hidden)'") {
        nodes {
          title
          handle
          variants(first: 100) {
            nodes { 
              id 
              title
              sku
            }
          }
        }
      }
    }`,
    undefined
  );

  const variantMap: Record<string, string> = {};
  for (const product of data.products.nodes) {
    for (const variant of product.variants.nodes) {
      // Map by SKU or by the option title (which is the diamond ID)
      const diamondIdMatch = variant.sku?.replace('DIAMOND-', '') || variant.title;
      if (variant.id && diamondIdMatch) {
        variantMap[diamondIdMatch] = variant.id;
        // Also map by full SKU for safety
        if (variant.sku) variantMap[variant.sku] = variant.id;
      }
    }
    
    // Also map product handles for non-grouped diamonds
    if (product.variants.nodes[0]?.id && product.handle) {
      variantMap[product.handle] = product.variants.nodes[0].id;
    }
  }
  return NextResponse.json(variantMap);
}