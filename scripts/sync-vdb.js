const fs = require('fs');
const path = require('path');
const https = require('https');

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
const VDB_TOKEN = process.env.VDB_TOKEN;
const VDB_API_KEY = process.env.VDB_API_KEY;

if (!VDB_TOKEN || !VDB_API_KEY) {
  console.error('VDB_TOKEN or VDB_API_KEY missing in .env.local');
  process.exit(1);
}

async function fetchVdbDiamonds() {
  console.log('Fetching diamonds from VDB...');
  
  // Example VDB search params
  const params = new URLSearchParams({
    'page_size': '100', // Limiting for now
    'markup_mode': 'true'
  });

  const response = await fetch(`https://www.vdbapp.com/api/v3/diamonds?${params.toString()}`, {
    headers: {
      'Authorization': `Token token=${VDB_TOKEN}, api_key=${VDB_API_KEY}`
    }
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`VDB API error: ${response.status} ${text}`);
  }

  const data = await response.json();
  return data.response.body.diamonds || [];
}

function mapVdbToDiamondRecord(vdb) {
  return {
    id: String(vdb.id),
    sku: vdb.stock_num || `VDB-${vdb.id}`,
    vendorRef: 'vdb',
    title: `${vdb.carat} ct ${vdb.shape} ${vdb.color} ${vdb.clarity}`,
    shape: (vdb.shape || 'round').toLowerCase(),
    growthType: (vdb.lab_growth || '').toLowerCase().includes('lab') ? 'lab-grown' : 'natural',
    carat: parseFloat(vdb.carat) || 0,
    color: vdb.color || '',
    clarity: vdb.clarity || '',
    certificate: vdb.lab || '',
    certificateUrl: vdb.cert_url || '',
    imageUrl: vdb.image_url || '',
    cut: vdb.cut || '',
    polish: vdb.polish || '',
    symmetry: vdb.symmetry || '',
    measurements: vdb.meas_length && vdb.meas_width ? `${vdb.meas_length}x${vdb.meas_width}x${vdb.meas_depth || 0}` : '',
    tablePercent: parseFloat(vdb.table_percent) || 0,
    depthPercent: parseFloat(vdb.depth_percent) || 0,
    fluorescence: vdb.fluor_intensity || '',
    price: parseFloat(vdb.price) || 0,
    availability: 'available',
    publicationState: 'published',
    compatibleSettingIds: [],
    accentColor: '#b08a4d',
    cardCaption: `${vdb.carat} ct · ${vdb.color} ${vdb.clarity}`,
    origin: vdb.origin || '',
    description: vdb.description || '',
    publishedAt: new Date().toISOString()
  };
}

async function updateShopifyHiddenProduct(diamonds) {
  if (!ACCESS_TOKEN) {
    console.warn('No SHOPIFY_ADMIN_ACCESS_TOKEN found, skipping Shopify update.');
    return;
  }

  console.log(`Updating Shopify hidden product variants...`);

  // 1. Find all potential hidden products
  const query = `
    query {
      products(first: 5, query: "title:'Diamond Selection (Hidden)'") {
        nodes {
          id
          title
          variants(first: 250) {
            nodes {
              id
              sku
            }
          }
        }
      }
    }
  `;

  const searchResponse = await fetch(`https://${SHOP}/admin/api/2026-04/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': ACCESS_TOKEN
    },
    body: JSON.stringify({ query })
  });

  const searchData = await searchResponse.json();
  const products = searchData.data?.products?.nodes || [];

  if (products.length === 0) {
    console.log('No hidden diamond products found.');
    return;
  }

  console.log(`Found ${products.length} hidden product(s).`);

  const variantIdMap = {};
  products.forEach(product => {
      product.variants.nodes.forEach(v => {
          if (v.sku) {
              variantIdMap[v.sku] = v.id;
          }
          if (v.title) {
              // In the hidden product, title is often the diamond ID
              variantIdMap[v.title] = v.id;
          }
      });
  });

  // Reconcile variantIds for all diamonds in the shop (including manual ones)
  const shopOutputPath = path.join(__dirname, '..', 'data', 'manual_diamonds', `${SHOP}.json`);
  if (fs.existsSync(shopOutputPath)) {
      const allDiamonds = JSON.parse(fs.readFileSync(shopOutputPath, 'utf8'));
      let updateCount = 0;
      allDiamonds.forEach(d => {
          // Flexible matching:
          // 1. Direct SKU match
          // 2. Direct ID match (against variant SKU or Title)
          // 3. Search for variants that contain the ID in their SKU
          let vid = variantIdMap[d.sku] || variantIdMap[d.id];
          
          if (!vid) {
              // Fallback: look for any variant SKU that contains the diamond ID
              const matchingSku = Object.keys(variantIdMap).find(sku => 
                  sku.includes(d.id) || (d.sku && sku.includes(d.sku))
              );
              if (matchingSku) vid = variantIdMap[matchingSku];
          }

          if (vid && d.variantId !== vid) {
              d.variantId = vid;
              updateCount++;
          }
      });
      if (updateCount > 0) {
          fs.writeFileSync(shopOutputPath, JSON.stringify(allDiamonds, null, 2));
          console.log(`Updated ${updateCount} diamonds with Shopify variant IDs in ${SHOP}.json`);
      }
  }

  // Update current VDB records in memory
  diamonds.forEach(d => {
    const vid = variantIdMap[d.sku] || variantIdMap[d.id] || variantIdMap[`DIAMOND-${d.id}`] || variantIdMap[`MANUAL-${d.id}`];
    if (vid) {
      d.variantId = vid;
    }
  });
}

async function run() {
  try {
    const vdbDiamonds = await fetchVdbDiamonds();
    console.log(`Fetched ${vdbDiamonds.length} diamonds from VDB.`);

    const records = vdbDiamonds.map(mapVdbToDiamondRecord);

    await updateShopifyHiddenProduct(records);

    const outputPath = path.join(__dirname, '..', 'data', 'manual_diamonds', 'vdb-inventory.json');
    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    fs.writeFileSync(outputPath, JSON.stringify(records, null, 2));
    console.log(`Saved ${records.length} records to ${outputPath}`);
    
    // Also update averi shop data if needed
    const shopOutputPath = path.join(__dirname, '..', 'data', 'manual_diamonds', `${SHOP}.json`);
    // Merge or overwrite? Let's merge
    let currentData = [];
    if (fs.existsSync(shopOutputPath)) {
      currentData = JSON.parse(fs.readFileSync(shopOutputPath, 'utf8'));
    }
    
    const mergedData = [...currentData];
    records.forEach(newRec => {
      const idx = mergedData.findIndex(r => r.id === newRec.id);
      if (idx >= 0) mergedData[idx] = newRec;
      else mergedData.push(newRec);
    });

    fs.writeFileSync(shopOutputPath, JSON.stringify(mergedData, null, 2));
    console.log(`Merged data into ${shopOutputPath}`);

  } catch (error) {
    console.error('Sync failed:', error);
  }
}

run();
