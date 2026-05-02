"use client";

import { useEffect } from "react";

export function ShopifyBridgeScripts() {
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const shop = searchParams.get("shop");
    const host = searchParams.get("host");

    if (!shop || !host) {
      return;
    }

    const addScript = (id: string, src: string) => {
      if (document.getElementById(id)) {
        return;
      }

      const script = document.createElement("script");
      script.id = id;
      script.src = src;
      document.head.appendChild(script);
    };

    addScript("shopify-app-bridge-script", "https://cdn.shopify.com/shopifycloud/app-bridge.js");
    addScript("shopify-polaris-script", "https://cdn.shopify.com/shopifycloud/polaris.js");
  }, []);

  return null;
}
