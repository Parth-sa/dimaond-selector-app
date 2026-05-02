import type { NextConfig } from "next";
import { resolveShopifyAppUrl } from "./src/lib/shopify/app-url";

const isDev = process.env.NODE_ENV !== "production";

// For Shopify proxy apps, assets must be served from the actual app server (tunnel URL),
// not the Shopify store domain. The browser loads the page from myshopify.com but
// needs to fetch JS/CSS from the tunnel URL where Next.js is actually running.
const assetPrefix = isDev ? resolveShopifyAppUrl() || undefined : (process.env.ASSET_PREFIX_URL || undefined);

const nextConfig: NextConfig = {
  assetPrefix,
  async headers() {
    return [
      {
        source: "/_next/static/:path*",
        headers: [
          {
            key: "Access-Control-Allow-Origin",
            value: "*"
          }
        ]
      },
      {
        source: "/_next/static/media/:path*",
        headers: [
          {
            key: "Access-Control-Allow-Origin",
            value: "*"
          }
        ]
      },
      {
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors *"
          }
        ]
      }
    ];
  },
  experimental: {
    reactCompiler: false
  }
};

export default nextConfig;
