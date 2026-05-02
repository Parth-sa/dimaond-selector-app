import Link from "next/link";
import { getVendorDashboardData } from "@/lib/vendor-data";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(value);
}

export default async function VendorManagementPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const shop = typeof params.shop === "string" ? params.shop : "";
  const shopParam = shop ? `?shop=${shop}` : "";
  const selectedVendorSlug =
    typeof params.vendor === "string" ? params.vendor : undefined;
  const dashboard = getVendorDashboardData(selectedVendorSlug);
  const selectedVendor = dashboard.selectedVendor ?? dashboard.vendors[0];

  return (
    <main className="vendor-shell">
      <style>{`
        @media (max-width: 768px) {
          .vendor-shell .vendor-hero { flex-direction: column !important; text-align: center; }
          .vendor-shell .vendor-hero__actions { justify-content: center !important; }
          .vendor-shell .vendor-hero__actions .button-secondary,
          .vendor-shell .vendor-hero__actions .button-primary { width: 100% !important; text-align: center !important; }
          .vendor-shell .vendor-metric-grid { grid-template-columns: 1fr 1fr !important; }
          .vendor-shell .vendor-layout { grid-template-columns: 1fr !important; }
          .vendor-shell .vendor-list-panel { width: 100% !important; }
        }
      `}</style>
      <section className="vendor-hero">
        <div className="vendor-hero__copy">
          <p className="eyebrow">Vendor management</p>
          <h1>Supplier control, inventory visibility, and sync readiness.</h1>
          <p className="muted-copy large-copy">
            Review vendor inventory health, monitor fulfillment status, and keep source
            partners aligned with the catalog. This page is server-rendered so it stays
            stable inside the Shopify embedded app.
          </p>
        </div>
        <div className="vendor-hero__actions">
          <Link className="button-primary" href={`/apps/diamond-selector/selector?product=solstice-signet${shop ? `&shop=${shop}` : ""}`}>
            Open selector
          </Link>
          <Link className="button-secondary" href={`/apps/diamond-selector/vendors/diamonds${shopParam}`}>
            Add diamonds
          </Link>
          <Link className="button-secondary" href={`/apps/diamond-selector/vendors/diamonds/inventory${shopParam}`}>
            Diamond inventory
          </Link>
          <Link className="button-secondary" href={`/${shopParam}`}>
            ← Back to dashboard
          </Link>
        </div>
      </section>

      <section className="vendor-metric-grid">
        <article className="metric-card">
          <span className="metric-label">Vendors</span>
          <strong>{dashboard.metrics.totalVendors}</strong>
          <p className="muted-copy">Registered source partners in the management view.</p>
        </article>
        <article className="metric-card">
          <span className="metric-label">Active vendors</span>
          <strong>{dashboard.metrics.activeVendors}</strong>
          <p className="muted-copy">Suppliers currently marked as active.</p>
        </article>
        <article className="metric-card">
          <span className="metric-label">Inventory</span>
          <strong>{dashboard.metrics.totalInventory}</strong>
          <p className="muted-copy">Catalog diamonds distributed across vendors.</p>
        </article>
        <article className="metric-card">
          <span className="metric-label">Inventory value</span>
          <strong>{formatCurrency(dashboard.metrics.totalValue)}</strong>
          <p className="muted-copy">Combined catalog value across all vendor groups.</p>
        </article>
      </section>

      <section className="vendor-layout">
        <aside className="vendor-list-panel">
          <div className="vendor-panel-header">
            <div>
              <p className="eyebrow">Vendor directory</p>
              <h2>Source partners</h2>
            </div>
            <span className="vendor-panel-count">{dashboard.vendors.length} total</span>
          </div>

          <div className="vendor-list">
            {dashboard.vendors.map((vendor) => {
              const isSelected = selectedVendor?.slug === vendor.slug;

              return (
                <Link
                  key={vendor.id}
                  href={`/apps/diamond-selector/vendors?vendor=${encodeURIComponent(vendor.slug)}${shopParam}`}
                  className={`vendor-list-item${isSelected ? " active" : ""}`}
                >
                  <div className="vendor-list-item__copy">
                    <div className="vendor-list-item__topline">
                      <strong>{vendor.name}</strong>
                      <span className={`status-pill ${vendor.status}`}>{vendor.status}</span>
                    </div>
                    <span>{vendor.region}</span>
                    <small>
                      {vendor.inventoryCount} stones · {vendor.availableCount} available
                    </small>
                  </div>
                </Link>
              );
            })}
          </div>
        </aside>

        {selectedVendor ? (
          <section className="vendor-detail-panel">
            <div className="vendor-detail-header">
              <div>
                <p className="eyebrow">Selected vendor</p>
                <h2>{selectedVendor.name}</h2>
                <p className="muted-copy">{selectedVendor.notes}</p>
              </div>
              <span className={`status-pill ${selectedVendor.status}`}>{selectedVendor.status}</span>
            </div>

            <div className="vendor-detail-grid">
              <article className="vendor-detail-card">
                <span className="metric-label">Contact</span>
                <strong>{selectedVendor.contactName}</strong>
                <p className="muted-copy">{selectedVendor.email}</p>
                <p className="muted-copy">{selectedVendor.phone}</p>
              </article>
              <article className="vendor-detail-card">
                <span className="metric-label">Region</span>
                <strong>{selectedVendor.region}</strong>
                <p className="muted-copy">Primary fulfillment and support location.</p>
              </article>
              <article className="vendor-detail-card">
                <span className="metric-label">Average carat</span>
                <strong>{selectedVendor.averageCarat.toFixed(2)} ct</strong>
                <p className="muted-copy">Catalog average across assigned inventory.</p>
              </article>
              <article className="vendor-detail-card">
                <span className="metric-label">Last sync</span>
                <strong>{selectedVendor.lastSyncAt}</strong>
                <p className="muted-copy">Most recent catalog refresh timestamp.</p>
              </article>
            </div>

            <div className="vendor-chip-row">
              {selectedVendor.specialties.map((specialty) => (
                <span key={specialty} className="vendor-chip">
                  {specialty}
                </span>
              ))}
            </div>

            <section className="vendor-inventory">
              <div className="vendor-panel-header">
                <div>
                  <p className="eyebrow">Assigned inventory</p>
                  <h3>{selectedVendor.inventoryCount} diamonds</h3>
                </div>
                <div className="vendor-summary-stack">
                  <span>
                    Available <strong>{selectedVendor.availableCount}</strong>
                  </span>
                  <span>
                    Total value <strong>{formatCurrency(selectedVendor.totalValue)}</strong>
                  </span>
                </div>
              </div>

              <div className="vendor-table-wrap">
                <table className="vendor-table">
                  <thead>
                    <tr>
                      <th>Diamond</th>
                      <th>Shape</th>
                      <th>Carat</th>
                      <th>Status</th>
                      <th className="vendor-table__price">Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedVendor.featuredDiamonds.map((diamond) => (
                      <tr key={diamond.id}>
                        <td>
                          <div className="vendor-diamond-cell">
                            <div className="vendor-diamond-thumb" aria-hidden="true" />
                            <div>
                              <strong>{diamond.title}</strong>
                              <span>{diamond.cardCaption}</span>
                            </div>
                          </div>
                        </td>
                        <td>{diamond.shape}</td>
                        <td>{diamond.carat.toFixed(2)} ct</td>
                        <td>
                          <span className={`status-pill ${diamond.availability}`}>
                            {diamond.availability}
                          </span>
                        </td>
                        <td className="vendor-table__price">{formatCurrency(diamond.price)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </section>
        ) : (
          <section className="vendor-detail-panel">
            <div className="empty-panel">
              <p className="eyebrow">No vendors</p>
              <h3>No vendor records are available yet.</h3>
              <p className="muted-copy">Add a vendor record to populate the management view.</p>
            </div>
          </section>
        )}
      </section>
    </main>
  );
}
