import Link from "next/link";
import { ShopifyConnectionBanner } from "@/components/shopify-connection-banner";
import { ShopifyBridgeScripts } from "@/components/shopify-bridge-scripts";

export default async function HomePage({
  searchParams
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = (await searchParams) ?? {};
  const shop = typeof params.shop === "string" ? params.shop : "";
  const host = typeof params.host === "string" ? params.host : "";
  const shopParam = shop ? `?shop=${shop}` : "";
  const hasShopContext = Boolean(shop && host);

  return (
    <main className="app-shell">
      <style>{`
        @media (max-width: 768px) {
          .app-shell .app-panel { padding: 1rem !important; }
          .app-shell .status-grid { grid-template-columns: 1fr !important; }
          .app-shell .app-panel-actions { flex-direction: column !important; }
          .app-shell .app-panel-actions .button-primary,
          .app-shell .app-panel-actions .button-secondary { width: 100% !important; text-align: center !important; }
        }
      `}</style>
      <section className="app-panel">
        <p className="eyebrow">Shopify embedded app</p>
        <h1>Diamond Selector · Shopify shell</h1>
        <p className="muted-copy">
          This project is now a vanilla Shopify embedded app that keeps the authenticated
          admin surface and Shopify connectivity ready for you to rebuild the storefront
          selector from the ground up.
        </p>

        <div className="app-panel-content">
          {hasShopContext ? <ShopifyBridgeScripts /> : null}
          {hasShopContext ? <ShopifyConnectionBanner /> : null}
          {!hasShopContext ? (
            <div className="shopify-connection-banner pending">
              <strong>Open from Shopify admin</strong>
              <span>
                This page needs `shop` and `host` query parameters to initialize the embedded
                Shopify session.
              </span>
            </div>
          ) : null}

          <div className="status-grid">
            <article className="status-card">
              <h3>Next steps</h3>
              <ul>
                <li>Run `shopify app dev` to launch the embedded app locally.</li>
                <li>Add your theme extension or storefront block when ready.</li>
                <li>Use Shopify CLI to deploy once authentication is confirmed.</li>
              </ul>
            </article>
            <article className="status-card">
              <h3>Connection notes</h3>
              <ul>
                <li>Offline access tokens stay valid until revoked.</li>
                <li>`/api/shopify/bootstrap` exchanges temporary session tokens.</li>
                <li>Theme app extensions can call `/api/shopify/status` before rendering.</li>
              </ul>
            </article>
          </div>
          <div className="app-panel-actions">
            <Link href={`/apps/diamond-selector/selector?product=solstice-signet${shop ? `&shop=${shop}` : ""}`} className="button-primary">
              Open selector preview
            </Link>
            <Link href={`/apps/diamond-selector/vendors${shopParam}`} className="button-secondary">
              Open vendor management
            </Link>
            <Link href={`/apps/diamond-selector/vendors/diamonds${shopParam}`} className="button-secondary">
              Add diamonds
            </Link>
            <Link href={`/apps/diamond-selector/vendors/diamonds/inventory${shopParam}`} className="button-secondary">
              Diamond inventory
            </Link>
            <Link href={`/font-editor${shop ? `?shop=${shop}` : ""}${host ? `${shop ? "&" : "?"}host=${host}` : ""}`} className="button-secondary">
              Open font editor
            </Link>
            <span className="muted-copy">
              Use the product page button block to redirect shoppers here.
            </span>
          </div>
        </div>
      </section>
    </main>
  );
}
