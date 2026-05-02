import Link from "next/link";
import { SelectorThemeSettings } from "@/components/admin/selector-theme-settings";
import { ShopifyConnectionBanner } from "@/components/shopify-connection-banner";
import { ShopifyBridgeScripts } from "@/components/shopify-bridge-scripts";
import { getSelectorThemeSettings } from "@/lib/selector-theme-settings";

export default async function FontEditorPage({
  searchParams
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = (await searchParams) ?? {};
  const shop = typeof params.shop === "string" ? params.shop : "ab159-ysv5urnh.myshopify.com";
  const host = typeof params.host === "string" ? params.host : "";
  const shopParam = shop ? `?shop=${shop}` : "";
  const hasShopContext = Boolean(shop && host);
  const selectorThemeSettings = getSelectorThemeSettings(shop);

  return (
    <main className="app-shell app-shell--top">
      <style>{`
        @media (max-width: 768px) {
          .app-shell .app-panel { padding: 1rem !important; }
          .app-shell .app-panel-actions { flex-direction: column !important; }
          .app-shell .app-panel-actions .button-primary,
          .app-shell .app-panel-actions .button-secondary { width: 100% !important; text-align: center !important; }
        }
      `}</style>
      <section className="app-panel app-panel--wide">
        <div className="app-panel-header">
          <div>
            <p className="eyebrow">Diamond Shell</p>
            <h1>Font editor</h1>
            <p className="muted-copy">Manage selector font URL, sizes, and colors from one dedicated admin page.</p>
          </div>
          <div className="app-panel-actions">
            <Link href={`/${shop ? `?shop=${shop}` : ""}${host ? `${shop ? "&" : "?"}host=${host}` : ""}`} className="button-secondary">
              Back home
            </Link>
            <Link href={`/apps/diamond-selector/selector?product=solstice-signet${shop ? `&shop=${shop}` : ""}`} className="button-primary">
              Open selector preview
            </Link>
          </div>
        </div>

        <div className="app-panel-content">
          {hasShopContext ? <ShopifyBridgeScripts /> : null}
          {hasShopContext ? <ShopifyConnectionBanner /> : null}
          {!hasShopContext ? (
            <div className="shopify-connection-banner pending">
              <strong>Open from Shopify admin</strong>
              <span>This page needs `shop` and `host` query parameters to initialize the embedded Shopify session.</span>
            </div>
          ) : null}

          <SelectorThemeSettings shop={shop} initialSettings={selectorThemeSettings} />

          <div className="app-panel-actions">
            <Link href={`/apps/diamond-selector/vendors${shopParam}`} className="button-secondary">
              Vendor management
            </Link>
            <Link href={`/apps/diamond-selector/vendors/diamonds${shopParam}`} className="button-secondary">
              Add diamonds
            </Link>
            <Link href={`/apps/diamond-selector/vendors/diamonds/inventory${shopParam}`} className="button-secondary">
              Diamond inventory
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
