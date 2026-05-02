# Buy Now Button - Direct Checkout Flow

## Changes Made

### ✅ Switched from Draft Orders to Direct Cart Addition

**Previous Approach:** Used Draft Orders via Admin API (required backend server, caused 500 errors)

**New Approach:** Uses Shopify's AJAX Cart API (`/cart/add.js`) to add product with custom properties and redirect directly to checkout

**Benefits:**
- ✅ No backend server required
- ✅ Works entirely from the theme extension
- ✅ Instant checkout redirect
- ✅ No permission scope issues
- ✅ Custom diamond details stored as line item properties

---

## How It Works

1. User clicks "Buy Now" button
2. Product variant is added to cart via `/cart/add.js`
3. Diamond configuration is stored as **cart line item properties**:
   - Diamond ID
   - Diamond Summary (carat, shape, color, clarity)
   - Diamond Carat
   - Diamond Shape  
   - Diamond Color
   - Diamond Clarity
   - Diamond Origin
   - Diamond Price
   - Setting Handle
4. User is **immediately redirected to `/checkout`**

---

## Files Modified

1. **`extensions/diamond-selector/blocks/diamond-selector-entry.liquid`**
   - Replaced draft order API call with `/cart/add.js` AJAX call
   - Added direct redirect to `/checkout`
   - Improved error handling for cart operations
   - Extracts diamond details from URL parameters

---

## Testing Checklist

- [ ] Deploy the updated theme extension
- [ ] Visit a product page with the diamond selector
- [ ] Select a diamond from the selector
- [ ] Click "Buy Now" button
- [ ] Verify you're redirected to checkout with the product in cart
- [ ] Check that line item properties contain diamond details
- [ ] Verify order can be completed successfully

---

## Notes

### Line Item Properties
The diamond configuration is stored as **properties** on the cart line item. These will appear:
- In the cart page
- In the checkout
- On the final order in Shopify admin
- On fulfillment orders sent to suppliers

### Custom Pricing
If you need custom pricing (diamond price + setting price), you'll need to:
1. Use **Draft Orders** (requires fixing the backend issues)
2. OR use **Shopify Functions** for cart/checkout transforms
3. OR adjust the variant price beforehand via Admin API

For now, the product's base variant price will be used at checkout.

---

## Previous Issues (Resolved)

### Draft Order 500 Error
**Root Cause:** Missing `write_orders` permission scope + backend server not running

**Resolution:** Eliminated draft order approach entirely in favor of direct cart addition

### JSON Parsing Error  
**Root Cause:** Server returning HTML error page instead of JSON

**Resolution:** No longer applicable - using cart API which always returns JSON

---
