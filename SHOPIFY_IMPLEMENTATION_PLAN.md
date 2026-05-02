# Shopify Diamond Selector Implementation Plan

## Overview

This project is a Shopify app built with Next.js, TypeScript, and a theme app extension. It is not a Django application. The implementation should stay aligned with Shopify primitives:

- Storefront product-page app block
- App proxy for storefront routing
- Server-rendered selector page
- Product metafields for selected diamond state
- App route handlers for data and selection flows

The current codebase already includes the core selector experience. The remaining work is mostly around data quality, filtering, inventory management, and Shopify-specific persistence.

## Current Structure

- Storefront app block: `extensions/diamond-selector/blocks/diamond-selector-entry.liquid`
- Block styling: `extensions/diamond-selector/assets/diamond-selector.css`
- Selector page: `src/app/apps/diamond-selector/selector/page.tsx`
- Selector UI shell: `src/components/selector/selector-shell.tsx`
- Diamond cards: `src/components/selector/diamond-card.tsx`
- Diamond catalog data: `src/lib/selector-data.ts`
- Shopify config: `shopify.app.toml`

## Target Shopify Flow

1. Customer opens a product page on Shopify.
2. The app block shows the selector entry button or the selected-diamond summary card.
3. The button opens `/apps/diamond-selector/selector`.
4. The selector page filters and displays diamonds.
5. The customer selects a diamond.
6. The app returns to the product page with diamond details in the URL.
7. The product-page app block reads those params and shows the selected diamond.

## Phase 1: Shopify Foundation

### Goals

- Keep the app proxy stable.
- Keep storefront selection server-rendered.
- Ensure the app block loads cleanly on the product page.

### Tasks

- Confirm the app proxy path is `/apps/diamond-selector`.
- Keep `shopify.app.toml` in sync with the dev tunnel or production URL.
- Keep selector routes server-rendered to avoid chunk-loading problems on the storefront.
- Keep the app block navigation top-level so it does not get trapped inside Shopify preview frames.
- Verify the selector page opens from the product page in both the theme editor and live storefront.
- Verify the app block renders the selected-diamond summary after returning from the selector.

### Deliverables

- Product-page button opens the selector page.
- Selector page loads without client hydration errors.
- App block navigation is stable in the Shopify iframe context.

## Phase 2: Data Model

### Goals

- Represent diamonds and settings in a Shopify-friendly way.
- Keep selection metadata portable.

### Suggested Records

- Diamond
- Ring setting
- Selected diamond state
- Import job
- Vendor source record, if needed

### Suggested Shopify Storage

- Product metafields for selected diamond summary
- Metafields for selected diamond price and total price
- Optional metaobjects for richer catalog data

### Deliverables

- Stable diamond record shape in TypeScript.
- Clear mapping from CSV fields to app records.

## Phase 3: Diamond Catalog

### Goals

- Load diamond inventory into the selector.
- Normalize inventory data from CSV or API.

### Tasks

- Parse CSV rows into typed records.
- Map shape, color, clarity, carat, price, lab, and measurements.
- Compute compatibility against the current ring setting.
- Keep the first 20 diamonds visible per page for a fast storefront load.
- Normalize treatment, availability, and certificate fields.
- Preserve stable record IDs so selection links remain consistent after refresh.

### Deliverables

- Working catalog source in `src/lib/selector-data.ts`.
- Consistent diamond cards in the selector.
- Deterministic data for filtering and sorting.

## Phase 4: Selector UI

### Goals

- Make the selector feel premium and minimal.
- Preserve the current server-rendered flow.

### Tasks

- Left filter rail with natural/lab-grown toggle.
- Carat, clarity, color, and price filters.
- Top selection summary bar.
- Table-style results list.
- Sorting dropdown.
- Empty state when filters return no results.
- Keep spacing, borders, and typography aligned to a premium jewelry catalog.
- Keep actions minimal and visually calm.

### Deliverables

- Premium storefront UI that matches high-end jewelry patterns.
- Selector page feels polished on desktop and mobile.

## Phase 5: Filter and Search Logic

### Goals

- Make the filter controls real, not decorative.
- Keep state in the URL so the page remains shareable and refresh-safe.

### Tasks

- Apply filters from query parameters.
- Filter by diamond type, carat range, and price range.
- Sort results server-side.
- Keep the selector page response stable and cache-friendly.
- Preserve the current product, setting, and return URL on every filter submit.
- Keep reset behavior deterministic so the selector returns to a known baseline.

### Deliverables

- Filters work from plain GET requests.
- Reset returns to the unfiltered selector state.
- Results remain shareable and refresh-safe.

## Phase 6: Selection Return Flow

### Goals

- Return the user to the originating product page.
- Show the selected diamond on the product page.

### Tasks

- Pass diamond details back in the return URL.
- Read those values in the app block Liquid template.
- Render the selected diamond summary card on the product page.
- Keep the summary card minimal and clear so it feels like part of the product page, not a separate widget.

### Deliverables

- Selection survives navigation back to Shopify.
- Product-page app block reflects the selected diamond.
- Customers can swap the diamond without losing the selected state display.

## Phase 7: Inventory and Import

### Goals

- Support a growing diamond catalog.
- Avoid manual entry for every record.

### Tasks

- Support CSV import.
- Support JSON import if needed later.
- Normalize source fields to internal types.
- Skip invalid rows and report import status.
- Process larger files in batches if the catalog grows.
- Keep import results visible enough for vendor review and troubleshooting.

### Deliverables

- Repeatable import pipeline.
- Clean catalog ingestion path.
- Inventory updates can be verified after each import.

## Phase 8: Shopify Persistence

### Goals

- Store selected diamond state inside Shopify where appropriate.

### Options

- Product metafields for display state.
- Order metafields for completed purchases.
- Metaobjects if richer structured data is needed.
- Use the lightest Shopify-native storage option that satisfies the visible storefront state.

### Deliverables

- Product page can show the selected diamond without extra API calls.
- The storefront stays aligned with Shopify data ownership.

## Phase 9: Testing

### Required Checks

- Open product page app block.
- Open selector page from the product page.
- Apply filters and sort results.
- Select a diamond and return to the product page.
- Confirm the selected-diamond block renders correctly.
- Confirm the selector loads after a fresh `shopify app dev` session.
- Confirm the theme editor preview does not trap navigation inside the iframe.
- Confirm there are no storefront `/_next/static` chunk 404s after a hard refresh.

### Deliverables

- No chunk-load errors on the storefront.
- No iframe navigation errors in the theme editor.
- Fresh and cached sessions behave the same way.

## Phase 10: Deployment

### Goals

- Keep development and production URLs aligned.
- Avoid stale proxy or tunnel configuration.

### Tasks

- Set `SHOPIFY_APP_URL` for production.
- Keep `shopify.app.toml` updated.
- Reinstall or refresh the app if the proxy path changes.
- Verify the theme app extension is published on the target product template.
- Verify the app proxy after every tunnel rotation or deploy.

### Deliverables

- Stable storefront selector in production.
- No manual patching needed after deploy.

## Recommended Build Order

1. Keep the selector route server-rendered.
2. Keep the product-page app block working.
3. Make the filter controls fully functional.
4. Add import and inventory management.
5. Add persistence and reporting.
6. Add vendor and customer management only if you actually need them in this app.

## Phase Checklist

### Phase 1

- App proxy path verified.
- Product-page block opens the selector.
- Selector loads without chunk errors.

### Phase 2

- Diamond records are typed and stable.
- CSV fields map cleanly into internal records.

### Phase 3

- Selector UI is premium and readable.
- Diamond listing remains fast with 20 items per view.

### Phase 4

- Filters are real and server-driven.
- Reset and empty-state behavior works.

### Phase 5

- Selection returns to the original product page.
- Product-page summary renders correctly.

### Phase 6

- Import pipeline handles valid and invalid rows cleanly.
- Larger imports can be batched later.

### Phase 7

- Shopify storage is used only where needed.
- Storefront state remains lightweight.

### Phase 8

- Theme editor, storefront, and hard refresh scenarios are tested.
- Deploy and dev-tunnel behavior is documented.

## Acceptance Criteria

- The selector opens from the Shopify product page.
- The selector page shows premium UI and real filters.
- Diamond selection returns to the product page.
- The selected diamond shows inside the Shopify app block.
- The app remains stable across dev tunnel restarts.
