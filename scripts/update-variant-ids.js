const fs = require('fs');
const path = require('path');

// Load environment variables from .env.local
function loadEnv() {
  const envPath = path.join(__dirname, '..', '.env.local');
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    content.split('\n').forEach(line => {
      const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
      if (match) {
        const key = match[1];
        let value = match[2] || '';
        if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
        if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1);
        process.env[key] = value;
      }
    });
  }
}

loadEnv();

const SHOP = process.env.SHOPIFY_STORE_DOMAIN || 'ab159-ysv5urnh.myshopify.com';
const ACCESS_TOKEN = process.env.SHOPIFY_ADMIN_ACCESS_TOKEN;

async function fetchShopifyVariants() {
  console.log(`Fetching variants from Shopify for ${SHOP}...`);
  
  const query = `
    query {
      products(first: 10, query: "title:'Diamond Selection (Hidden)'") {
        nodes {
          id
          title
          variants(first: 250) {
            nodes {
              id
              sku
              title
            }
          }
        }
      }
    }
  `;

  const response = await fetch(`https://${SHOP}/admin/api/2026-04/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': ACCESS_TOKEN
    },
    body: JSON.stringify({ query })
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Shopify API error: ${response.status} ${text}`);
  }

  const data = await response.json();
  const products = data.data?.products?.nodes || [];
  
  if (products.length === 0) {
    throw new Error("Hidden Diamond Product not found in Shopify.");
  }

  let allVariants = [];
  products.forEach(p => {
      allVariants = allVariants.concat(p.variants.nodes);
  });

  return allVariants;
}

async function run() {
  try {
    if (!ACCESS_TOKEN) {
      throw new Error("SHOPIFY_ADMIN_ACCESS_TOKEN missing in .env.local");
    }

    const variants = await fetchShopifyVariants();
    console.log(`Found ${variants.length} total variants across all hidden products.`);

    const variantMap = {};
    variants.forEach(v => {
      if (v.sku) {
        variantMap[v.sku] = v.id;
        const coreId = v.sku.replace('DIAMOND-', '').replace('MANUAL-', '');
        variantMap[coreId] = v.id;
      }
      if (v.title && v.title !== 'Default Title') {
          variantMap[v.title] = v.id;
      }
    });

    const shopFilePath = path.join(__dirname, '..', 'data', 'manual_diamonds', `${SHOP}.json`);
    if (!fs.existsSync(shopFilePath)) {
      throw new Error(`Shop data file not found: ${shopFilePath}`);
    }

    const diamonds = JSON.parse(fs.readFileSync(shopFilePath, 'utf8'));
    let updatedCount = 0;

    diamonds.forEach(d => {
      // Priority: 
      // 1. Match by SKU
      // 2. Match by ID
      const vid = variantMap[d.sku] || variantMap[d.id];
      if (vid && d.variantId !== vid) {
        d.variantId = vid;
        updatedCount++;
      }
    });

    if (updatedCount > 0) {
      fs.writeFileSync(shopFilePath, JSON.stringify(diamonds, null, 2));
      console.log(`Successfully updated ${updatedCount} diamonds with current variant IDs in ${shopFilePath}`);
    } else {
      console.log("No updates needed. All diamonds in JSON already have matching variant IDs from Shopify.");
    }

    // Specifically check for manual-mitesh
    const mitesh = diamonds.find(d => d.id === 'manual-mitesh');
    if (mitesh) {
        console.log(`Status for 'manual-mitesh': variantId=${mitesh.variantId || 'MISSING'}`);
    }

  } catch (error) {
    console.error('Update failed:', error);
  }
}

run();
