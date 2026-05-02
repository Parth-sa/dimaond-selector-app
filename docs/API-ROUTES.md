# API Routes Documentation

This document describes all API routes in the Diamond Selector application.

## Overview

All routes are located in `src/app/api/` following Next.js App Router conventions.

### Base Path
All API routes are prefixed with `/api/`

### Route Categories
- `/api/vendors/diamonds/` - Diamond CRUD operations
- `/api/shopify/` - Shopify integration
- `/api/auth/` - Authentication
- `/api/webhooks/` - Webhook handlers

---

## Diamond Management Routes

All diamond management routes accept a `shop` query parameter (defaults to `ab159-ysv5urnh.myshopify.com`)

### List Diamonds (Inventory)

**Endpoint:** `GET /api/vendors/diamonds/inventory`

Returns all diamonds stored for a shop.

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `shop` | string | `ab159-ysv5urnh.myshopify.com` | Shopify store domain |

**Response:**
```json
{
  "diamonds": [
    {
      "id": 48280839389433,
      "sku": "MANUAL-manual-round",
      "title": "Round",
      "shape": "round",
      "carat": 1,
      "color": "D",
      "clarity": "VS1",
      "price": 10,
      ...
    }
  ],
  "shop": "ab159-ysv5urnh.myshopify.com"
}
```

---

### Create Diamond

**Endpoint:** `POST /api/vendors/diamonds`

Creates a new manual diamond entry.

**Form Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `title` | string | Yes | Diamond title |
| `shape` | string | Yes | Shape (round, oval, cushion, etc.) |
| `carat` | number | Yes | Weight in carats |
| `color` | string | Yes | Color grade (D, E, F, etc.) |
| `clarity` | string | Yes | Clarity grade (VS1, VS2, etc.) |
| `certificate` | string | Yes | Certificate issuer |
| `price` | number | Yes | Price in USD |
| `sku` | string | No | Stock keeping unit |
| `growthType` | string | No | `lab-grown` or `natural` |
| `imageUrl` | string | No | Image URL |
| `certificateUrl` | string | No | Certificate URL |
| `cut` | string | No | Cut grade |
| `polish` | string | No | Polish grade |
| `symmetry` | string | No | Symmetry grade |
| `measurements` | string | No | Dimensions (LxWxD) |
| `fluorescence` | string | No | Fluorescence |
| `origin` | string | No | Country of origin |

**Response:** Redirects to `/apps/diamond-selector/vendors/diamonds?success=added`

On error: Redirects with `error` query parameter.

---

### Update Diamond

**Endpoint:** `POST /api/vendors/diamonds/update`

Updates an existing diamond.

**Form Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `diamondId` | string | Yes | ID of diamond to update |
| (all other fields) | same as create | No | Fields to update |

**Response:** Redirects to `/apps/diamond-selector/vendors/diamonds?success=updated`

On error: Redirects with `error` query parameter.

---

### Delete Diamond

**Endpoint:** `POST /api/vendors/diamonds/delete`

Deletes a single diamond.

**Form Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `diamondId` | string | Yes | ID of diamond to delete |

**Response:** Redirects to `/apps/diamond-selector/vendors/diamonds?success=deleted`

---

### Bulk Delete Diamonds

**Endpoint:** `POST /api/vendors/diamonds/bulk-delete`

Deletes multiple diamonds at once.

**Form Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `diamondIds[]` | string[] | Yes | Array of diamond IDs to delete |

**Example:**
```
diamondIds[]=48280839389433&diamondIds[]=48280839454969
```

**Response:** Redirects to `/apps/diamond-selector/vendors/diamonds?success=bulk-deleted&count={count}`

---

### Upload Diamonds (CSV/XLSX)

**Endpoint:** `POST /api/vendors/diamonds/upload`

Imports diamonds from a spreadsheet file.

**Form Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `sheet` | File | Yes | CSV or XLSX file |
| `vendorRef` | string | No | Vendor reference for imported diamonds |

**Response:** Redirects to `/apps/diamond-selector/vendors/diamonds?success=imported&count={count}`

---

## Attach Diamond Route

### Endpoint: `POST /api/shopify/attach-diamond`

This is the main API called when a user selects a diamond from the selector UI. It attaches a diamond to a product/setting combination.

**Also supports:** `GET /api/shopify/attach-diamond`

**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `diamondId` | string | Yes | Selected diamond ID |
| `settingHandle` | string | Yes | Setting/ring handle |
| `productHandle` | string | Yes | Product handle |
| `returnUrl` | string | No | Custom redirect URL |
| `shop` | string | No | Shopify store domain |

**JSON Response:**
```json
{
  "success": true,
  "shop": "ab159-ysv5urnh.myshopify.com",
  "productHandle": "the-collection-snowboard-liquid",
  "settingHandle": "setting-1",
  "diamond": {
    "id": 48280839553273,
    "title": "Oval Lab Grown 1",
    "summary": "1.50 ct oval · E VS1"
  },
  "price": {
    "basePrice": 500,
    "diamondPrice": 800,
    "totalPrice": 1300,
    "formattedDiamondPrice": "$800.00",
    "formattedTotalPrice": "$1,300.00"
  },
  "redirectUrl": "https://ab159-ysv5urnh.myshopify.com/products/the-collection-snowboard-liquid?..."
}
```

**Redirect Parameters (URL query string):**
```
diamondId=48280839553273
diamondVariantId=48308274921721
diamondTitle=Oval Lab Grown 1
diamondSummary=1.50 ct oval · E VS1
diamondCarat=1.50
diamondShape=oval
diamondColor=E
diamondClarity=VS1
diamondOrigin=India
diamondPrice=800
diamondTotalPrice=1300
```

**Flow:**
1. Resolve shop context from auth header or `shop` parameter
2. Lookup diamond by ID from local storage
3. Lookup setting by handle
4. Resolve Shopify variant ID from mapping
5. Redirect with diamond parameters

---

## Shopify Routes

### Bootstrap

**Endpoint:** `POST /api/shopify/bootstrap`

Initializes Shopify installation. Requires Shopify admin access token via Header authorization.

**Request:** Must include valid Shopify session/authentication

**Response:**
```json
{
  "connected": true,
  "currentShop": { " domain": "ab159-ysv5urnh.myshopify.com", ... },
  "currentInstallation": { "source": "ab159-ysv5urnh.myshopify.com", ... },
  "config": { ... },
  "manualInstallUrl": "https://..."
}
```

---

## Authentication Routes

### Install

**Endpoint:** `/api/auth/install`

Initiates Shopify OAuth flow.

### Callback

**Endpoint:** `/api/auth/callback`

Handles OAuth callback from Shopify.

---

## Webhook Routes

### App Uninstalled

**Endpoint:** `/api/webhooks/app-uninstalled`

Handles Shopify app uninstallation webhook.

---

## Error Responses

All routes return appropriate HTTP status codes:

| Status | Description |
|--------|-------------|
| `400` | Bad Request (missing parameters) |
| `401` | Unauthorized |
| `404` | Not Found |
| `500` | Internal Server Error |

**Error Format:**
```json
{
  "error": "Human-readable error message"
}
```

---

## Automation Scripts

### Daily Diamond Sync (Internal API)

**Endpoint:** `POST /api/sync/vdb`

Triggers the VDB synchronization process. This endpoint fetches diamonds from VDB and updates local storage.

**Headers:**
| Header | Value | Description |
|--------|-------|-------------|
| `Authorization` | `Bearer {SYNC_SECRET}` | Required if `SYNC_SECRET` is set in env |

---

### Server Sync Script

**File:** `scripts/server-sync.sh`

A lightweight shell script that can be run on the server to trigger the daily sync.

**Schedule:** Recommended to run daily at 11:59 PM.
**Setup:** `chmod +x scripts/server-sync.sh`

---

## Data Flow

```
┌───────��─────┐
│   Browser  │
└──────┬──────┘
       │ Select diamond
       ▼
┌──────────────────────────────────┐
│  /api/shopify/attach-diamond      │
│  - diamondId                    │
│  - settingHandle                │
│  - productHandle               │
└──────┬─────────────────────────┬──┘
       │                       │
       ▼                       ▼
┌──────────────┐      ┌──────────────────┐
│Diamond     │      │Setting          │
│selector-   │      │selector-       │
│data.ts     │      │settings.ts    │
└──────┬─────┘      └───────┬────────┘
       │                  │
       ▼                  ▼
┌──────────────────────────────────┐
│  Product Page Redirect              │
│  (with diamond params)           │
└────────────────────────────┬───────┘
                           │
                           ▼
┌──────────────────────────────────┐
│  diamond-selector-entry.liquid  │
│  - Reads URL params              │
│  - Shows selected diamond      │
└───────────────────────────────┘
```

---

## File Structure

```
src/
├── app/
│   ├── api/
│   │   ├── vendors/
│   │   │   └── diamonds/
│   │   │   ├── route.ts           # POST - Create diamond
│   │   │   ├── delete/
│   │   │   │   └── route.ts       # POST - Delete diamond
│   │   │   ├── update/
│   │   │   │   └── route.ts      # POST - Update diamond
│   │   │   ├── upload/
│   │   │   │   └── route.ts     # POST - Upload CSV
│   │   │   ├── bulk-delete/
│   │   │   │   └── route.ts    # POST - Bulk delete
│   │   │   └── inventory/
│   │   │       └── route.ts     # GET - List diamonds
│   │   ├── shopify/
│   │   │   ├── attach-diamond/
│   │   │   │   └── route.ts    # POST/GET - Attach diamond
│   │   │   └── bootstrap/
│   │   │       └── route.ts    # POST - Initialize
│   │   ├── auth/
│   │   │   ├── install/
│   │   │   │   └── route.ts
│   │   │   └── callback/
│   │   │       └── route.ts
│   │   └── webhooks/
│   │       └── app-uninstalled/
│   │           └── route.ts
│   │
│   └── apps/
│       └── diamond-selector/
│           └── route.ts         # Main UI
│
└── lib/
    ├── shopify/
    │   ├── attach-diamond.ts    # Core attach logic
    │   └── admin-client.ts     # GraphQL client
    ├── selector-data.ts       # Diamond lookups
    ├── diamond-storage.ts    # File storage
    ├── diamond-import.ts     # CSV parsing
    └── manual-diamond.ts    # Manual diamond builder
```