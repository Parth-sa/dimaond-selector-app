"use client";

import { useEffect, useState } from "react";
import { fetchWithShopifySessionToken } from "@/lib/shopify/fetch-with-session-token";

interface ShopifyStatusResponse {
  connected: boolean;
  error?: string;
  manualInstallUrl?: string | null;
  currentShop?: {
    name: string;
    myshopifyDomain: string;
    primaryDomainUrl: string | null;
  };
  currentInstallation?: {
    source: string;
    expiresAt: string | null;
  };
}

export function ShopifyConnectionBanner() {
  const [state, setState] = useState<{
    status: "loading" | "connected" | "error";
    payload: ShopifyStatusResponse | null;
  }>({
    status: "loading",
    payload: null
  });

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      let fallbackPayload: ShopifyStatusResponse | null = null;

      try {
        const statusResponse = await fetch("/api/shopify/status", { cache: "no-store" });
        const statusPayload = (await statusResponse.json()) as ShopifyStatusResponse;
        fallbackPayload = statusPayload;

        if (statusPayload.connected) {
          if (!cancelled) {
            setState({ status: "connected", payload: statusPayload });
          }
          return;
        }

        const bootstrapResponse = await fetchWithShopifySessionToken(
          "/api/shopify/bootstrap",
          {
            method: "POST"
          }
        );
        const bootstrapPayload = (await bootstrapResponse.json()) as ShopifyStatusResponse;

        if (!bootstrapResponse.ok) {
          throw new Error(bootstrapPayload.error ?? "Unable to bootstrap Shopify auth.");
        }

        if (!cancelled) {
          setState({ status: "connected", payload: bootstrapPayload });
        }
      } catch (error) {
        if (!cancelled) {
          setState({
            status: "error",
            payload: {
              connected: false,
              error:
                error instanceof Error
                  ? error.message
                  : "Unable to connect the embedded app to Shopify.",
              manualInstallUrl: fallbackPayload?.manualInstallUrl ?? null
            }
          });
        }
      }
    }

    bootstrap();

    return () => {
      cancelled = true;
    };
  }, []);

  if (state.status === "loading") {
    return (
      <div className="shopify-connection-banner pending">
        <strong>Shopify connection</strong>
        <span>Checking store session and offline access token status...</span>
      </div>
    );
  }

  if (state.status === "error" || !state.payload?.connected) {
    return (
      <div className="shopify-connection-banner error">
        <strong>Shopify connection required</strong>
        <span>{state.payload?.error ?? "Unable to establish a Shopify session."}</span>
        {state.payload?.manualInstallUrl ? (
          <a href={state.payload.manualInstallUrl} className="shopify-banner-link">
            Manual install fallback
          </a>
        ) : null}
      </div>
    );
  }

  return (
    <div className="shopify-connection-banner success">
      <strong>{state.payload.currentShop?.name ?? "Shopify store connected"}</strong>
      <span>{state.payload.currentShop?.myshopifyDomain}</span>
      <small>
        {state.payload.currentInstallation?.source} token
        {state.payload.currentInstallation?.expiresAt
          ? ` • refresh by ${new Date(state.payload.currentInstallation.expiresAt).toLocaleTimeString()}`
          : " • non-expiring offline access"}
      </small>
    </div>
  );
}
