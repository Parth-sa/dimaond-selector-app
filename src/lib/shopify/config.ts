import { randomBytes } from "node:crypto";
import { resolveShopifyAppUrl } from "@/lib/shopify/app-url";

export interface ShopifyConfig {
  apiKey: string;
  apiSecret: string;
  appUrl: string;
  appHandle: string;
  scopes: string[];
  adminApiVersion: string;
  devStoreUrl: string | null;
  staticStoreDomain: string | null;
  staticAdminAccessToken: string | null;
  useExpiringOfflineTokens: boolean;
}

export function getShopifyConfig(): ShopifyConfig {
  const apiKey = process.env.SHOPIFY_API_KEY ?? process.env.NEXT_PUBLIC_SHOPIFY_API_KEY ?? "";
  const apiSecret = process.env.SHOPIFY_API_SECRET ?? "";
  const appUrl = resolveShopifyAppUrl() ?? "";
  const scopes = (process.env.SHOPIFY_SCOPES ?? "read_products,write_products,read_orders")
    .split(",")
    .map((scope) => scope.trim())
    .filter(Boolean);

  return {
    apiKey,
    apiSecret,
    appUrl,
    appHandle: process.env.SHOPIFY_APP_HANDLE ?? "diamond-shell",
    scopes,
    adminApiVersion: process.env.SHOPIFY_ADMIN_API_VERSION ?? "2026-04",
    devStoreUrl: normalizeShopDomain(process.env.SHOPIFY_DEV_STORE_URL),
    staticStoreDomain: normalizeShopDomain(process.env.SHOPIFY_STORE_DOMAIN),
    staticAdminAccessToken: process.env.SHOPIFY_ADMIN_ACCESS_TOKEN ?? null,
    useExpiringOfflineTokens: (process.env.SHOPIFY_USE_EXPIRING_OFFLINE_TOKENS ?? "1") !== "0"
  };
}

export function assertShopifyConfig() {
  const config = getShopifyConfig();

  if (!config.apiKey || !config.apiSecret || !config.appUrl) {
    throw new Error(
      "Missing Shopify configuration. Set SHOPIFY_API_KEY, SHOPIFY_API_SECRET, and SHOPIFY_APP_URL."
    );
  }

  return config;
}

export function normalizeShopDomain(value?: string | null) {
  if (!value) {
    return null;
  }

  const trimmed = value.trim();

  if (!trimmed) {
    return null;
  }

  let hostname = trimmed.toLowerCase();

  try {
    if (trimmed.includes("://")) {
      hostname = new URL(trimmed).hostname.toLowerCase();
    }
  } catch {
    return null;
  }

  hostname = hostname.replace(/\/$/, "");

  return /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(hostname) ? hostname : null;
}

export function buildAppUrl(pathname: string) {
  const config = assertShopifyConfig();
  return new URL(pathname, `${config.appUrl.replace(/\/$/, "")}/`).toString();
}

export function buildEmbeddedAppUrl(shop: string, host?: string | null) {
  const { appHandle } = assertShopifyConfig();
  const storeSlug = shop.replace(/\.myshopify\.com$/, "");
  const params = new URLSearchParams({ shop });

  if (host) {
    params.set("host", host);
  }

  return `https://admin.shopify.com/store/${storeSlug}/apps/${appHandle}?${params.toString()}`;
}

export function getPublicShopifyConfigSummary() {
  const config = getShopifyConfig();

  return {
    appUrlConfigured: Boolean(config.appUrl),
    apiKeyConfigured: Boolean(config.apiKey),
    apiSecretConfigured: Boolean(config.apiSecret),
    scopes: config.scopes,
    adminApiVersion: config.adminApiVersion,
    devStoreUrl: config.devStoreUrl,
    staticStoreDomain: config.staticStoreDomain,
    hasStaticAdminAccessToken: Boolean(config.staticAdminAccessToken),
    useExpiringOfflineTokens: config.useExpiringOfflineTokens
  };
}

export function createNonce(size = 16) {
  return randomBytes(size).toString("hex");
}

