# Custom Pricing Setup - Draft Orders

## Why Draft Orders?

Shopify's Cart API (`/cart/add.js`) **cannot set custom prices**. It only uses the variant's base price.

To charge **diamond price + setting price**, you must use the **Draft Orders API**, which allows:
- ✅ Custom line item pricing
- ✅ Custom product details
- ✅ Direct payment page redirect
- ✅ Full order metadata

---

## What Changed

### Backend (`src/app/apps/diamond-selector/draft-order/route.ts`)
- ✅ Added `write_orders` scope validation
- ✅ Better error messages for missing permissions
- ✅ Validates setting exists before creating order
- ✅ More detailed logging for debugging

### App Configuration (`shopify.app.toml`)
- ✅ Added `write_orders` to required scopes

### Frontend (`extensions/diamond-selector/blocks/diamond-selector-entry.liquid`)
- ✅ Uses draft order API for custom pricing
- ✅ Redirects to payment/invoice URL
- ✅ Better error handling for non-JSON responses

---

## ⚠️ CRITICAL: You MUST Reinstall the App

The `write_orders` scope was added. Until you reinstall, draft order creation will fail.

### Step 1: Start Your Dev Server

The app proxy forwards requests to your Next.js app. **The app must be running.**

```bash
# In your project directory
shopify app dev
```

This will:
- Start your Next.js dev server
- Create a tunnel URL (e.g., `https://abc123.ngrok-free.app`)
- Update your app configuration automatically

### Step 2: Reinstall with New Scopes

**Option A: Automatic (Recommended)**
When you run `shopify app dev`, it will prompt you to reinstall if scopes changed. Accept the prompt.

**Option B: Manual**
1. Go to your Shopify admin: `https://ab159-ysv5urnh.myshopify.com/admin/apps`
2. Find "Diamond Selector" app
3. Click "Uninstall"
4. Run `shopify app dev` again
5. Click "Install app" when prompted

### Step 3: Verify Scopes

After installation, check the granted scopes include:
- ✅ `read_products`
- ✅ `write_products`
- ✅ `read_orders`
- ✅ `write_orders` ← **This is the new one!**

---

## How It Works Now

1. User selects diamond on product page
2. Clicks "Buy Now — $1,320.00" (custom total price)
3. Frontend calls `/apps/diamond-selector/draft-order` via app proxy
4. Backend:
   - Validates `write_orders` scope
   - Fetches product from Shopify
   - Creates draft order with **custom price** (diamond + setting)
   - Adds diamond details as custom attributes
5. Frontend receives invoice URL
6. User is **redirected to payment page** with custom order
7. User completes checkout with the custom pricing

---

## What the Customer Sees

### Payment Page Shows:
- **Product:** "The Collection Snowboard Liquid + 2.00 ct oval · D VS1"
- **Price:** $1,320.00 (diamond $500 + setting $820)
- **Custom Attributes:**
  - Diamond Details: 2.00 ct oval · D VS1
  - Diamond Price: $500.00
  - Setting Price: $820.00
  - Total Price: $1,320.00
  - Diamond ID: manual-mitesh
  - Setting Handle: solstice-signet

---

## Troubleshooting

### Error: "Missing 'write_orders' permission"
**Fix:** Reinstall the app (see Step 2 above)

### Error: "Server returned an invalid response"
**Cause:** App is not running or not accessible
**Fix:** Run `shopify app dev` and ensure it's healthy

### Error: "No Shopify installation found"
**Cause:** App was uninstalled or installation file is missing
**Fix:** Reinstall the app

### Error: "Product handle not found"
**Cause:** The product handle doesn't exist in Shopify
**Fix:** Verify the product exists in your Shopify admin

### Error: "Setting not found"
**Cause:** Invalid or missing `settingHandle`
**Fix:** Check `diamond-selector-entry.liquid` block settings

---

## Testing Checklist

- [ ] Run `shopify app dev`
- [ ] Reinstall app with new scopes
- [ ] Visit a product page with diamond selector
- [ ] Select a diamond
- [ ] Click "Buy Now" button
- [ ] Verify redirect to payment page
- [ ] Check custom price is correct (diamond + setting)
- [ ] Verify diamond details appear in order
- [ ] Complete checkout successfully

---

## Files Modified

1. `shopify.app.toml` - Added `write_orders` scope
2. `src/app/apps/diamond-selector/draft-order/route.ts` - Improved error handling
3. `extensions/diamond-selector/blocks/diamond-selector-entry.liquid` - Uses draft order API
4. `.env.local` - Updated scopes (for reference)

---

## Important Notes

### Dev Server Must Be Running
The app proxy forwards `/apps/diamond-selector/*` to your Next.js app. If the app isn't running, you'll get HTML error pages.

For **production**, you'll need to:
- Deploy your Next.js app (Vercel, Railway, etc.)
- Update `application_url` in `shopify.app.toml` to your production URL

### Draft Orders vs Cart
- **Draft Orders** create a separate order record with custom pricing
- Customer is redirected to a **payment invoice page**, not the regular cart
- The order appears in Shopify admin under **Orders** (not Draft Orders after completion)

### Pricing Calculation
```
Total Price = Diamond Price + Setting Base Price
```
This is calculated in the backend and set directly on the draft order line item.
