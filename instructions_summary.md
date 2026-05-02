## Next Steps Summary

1. Replace the current src/components/storefront/selector-shell.tsx with the hook-based version supplied earlier (uses useCallback/useMemo, removes useEffectEvent, and guards async helpers). Delete any existing .tsx.bak copy afterward.

2. Update both Shopify API routes (src/app/api/shopify/bootstrap/route.ts and src/app/api/shopify/products/route.ts) so that after 
esolveShopifyRequestContext(... { required: true }) you validate context with:
   `	s
   if (!context) {
     throw new Error( Unable to resolve Shopify request context.);
   }
   `
   This eliminates the TS18047 errors before accessing context.installation or context.shop.
11