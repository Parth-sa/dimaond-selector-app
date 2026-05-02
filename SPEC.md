# Shopify Diamond Selector

## Overview
- Build a two-surface Shopify app:
  - Merchant-facing embedded admin app for catalog, merchandising, storefront controls, and configured-order review.
  - Shopper-facing standalone diamond selector for browsing, validating, and purchasing a ring + diamond combination as one configured product.
- Use a mock-backed implementation first so the UI, routes, and API contracts are real even before vendor sync and Shopify APIs are wired.
- Treat the current implementation as a foundation for a production Shopify app, not as a throwaway static prototype.

## Product Surfaces

### 1. Embedded Admin App
- Surface: Shopify admin embedded app.
- UX direction: Polaris-first, task-focused, App Bridge compatible.
- Primary merchant job: catalog + merchandising control.
- Required routes:
  - `/` -> App Home
  - `/diamonds` -> Diamond catalog
  - `/merchandising` -> Compatibility and pricing rules
  - `/storefront` -> Selector page configuration and publish state
  - `/configured-orders` -> Review configured product orders

### 2. Storefront Selector
- Surface: standalone selector page exposed through the app and designed to be linked from a theme app extension block.
- Primary shopper flow:
  - Browse diamonds
  - Apply filters
  - Open detail view
  - Select a diamond for a setting
  - Validate configuration
  - Create or reuse one configured product
  - Add the configured product to cart
- Preserve selected setting context throughout the flow so pricing and compatibility stay visible.

## Technical Direction

### App Stack
- Framework: Next.js App Router + TypeScript.
- Admin shell:
  - App Bridge script loaded for embedded-app compatibility.
  - Polaris web components used for page framing and admin surface structure.
- Storefront shell:
  - Custom premium UI with serif display typography, dense product cards, sticky summary, mobile filter sheet, and a detail drawer.

### App Proxy Contract
- Use one proxy-style root:
  - `/apps/diamond-selector/search`
  - `/apps/diamond-selector/diamonds/:id`
  - `/apps/diamond-selector/configurations`
  - `/apps/diamond-selector/configured-products`
- Add a local mock cart endpoint for demo flow verification.

### Theme App Extension
- Include a minimal theme app extension scaffold that can act as the storefront entry point.
- The extension block should deep-link to the selector page with a chosen setting handle.

## Domain Model

### Core Types
- `DiamondRecord`
  - Diamond identity, grading, measurements, price, availability, publication state, compatible settings, and storefront presentation metadata.
- `SettingRecord`
  - Ring/setting metadata, pricing baseline, published state, allowed diamond types, and carat constraints.
- `MerchandisingRule`
  - Rules for compatibility, price adjustments, and featured merchandising behavior.
- `ConfigurationDraft`
  - Result of validating a setting + diamond pair before creating a configured product.
- `ConfiguredProduct`
  - Final purchasable product object representing one setting + one diamond combination.
- `SyncStatus`
  - Vendor sync status, last sync date, totals, and health state.

### Supporting Types
- `StorefrontSettings`
- `ConfiguredOrderRecord`
- `MockCartSummary`
- `DiamondSearchQuery`
- `DiamondSearchResponse`

## Admin UX Requirements

### App Home
- Show setup readiness, vendor sync health, storefront publish status, and key commercial metrics.
- Include quick actions for reviewing diamonds, storefront preview, and merchandising rules.
- Keep the layout concise and card-based rather than marketing-heavy.

### Diamonds
- Filterable inventory view with:
  - Search
  - Type
  - Availability
  - Publish status
  - Sort
- Show:
  - Carat
  - Color
  - Clarity
  - Certificate
  - Price
  - Compatibility count
  - Publication state
- Support local mock bulk actions for publish/unpublish.
- Keep filter state in the URL.

### Merchandising
- Show compatibility rules by setting.
- Allow local mock toggles for active/inactive rules.
- Provide a live compatibility preview for a selected setting + diamond.
- Surface surcharge logic and validation warnings clearly.

### Storefront
- Manage selector hero copy, highlight points, default sort, and publish state.
- Show deep links and preview links for each published setting.
- Surface app proxy endpoints and theme extension entry status.

### Configured Orders
- Show mock order history for generated configured products.
- Allow search and status filtering.
- Make it easy to trace order -> configured product -> setting -> diamond.

## Storefront UX Requirements

### Layout
- Premium standalone page with:
  - Hero/header area tied to the active setting
  - Sticky desktop filter rail
  - Mobile filter sheet
  - Result grid/list
  - Detail drawer
  - Sticky selection summary

### Shopper Flow
- Setting context is selected via URL or selector controls.
- Results load from the proxy-style search endpoint.
- Detail drawer loads full diamond data and compatibility summary.
- Selecting a diamond creates a configuration draft.
- Creating a configured product must be idempotent for the same setting + diamond pair.
- Add-to-cart uses a mock cart endpoint in this first implementation.

### States
- Loading
- Empty
- Validation error
- API error
- Selection success
- Cart success

## Data + Business Rules
- Only published and available diamonds appear in storefront search.
- Compatibility depends on:
  - Published setting
  - Allowed diamond type
  - Carat limits
  - Explicit compatible setting IDs
- Configured product pricing:
  - Base setting price
  - Diamond price
  - Merchandising surcharge when applicable
- Configured product generation must reuse the same generated record for repeated requests with the same combination.

## Implementation File Targets
- `package.json`
- `postcss.config.js`
- `src/app/layout.tsx`
- `src/app/globals.css`
- `src/app/(admin)/layout.tsx`
- `src/app/(admin)/page.tsx`
- `src/app/(admin)/diamonds/page.tsx`
- `src/app/(admin)/merchandising/page.tsx`
- `src/app/(admin)/storefront/page.tsx`
- `src/app/(admin)/configured-orders/page.tsx`
- `src/app/apps/diamond-selector/selector/page.tsx`
- `src/app/apps/diamond-selector/search/route.ts`
- `src/app/apps/diamond-selector/diamonds/[id]/route.ts`
- `src/app/apps/diamond-selector/configurations/route.ts`
- `src/app/apps/diamond-selector/configured-products/route.ts`
- `src/app/api/mock-cart/route.ts`
- `src/components/admin/*`
- `src/components/storefront/*`
- `src/lib/types.ts`
- `src/lib/mock-data.ts`
- `src/lib/diamond-selector.ts`
- `extensions/diamond-selector/*`

## Acceptance Criteria
- Admin app renders all five planned routes with a Shopify-native structure.
- Diamond catalog filtering works and keeps state in the URL.
- Merchandising preview blocks invalid setting + diamond combinations.
- Storefront selector loads mock data from proxy-style endpoints, not inline-only state.
- Detail drawer, sticky summary, and mobile filters work as part of the shopper flow.
- Configured product creation is idempotent.
- Mock add-to-cart completes the full happy path.
- Theme app extension scaffold exists and points to the selector entry flow.

## Initial Non-Goals
- Real Shopify auth
- Real vendor inventory sync
- Real Shopify product creation
- Real storefront cart mutation
- Real database persistence

These will be represented by mock-backed services and explicit extension points in the first implementation.
