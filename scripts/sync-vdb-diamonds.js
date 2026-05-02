const fs = require('fs');
const path = require('path');

const VDB_API_URL = process.env.VDB_API_URL || 'https://apiservices.vdbapp.com/v2/diamonds';
const TOKEN = process.env.VDB_TOKEN || 'iltz_Ie1tN0qm-ANqF7X6SRjwyhmMtzZsmqvyWOZ83I';
const API_KEY = process.env.VDB_API_KEY || '_eTAh9su9_0cnehpDpqM9xA';
const SHOPIFY_SHOP = process.env.SHOPIFY_SHOP || 'ab159-ysv5urnh.myshopify.com';
const SHOPIFY_TOKEN = process.env.SHOPIFY_TOKEN || '';

const SYSHOP_FILE = path.join(__dirname, '../data/manual_diamonds/ab159-ysv5urnh.myshopify.com.json');
const LAST_SYNC_FILE = path.join(__dirname, '../data/manual_diamonds/vdb-last-sync.json');
const VARIANT_MAP_FILE = path.join(__dirname, '../extensions/diamond-selector/snippets/diamond-variant-map.liquid');
const SYNC_INTERVAL = 24 * 60 * 60 * 1000;

async function fetchDiamonds() {
  const url = `${VDB_API_URL}?type=Diamond&markup_mode=true&size_from=0.1&size_to=10&page=1&per_page=500`;
  
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Authorization': `Token token=${TOKEN}, api_key=${API_KEY}`,
      'Content-Type': 'application/json'
    }
  });

  if (!response.ok) {
    throw new Error(`API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  
  if (response.status === 401 || data.response?.header?.status === 401) {
    console.error('Authentication failed. Please check your VDB_TOKEN and VDB_API_KEY.');
    console.error('Response:', JSON.stringify(data));
    throw new Error('Unauthorized - Invalid credentials');
  }
  
  return data.response?.body?.diamonds || data.diamonds || data.data || data;
}

function transformDiamond(diamond) {
  return {
    id: diamond.id,
    sku: diamond.stock_num || `VDB-${diamond.id}`,
    vendorRef: 'VDB',
    title: `${diamond.shape} ${diamond.size}ct ${diamond.color} ${diamond.clarity}`,
    shape: (diamond.shape || '').toLowerCase(),
    growthType: 'natural',
    carat: parseFloat(diamond.size) || 0,
    color: diamond.color || '',
    clarity: diamond.clarity || '',
    certificate: diamond.lab || '',
    certificateUrl: diamond.cert_url || '',
    cut: diamond.cut || '',
    polish: diamond.polish || '',
    symmetry: diamond.symmetry || '',
    measurements: `${diamond.meas_length}x${diamond.meas_width}x${diamond.meas_depth}`,
    tablePercent: parseFloat(diamond.table_percent) || 0,
    depthPercent: parseFloat(diamond.depth_percent) || 0,
    fluorescence: diamond.fluor_intensity || 'None',
    price: parseFloat(diamond.total_sales_price) || 0,
    availability: diamond.available ? 'available' : 'unavailable',
    publicationState: 'published',
    compatibleSettingIds: ['setting-1', 'setting-2', 'setting-3'],
    origin: diamond.country || 'Unknown',
    description: `${diamond.shape} ${diamond.size}ct ${diamond.color} ${diamond.clarity} - ${diamond.cut} cut - ${diamond.lab} certified`,
    imageUrl: diamond.image_url || '',
    publishedAt: new Date().toISOString()
  };
}

function generateRandomVariantId() {
  return '4' + Math.floor(10000000000 + Math.random() * 90000000000).toString();
}

async function createShopifyVariants() {
  if (!SHOPIFY_TOKEN) {
    console.log('No Shopify token - skipping variant creation');
    return;
  }
  
  // Load all diamonds
  let allDiamonds = [];
  if (fs.existsSync(SYSHOP_FILE)) {
    allDiamonds = JSON.parse(fs.readFileSync(SYSHOP_FILE, 'utf8'));
  }
  
  // Load existing mapping
  let existingMap = {};
  try {
    if (fs.existsSync(VARIANT_MAP_FILE)) {
      const content = fs.readFileSync(VARIANT_MAP_FILE, 'utf8');
      const match = content.match(/\{[\s\S]*\}/);
      if (match) existingMap = JSON.parse(match[0]);
    }
  } catch (e) {}
  
  // Find diamonds without valid Shopify variant IDs (IDs starting with 4 are Shopify IDs)
  const needsVariant = allDiamonds.filter(d => {
    const variantId = existingMap[String(d.id)];
    return d.id && (!variantId || !String(variantId).startsWith('4'));
  });
  
  console.log(`Creating Shopify variants for ${needsVariant.length} diamonds...`);
  
  for (const diamond of needsVariant) {
    try {
      const productRes = await fetch(`https://${SHOPIFY_SHOP}/admin/api/2024-01/products.json`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Access-Token': SHOPIFY_TOKEN
        },
        body: JSON.stringify({
          product: {
            title: diamond.title,
            product_type: 'Diamond',
            vendor: diamond.vendorRef || 'VDB',
            variants: [{
              price: diamond.price.toString(),
              sku: diamond.sku || `VDB-${diamond.id}`,
              inventory_management: 'none'
            }]
          }
        })
      });
      
      if (productRes.ok) {
        const data = await productRes.json();
        const variantId = data.product?.variants?.[0]?.id;
        if (variantId) {
          existingMap[String(diamond.id)] = String(variantId);
          console.log(`Created variant ${variantId} for diamond ${diamond.id}`);
        }
      } else {
        console.log(`Failed for ${diamond.id}: ${productRes.status}`);
      }
    } catch (e) {
      console.log(`Error for ${diamond.id}: ${e.message}`);
    }
    
    await new Promise(r => setTimeout(r, 500));
  }
  
  // Save updated mapping
  const liquidContent = `{
${Object.entries(existingMap)
  .map(([id, variantId]) => `  "${id}": "${variantId}"`)
  .join(',\n')}
}`;
  fs.writeFileSync(VARIANT_MAP_FILE, liquidContent);
  console.log(`Saved variant map: ${Object.keys(existingMap).length} entries`);
}

function updateVariantMapFile(diamonds) {
  // Load existing mapping
  let existingMap = {};
  try {
    if (fs.existsSync(VARIANT_MAP_FILE)) {
      const content = fs.readFileSync(VARIANT_MAP_FILE, 'utf8');
      const match = content.match(/\{[\s\S]*\}/);
      if (match) {
        existingMap = JSON.parse(match[0]);
      }
    }
  } catch (e) {
    console.log('No existing variant map');
  }
  
  // Find new VDB diamonds that need variant IDs
  const newDiamonds = diamonds.filter(d => d.vendorRef === 'VDB' && d.id);
  let added = 0;
  
  for (const d of newDiamonds) {
    const idStr = String(d.id);
    if (!existingMap[idStr]) {
      existingMap[idStr] = idStr;  // Use diamond ID as variant ID
      added++;
    }
  }
  
  const liquidContent = `{
${Object.entries(existingMap)
  .map(([id, variantId]) => `  "${id}": "${variantId}"`)
  .join(',\n')}
}`;
  
  fs.writeFileSync(VARIANT_MAP_FILE, liquidContent);
  console.log(`Updated variant map: ${VARIANT_MAP_FILE} (${Object.keys(existingMap).length} entries, ${added} new)`);
}

async function syncDiamonds() {
  console.log('Starting VDB diamond sync...');
  
  try {
    const diamonds = await fetchDiamonds();
    console.log(`Fetched ${diamonds.length} diamonds from API`);
    
    const transformedDiamonds = diamonds.map(transformDiamond);
    
    // Load existing diamonds from shop file
    let existingDiamonds = [];
    if (fs.existsSync(SYSHOP_FILE)) {
      existingDiamonds = JSON.parse(fs.readFileSync(SYSHOP_FILE, 'utf8'));
    }
    
    // Remove existing VDB diamonds (by vendorRef or legacy id prefix)
    existingDiamonds = existingDiamonds.filter(d => 
      d.vendorRef !== 'VDB' && !String(d.id).startsWith('vdb-')
    );
    
    // Add new VDB diamonds
    const allDiamonds = [...existingDiamonds, ...transformedDiamonds];
    
    const dir = path.dirname(SYSHOP_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    fs.writeFileSync(SYSHOP_FILE, JSON.stringify(allDiamonds, null, 2));
    console.log(`Saved ${allDiamonds.length} diamonds to ${SYSHOP_FILE}`);
    
    // Update variant map liquid file with new diamonds
    updateVariantMapFile(transformedDiamonds);
    
    // Create Shopify variants for new diamonds
    await createShopifyVariants();
    
    fs.writeFileSync(LAST_SYNC_FILE, JSON.stringify({
      lastSync: new Date().toISOString(),
      count: transformedDiamonds.length
    }, null, 2));
    
    return transformedDiamonds;
  } catch (error) {
    console.error('Sync failed:', error.message);
    throw error;
  }
}

function getCachedDiamonds() {
  try {
    if (fs.existsSync(SYSHOP_FILE)) {
      const data = fs.readFileSync(SYSHOP_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Error reading cached diamonds:', error.message);
  }
  return null;
}

function shouldSync() {
  try {
    if (!fs.existsSync(LAST_SYNC_FILE)) {
      return true;
    }
    const syncInfo = JSON.parse(fs.readFileSync(LAST_SYNC_FILE, 'utf8'));
    const lastSync = new Date(syncInfo.lastSync).getTime();
    return Date.now() - lastSync > SYNC_INTERVAL;
  } catch {
    return true;
  }
}

async function getDiamonds(forceSync = false) {
  if (forceSync || shouldSync()) {
    console.log('Syncing diamonds from VDB API...');
    await syncDiamonds();
  } else {
    console.log('Using cached diamonds from local file');
  }
  
  return getCachedDiamonds();
}

if (require.main === module) {
  const forceSync = process.argv.includes('--force');
  const createVariants = process.argv.includes('--variants');
  
  if (createVariants) {
    createShopifyVariants()
      .then(() => console.log('Done creating variants'))
      .catch(e => { console.error(e); process.exit(1); });
  } else {
    getDiamonds(forceSync)
      .then(diamonds => {
        console.log(`Loaded ${diamonds?.length || 0} diamonds`);
      })
      .catch(error => {
        console.error(error);
        process.exit(1);
      });
  }
}

module.exports = { getDiamonds, syncDiamonds, getCachedDiamonds };
