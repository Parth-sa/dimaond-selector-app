import { assertShopifyConfig } from "@/lib/shopify/config";
import { ensureFreshInstallation } from "@/lib/shopify/embedded-auth";
import type { ShopifyInstallation } from "@/lib/shopify/installations";
import type { DiamondRecord, SettingRecord } from "@/lib/types";

interface GraphqlResponse<TData> {
  data?: TData;
  errors?: Array<{ message: string }>;
}

export async function shopifyAdminGraphql<TData>(
  installation: ShopifyInstallation,
  query: string,
  variables?: Record<string, unknown>
) {
  const config = assertShopifyConfig();
  const freshInstallation = await ensureFreshInstallation(installation);

  const requestBody = JSON.stringify({ query, variables });
  const response = await fetch(
    `https://${freshInstallation.shop}/admin/api/${config.adminApiVersion}/graphql.json`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Access-Token": freshInstallation.accessToken
      },
      body: requestBody,
      cache: "no-store"
    }
  );

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Shopify Admin API request failed: ${text}`);
  }

  const payload = (await response.json()) as GraphqlResponse<TData>;

  if (payload.errors?.length) {
    throw new Error(payload.errors.map((error) => error.message).join("; "));
  }

  if (!payload.data) {
    throw new Error("Shopify Admin API returned no data.");
  }

  return payload.data;
}

export interface ShopifyShopSummary {
  name: string;
  myshopifyDomain: string;
  primaryDomainUrl: string | null;
}

export async function fetchShopSummary(installation: ShopifyInstallation) {
  const data = await shopifyAdminGraphql<{
    shop: {
      name: string;
      myshopifyDomain: string;
      primaryDomain: { url: string } | null;
    };
  }>(
    installation,
    `query ShopSummary {
      shop {
        name
        myshopifyDomain
        primaryDomain {
          url
        }
      }
    }`
  );

  return {
    name: data.shop.name,
    myshopifyDomain: data.shop.myshopifyDomain,
    primaryDomainUrl: data.shop.primaryDomain?.url ?? null
  } satisfies ShopifyShopSummary;
}

export async function fetchProductsPreview(installation: ShopifyInstallation, first = 12) {
  const data = await shopifyAdminGraphql<{
    products: {
      nodes: Array<{
        id: string;
        title: string;
        handle: string;
        status: string;
      }>;
    };
  }>(
    installation,
    `query ProductsPreview($first: Int!) {
      products(first: $first) {
        nodes {
          id
          title
          handle
          status
        }
      }
    }`,
    { first }
  );

  return data.products.nodes;
}

interface AppliedDiamondSelection {
  productTitle: string;
  productHandle: string;
  variantId: string;
  price: {
    basePrice: number;
    diamondPrice: number;
    totalPrice: number;
    formattedBasePrice: string;
    formattedDiamondPrice: string;
    formattedTotalPrice: string;
  };
  diamond: {
    id: string;
    title: string;
    summary: string;
  };
  returnUrl: string;
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(amount);
}

export async function applyDiamondSelection(
  installation: ShopifyInstallation,
  input: {
    diamond: DiamondRecord;
    setting: SettingRecord;
    productHandle: string;
    returnUrl: string;
  }
): Promise<AppliedDiamondSelection> {
  console.log('[applyDiamondSelection] Starting diamond selection flow:', {
    shop: installation.shop,
    productHandle: input.productHandle,
    diamondId: input.diamond.id,
    settingHandle: input.setting.handle,
    basePrice: input.setting.basePrice,
    diamondPrice: input.diamond.price,
    totalPrice: input.setting.basePrice + input.diamond.price
  });

  let variantId: string | undefined;
  let productPrice: string | undefined;
  let productTitle: string;
  let productHandle: string;

  if (input.diamond.variantId) {
    console.log('[applyDiamondSelection] Using variantId from diamond JSON:', input.diamond.variantId);
    variantId = input.diamond.variantId;
    
    const productData = await shopifyAdminGraphql<{
      productByHandle: {
        id: string;
        title: string;
        handle: string;
        variants: { nodes: Array<{ id: string; price: string }> };
      } | null;
    }>(
      installation,
      `query ProductByHandle($handle: String!) {
        productByHandle(handle: $handle) {
          id
          title
          handle
          variants(first: 50) {
            nodes {
              id
              price
            }
          }
        }
      }`,
      { handle: input.productHandle }
    );

    const product = productData.productByHandle;
    if (!product) {
      throw new Error(`Product handle "${input.productHandle}" was not found in Shopify.`);
    }
    productTitle = product.title;
    productHandle = product.handle;

    const variant = product.variants.nodes.find(v => v.id === variantId);
    productPrice = variant?.price;

    console.log('[applyDiamondSelection] Product fetched:', {
      productTitle,
      productHandle,
      variantIdFromDiamond: input.diamond.variantId,
      productPrice
    });
  } else {
    console.log('[applyDiamondSelection] No variantId in diamond, fetching first variant from product...');
    const productData = await shopifyAdminGraphql<{
      productByHandle: {
        id: string;
        title: string;
        handle: string;
        variants: { nodes: Array<{ id: string; price: string }> };
      } | null;
    }>(
      installation,
      `query ProductByHandle($handle: String!) {
        productByHandle(handle: $handle) {
          id
          title
          handle
          variants(first: 1) {
            nodes {
              id
              price
            }
          }
        }
      }`,
      { handle: input.productHandle }
    );

    const product = productData.productByHandle;

    if (!product) {
      throw new Error(`Product handle "${input.productHandle}" was not found in Shopify.`);
    }

    variantId = product.variants.nodes[0]?.id;
    productPrice = product.variants.nodes[0]?.price;
    productTitle = product.title;
    productHandle = product.handle;

    console.log('[applyDiamondSelection] Product fetched:', {
      found: !!product,
      productId: product?.id,
      productTitle: product?.title,
      productHandle: product?.handle,
      variantId,
      productPrice
    });

    if (!variantId) {
      throw new Error(`Product "${product.title}" does not have a variant to update.`);
    }
  }

  // NOTE: We do NOT permanently update the product variant price.
  // The selected diamond is returned to the storefront in URL params
  // so the product page can render the current configuration.

  console.log('[applyDiamondSelection] Product variant info:', { variantId, fetchedPrice: productPrice });

  // Use the actual variant price from Shopify if available, otherwise fallback to setting base price
  const basePrice = productPrice !== undefined ? parseFloat(productPrice) : input.setting.basePrice;
  const diamondPrice = input.diamond.price;
  const totalPrice = basePrice + diamondPrice;
  const formattedBasePrice = formatCurrency(basePrice);
  const formattedDiamondPrice = formatCurrency(diamondPrice);
  const formattedTotalPrice = formatCurrency(totalPrice);
  const diamondSummary = `${input.diamond.carat.toFixed(2)} ct ${input.diamond.shape} · ${input.diamond.color} ${input.diamond.clarity}`;

  console.log('[applyDiamondSelection] Price calculation:', {
    basePrice,
    diamondPrice,
    totalPrice,
    formattedBasePrice,
    formattedDiamondPrice,
    formattedTotalPrice
  });

  // NOTE: We do NOT store metafields anymore.
  // Diamond selection is temporary - only passed via URL params.
  // Selection is cleared when:
  // - User reloads the page
  // - User navigates to another product
  // - User returns to the product without diamond params in URL

  console.log('[applyDiamondSelection] Diamond selection completed successfully:', {
    productTitle,
    productHandle,
    variantId,
    totalPrice,
    diamondTitle: input.diamond.title,
    note: 'Selection stored in URL params only - not persisted to product metafields'
  });

  return {
    productTitle,
    productHandle,
    variantId,
    price: {
      basePrice,
      diamondPrice,
      totalPrice,
      formattedBasePrice,
      formattedDiamondPrice,
      formattedTotalPrice
    },
    diamond: {
      id: String(input.diamond.id),
      title: input.diamond.title,
      summary: diamondSummary
    },
    returnUrl: input.returnUrl
  };
}

