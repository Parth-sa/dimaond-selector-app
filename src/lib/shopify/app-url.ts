import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const DEV_MANIFEST_PATH = path.join(process.cwd(), ".shopify", "dev-bundle", "manifest.json");

interface ShopifyDevManifestModule {
  type?: string;
  config?: {
    app_url?: string;
    url?: string;
  };
}

interface ShopifyDevManifest {
  modules?: ShopifyDevManifestModule[];
}

function normalizeAbsoluteUrl(value?: string | null) {
  if (!value) {
    return null;
  }

  try {
    const url = new URL(value.trim());

    if (!/^https?:$/.test(url.protocol)) {
      return null;
    }

    url.hash = "";
    url.search = "";

    return url.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

function isPlaceholderUrl(value: string) {
  try {
    const hostname = new URL(value).hostname.toLowerCase();
    return hostname.endsWith(".example");
  } catch {
    return true;
  }
}

function isLoopbackUrl(value: string) {
  try {
    const hostname = new URL(value).hostname.toLowerCase();
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
  } catch {
    return false;
  }
}

function readDevManifest() {
  if (!existsSync(DEV_MANIFEST_PATH)) {
    return null;
  }

  try {
    return JSON.parse(readFileSync(DEV_MANIFEST_PATH, "utf8")) as ShopifyDevManifest;
  } catch {
    return null;
  }
}

export function resolveShopifyAppUrl() {
  const envUrl = normalizeAbsoluteUrl(process.env.SHOPIFY_APP_URL);
  const validEnvUrl = envUrl && !isPlaceholderUrl(envUrl) ? envUrl : null;

  if (process.env.NODE_ENV === "production") {
    return validEnvUrl;
  }

  const manifest = readDevManifest();
  const appHomeUrl = normalizeAbsoluteUrl(
    manifest?.modules?.find((module) => module.type === "app_home")?.config?.app_url
  );

  if (appHomeUrl) {
    if (!validEnvUrl || isLoopbackUrl(validEnvUrl)) {
      return appHomeUrl;
    }

    return validEnvUrl;
  }

  const appProxyUrl = normalizeAbsoluteUrl(
    manifest?.modules?.find((module) => module.type === "app_proxy")?.config?.url
  );

  if (appProxyUrl) {
    const appProxyOrigin = new URL(appProxyUrl).origin;

    if (!validEnvUrl || isLoopbackUrl(validEnvUrl)) {
      return appProxyOrigin;
    }

    return validEnvUrl;
  }

  return validEnvUrl;
}
