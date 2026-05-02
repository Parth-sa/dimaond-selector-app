import Link from "next/link";
import { existsSync, readFileSync } from "fs";
import path from "path";
import { getVendorDashboardData } from "@/lib/vendor-data";
import { loadManualDiamondsSync } from "@/lib/diamond-storage";
import type { DiamondRecord } from "@/lib/types";
import { FixIdsButton } from "./fix-ids-button";
import { VdbSyncButton } from "./vdb-sync-button";

export default async function DiamondIntakePage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const shop = typeof params.shop === "string" ? params.shop : "ab159-ysv5urnh.myshopify.com";
  const shopParam = shop ? `?shop=${shop}` : "";
  const dashboard = getVendorDashboardData();
  const vendors = dashboard.vendors;
  const manualDiamonds = loadManualDiamondsSync(shop);
  const status = typeof params.success === "string" ? params.success : null;
  const error = typeof params.error === "string" ? params.error : null;
  const count = typeof params.count === "string" ? parseInt(params.count, 10) : 0;
  const selectedVendorSlug = vendors[0]?.slug ?? "manual-vendor";

  const totalDiamonds = manualDiamonds.length;

  // Load VDB diamonds
  const vdbFilePath = path.join(process.cwd(), "data", "manual_diamonds", "vdb-inventory.json");
  let vdbDiamonds: DiamondRecord[] = [];
  let vdbLastSync = "";
  try {
    if (existsSync(vdbFilePath)) {
      vdbDiamonds = JSON.parse(readFileSync(vdbFilePath, "utf8"));
      const lastSyncPath = path.join(process.cwd(), "data", "manual_diamonds", "vdb-last-sync.json");
      if (existsSync(lastSyncPath)) {
        const syncData = JSON.parse(readFileSync(lastSyncPath, "utf8"));
        vdbLastSync = syncData.lastSync;
      }
    }
  } catch {}

  // Get unique certificate URLs from existing diamonds for dropdown
  const existingCertUrls = Array.from(
    new Set(
      manualDiamonds
        .map((d: DiamondRecord) => (d as any).certificateUrl)
        .filter((url: string) => url && url.length > 0)
    )
  );

  return (
    <main className="diamond-intake-shell">
      <style>{`
        @media (max-width: 768px) {
          .diamond-intake-shell .intake-card { padding: 1rem !important; }
          .diamond-intake-shell .form-grid { grid-template-columns: 1fr !important; }
          .diamond-intake-shell .vendor-hero { flex-direction: column !important; text-align: center; }
          .diamond-intake-shell .vendor-hero__actions { justify-content: center !important; }
          .diamond-intake-shell .intake-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
      <section className="vendor-hero">
        <div className="vendor-hero__copy">
          <p className="eyebrow">Diamond intake</p>
          <h1>Add diamonds manually or upload an Excel sheet.</h1>
          <p className="muted-copy large-copy">
            Use the manual form for a single stone, or upload a CSV/XLSX inventory file to
            add multiple diamonds at once. New diamonds will appear in the selector and
            vendor views after save.
          </p>
        </div>
        <div className="vendor-hero__actions">
          <VdbSyncButton />
          <FixIdsButton />
          <Link className="button-secondary" href={`/apps/diamond-selector/vendors${shopParam}`}>
            Back to vendors
          </Link>
          <Link className="button-secondary" href={`/apps/diamond-selector/selector?product=solstice-signet${shop ? `&shop=${shop}` : ""}`}>
            Open selector
          </Link>
        </div>
      </section>

      {status ? (
        <div className="shopify-connection-banner success">
          <strong>Saved</strong>
          <span>
            {status === "imported" && `Spreadsheet uploaded successfully. ${count > 0 ? `${count} diamond${count > 1 ? "s" : ""} added.` : ""}`}
            {status === "updated" && "Diamond updated successfully."}
            {status === "deleted" && "Diamond deleted successfully."}
            {status === "bulk-deleted" && `${count > 0 ? `${count} diamond${count > 1 ? "s" : ""} deleted` : "Diamonds deleted"} successfully.`}
            {status !== "imported" && status !== "updated" && status !== "deleted" && status !== "bulk-deleted" && "Diamond saved successfully."}
          </span>
        </div>
      ) : null}

      {error ? (
        <div className="shopify-connection-banner error">
          <strong>Save failed</strong>
          <span>{error}</span>
        </div>
      ) : null}

      {totalDiamonds > 0 && (
        <div className="shopify-connection-banner success">
          <strong>{totalDiamonds} diamonds</strong>
          <span>Diamond inventory is loaded and ready for the storefront selector.</span>
        </div>
      )}

      {vdbDiamonds.length > 0 && (
        <div className="shopify-connection-banner" style={{ backgroundColor: "#e3f2fd" }}>
          <strong>{vdbDiamonds.length} VDB diamonds</strong>
          <span>Synced {vdbLastSync ? new Date(vdbLastSync).toLocaleString() : "unknown"} - Click "Sync VDB Diamonds" to update</span>
        </div>
      )}

      {vdbDiamonds.length === 0 && (
        <div className="shopify-connection-banner" style={{ backgroundColor: "#fff3e0" }}>
          <strong>No VDB diamonds</strong>
          <span>Click "Sync VDB Diamonds" to fetch inventory from VDB API</span>
        </div>
      )}

      <section className="intake-grid">
        <article className="intake-card">
          <div className="vendor-panel-header">
            <div>
              <p className="eyebrow">Manual entry</p>
              <h2>Add a single diamond</h2>
            </div>
          </div>

          <form className="intake-form" method="post" action={`/api/vendors/diamonds${shopParam}`}>
            <input type="hidden" name="mode" value="manual" />
            <div className="form-grid">
              <label className="field-block field-span-2">
                <span>Title</span>
                <input name="title" placeholder="Round Brilliant 1.20 ct" required />
              </label>
              <label className="field-block">
                <span>Vendor</span>
                <select name="vendorRef" defaultValue={selectedVendorSlug}>
                  {vendors.map((vendor) => (
                    <option key={vendor.id} value={vendor.slug}>
                      {vendor.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-block">
                <span>Shape</span>
                <select name="shape" defaultValue="round">
                  <option value="round">Round</option>
                  <option value="oval">Oval</option>
                  <option value="pear">Pear</option>
                  <option value="emerald">Emerald</option>
                  <option value="cushion">Cushion</option>
                  <option value="princess">Princess</option>
                </select>
              </label>
              <label className="field-block">
                <span>Growth type</span>
                <select name="growthType" defaultValue="lab-grown">
                  <option value="lab-grown">Lab-grown</option>
                  <option value="natural">Natural</option>
                </select>
              </label>
              <label className="field-block">
                <span>Carat</span>
                <input name="carat" type="number" step="0.01" min="0" defaultValue="1.00" required />
              </label>
              <label className="field-block">
                <span>Price</span>
                <input name="price" type="number" step="1" min="0" defaultValue="0" required />
              </label>
              <label className="field-block">
                <span>Color</span>
                <input name="color" defaultValue="D" />
              </label>
              <label className="field-block">
                <span>Clarity</span>
                <input name="clarity" defaultValue="VS1" />
              </label>
              <label className="field-block">
                <span>Certificate</span>
                <input name="certificate" defaultValue="GIA" />
              </label>
              <label className="field-block field-span-2">
                <span>Certificate URL</span>
                <input
                  name="certificateUrl"
                  list="existing-cert-urls"
                  placeholder="https://example.com/cert/123"
                />
                <datalist id="existing-cert-urls">
                  {existingCertUrls.map((url: string) => (
                    <option key={url} value={url} />
                  ))}
                </datalist>
              </label>
              <label className="field-block field-span-2">
                <span>Image URL</span>
                <input
                  name="imageUrl"
                  placeholder="https://example.com/diamond.jpg"
                />
              </label>
              <label className="field-block">
                <span>Cut</span>
                <input name="cut" defaultValue="Excellent" />
              </label>
              <label className="field-block">
                <span>Polish</span>
                <input name="polish" defaultValue="Excellent" />
              </label>
              <label className="field-block">
                <span>Symmetry</span>
                <input name="symmetry" defaultValue="Excellent" />
              </label>
              <label className="field-block">
                <span>Measurements</span>
                <input name="measurements" placeholder="6.8 x 6.8 x 4.2 mm" />
              </label>
              <label className="field-block">
                <span>Table %</span>
                <input name="tablePercent" type="number" step="0.1" min="0" defaultValue="0" />
              </label>
              <label className="field-block">
                <span>Depth %</span>
                <input name="depthPercent" type="number" step="0.1" min="0" defaultValue="0" />
              </label>
              <label className="field-block">
                <span>Fluorescence</span>
                <input name="fluorescence" defaultValue="None" />
              </label>
              <label className="field-block">
                <span>Origin</span>
                <input name="origin" defaultValue="India" />
              </label>
              <label className="field-block field-span-2">
                <span>Card caption</span>
                <input name="cardCaption" placeholder="Short summary for the catalog card" />
              </label>
              <label className="field-block field-span-2">
                <span>Description</span>
                <textarea name="description" rows={4} placeholder="Internal notes or product description" />
              </label>
              <label className="field-block">
                <span>Availability</span>
                <select name="availability" defaultValue="available">
                  <option value="available">Available</option>
                  <option value="reserved">Reserved</option>
                  <option value="sold">Sold</option>
                </select>
              </label>
            </div>

            <div className="form-actions">
              <button className="button-primary" type="submit">
                Save diamond
              </button>
            </div>
          </form>
        </article>

        <article className="intake-card">
          <div className="vendor-panel-header">
            <div>
              <p className="eyebrow">Spreadsheet import</p>
              <h2>Upload CSV or XLSX</h2>
            </div>
          </div>

          <form
            className="intake-form"
            method="post"
            action={`/api/vendors/diamonds/upload${shopParam}`}
            encType="multipart/form-data"
          >
            <input type="hidden" name="mode" value="upload" />
            <label className="field-block">
              <span>Vendor assignment</span>
              <select name="vendorRef" defaultValue={selectedVendorSlug}>
                {vendors.map((vendor) => (
                  <option key={vendor.id} value={vendor.slug}>
                    {vendor.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field-block">
              <span>Spreadsheet file</span>
              <input name="sheet" type="file" accept=".csv,.xlsx,.xls" required />
            </label>
            <p className="muted-copy">
              Expected columns include `Cts`, `Color`, `Purity`, `Lab`, `Cut`, `Polish`,
              `Symm`, `PartyValue`, `Shape`, `SHAPEDISCRIPTION`, and `ReportNo`.
            </p>
            <div className="form-actions">
              <button className="button-primary" type="submit">
                Import sheet
              </button>
            </div>
          </form>
        </article>
      </section>
    </main>
  );
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(value);
}
