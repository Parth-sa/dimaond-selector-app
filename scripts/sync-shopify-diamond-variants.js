const fs = require("fs");
const path = require("path");

function loadEnv() {
  const envPath = path.join(__dirname, "..", ".env.local");
  if (!fs.existsSync(envPath)) {
    return;
  }

  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (!match) continue;
    const key = match[1];
    let value = match[2] || "";
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1);
    process.env[key] = value;
  }
}

loadEnv();

const SHOP = process.env.SHOPIFY_STORE_DOMAIN || process.env.SHOPIFY_DEV_STORE_URL || "ab159-ysv5urnh.myshopify.com";
const ACCESS_TOKEN = process.env.SHOPIFY_ADMIN_ACCESS_TOKEN;
const SHOP_FILE = path.join(__dirname, "..", "data", "manual_diamonds", `${SHOP}.json`);

if (!ACCESS_TOKEN) {
  throw new Error("Missing SHOPIFY_ADMIN_ACCESS_TOKEN in .env.local");
}

if (!fs.existsSync(SHOP_FILE)) {
  throw new Error(`Diamond file not found: ${SHOP_FILE}`);
}

async function adminGraphql(query, variables) {
  const response = await fetch(`https://${SHOP}/admin/api/2026-04/graphql.json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": ACCESS_TOKEN
    },
    body: JSON.stringify({ query, variables })
  });

  const payload = await response.json();
  if (!response.ok || payload.errors) {
    throw new Error(`GraphQL error: ${JSON.stringify(payload.errors || payload)}`);
  }

  return payload.data;
}

async function adminRest(method, endpoint, body) {
  const response = await fetch(`https://${SHOP}/admin/api/2026-04${endpoint}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": ACCESS_TOKEN
    },
    body: body ? JSON.stringify(body) : undefined
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(`REST error ${response.status}: ${JSON.stringify(payload)}`);
  }

  return payload;
}

function numericVariantId(gidOrNumeric) {
  const value = String(gidOrNumeric || "").trim();
  if (!value) return "";
  const match = value.match(/(\d+)$/);
  return match ? match[1] : value;
}

async function fetchExistingDiamondVariants() {
  const data = await adminGraphql(`
    query ExistingDiamonds {
      products(first: 100, query: "tag:diamond") {
        nodes {
          id
          title
          handle
          tags
          variants(first: 50) {
            nodes {
              id
              title
              sku
              price
            }
          }
        }
      }
    }
  `);

  const bySku = new Map();
  const products = data.products.nodes || [];
  for (const product of products) {
    for (const variant of product.variants.nodes || []) {
      if (variant.sku) {
        bySku.set(String(variant.sku).trim(), {
          variantId: numericVariantId(variant.id),
          productTitle: product.title,
          variantTitle: variant.title
        });
      }
    }
  }

  return bySku;
}

async function createDiamondProduct(diamond) {
  const productPayload = {
    product: {
      title: diamond.title,
      body_html: diamond.description || diamond.title,
      vendor: diamond.vendorRef || "Diamond Selector",
      product_type: "Diamond",
      tags: ["app-managed", "diamond", "manual"].join(", "),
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

  const payload = await adminRest("POST", "/products.json", productPayload);
  const variantId = payload?.product?.variants?.[0]?.id;
  if (!variantId) {
    throw new Error(`Created product for ${diamond.title} but no variant ID was returned.`);
  }

  return String(variantId);
}

async function run() {
  const diamonds = JSON.parse(fs.readFileSync(SHOP_FILE, "utf8").replace(/^\uFEFF/, ""));
  const existingBySku = await fetchExistingDiamondVariants();

  let reusedCount = 0;
  let createdCount = 0;
  const updates = [];

  for (const diamond of diamonds) {
    const sku = String(diamond.sku || "").trim();
    if (!sku) {
      continue;
    }

    const existing = existingBySku.get(sku);
    if (existing) {
      const nextVariantId = existing.variantId;
      if (String(diamond.variantId || "") !== nextVariantId) {
        diamond.variantId = nextVariantId;
        updates.push(`${diamond.title}: reused ${nextVariantId}`);
      }
      reusedCount += 1;
      continue;
    }

    const createdVariantId = await createDiamondProduct(diamond);
    diamond.variantId = createdVariantId;
    existingBySku.set(sku, { variantId: createdVariantId, productTitle: diamond.title, variantTitle: "Default" });
    updates.push(`${diamond.title}: created ${createdVariantId}`);
    createdCount += 1;
  }

  fs.writeFileSync(SHOP_FILE, JSON.stringify(diamonds, null, 2));

  console.log(`Reused existing variants: ${reusedCount}`);
  console.log(`Created missing variants: ${createdCount}`);
  for (const line of updates) {
    console.log(line);
  }
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
