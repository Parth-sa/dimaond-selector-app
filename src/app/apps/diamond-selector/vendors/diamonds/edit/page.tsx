import { notFound, redirect } from "next/navigation";
import { loadManualDiamondsSync, saveManualDiamonds } from "@/lib/diamond-storage";
import type { DiamondRecord } from "@/lib/types";

export default async function EditDiamondPage({
  searchParams
}: {
  searchParams: Promise<{ id?: string; shop?: string }>;
}) {
  const params = await searchParams;
  const diamondId = params.id;
  const shop = typeof params.shop === "string" ? params.shop : "ab159-ysv5urnh.myshopify.com";
  const shopParam = shop ? `?shop=${shop}` : "";

  if (!diamondId) {
    redirect(`/apps/diamond-selector/vendors/diamonds${shopParam}`);
  }

  const diamonds = loadManualDiamondsSync(shop);
  const diamond = diamonds.find((d) => String(d.id) === diamondId);

  if (!diamond) {
    notFound();
  }

  return (
    <main className="diamond-intake-shell">
      <style>{`
        @media (max-width: 768px) {
          .diamond-intake-shell .intake-card { padding: 1rem !important; }
          .diamond-intake-shell .form-grid { grid-template-columns: 1fr !important; }
          .diamond-intake-shell .vendor-hero { flex-direction: column !important; text-align: center; }
          .diamond-intake-shell .vendor-hero__actions { justify-content: center !important; }
        }
      `}</style>
      <section className="vendor-hero">
        <div className="vendor-hero__copy">
          <p className="eyebrow">Edit diamond</p>
          <h1>{diamond.title}</h1>
          <p className="muted-copy large-copy">
            Update the details for this diamond and save.
          </p>
        </div>
        <div className="vendor-hero__actions">
          <a className="button-secondary" href={`/apps/diamond-selector/vendors/diamonds${shopParam}`}>
            ← Back to diamonds
          </a>
        </div>
      </section>

      <section className="intake-card">
        <form className="intake-form" method="post" action={`/api/vendors/diamonds/update${shopParam}`}>
          <input type="hidden" name="diamondId" value={diamond.id} />
          
          <div className="form-grid">
            <label className="field-block field-span-2">
              <span>Title</span>
              <input name="title" defaultValue={diamond.title} required />
            </label>
            <label className="field-block">
              <span>Vendor</span>
              <input name="vendorRef" defaultValue={diamond.vendorRef} />
            </label>
            <label className="field-block">
              <span>Shape</span>
              <select name="shape" defaultValue={diamond.shape}>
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
              <select name="growthType" defaultValue={diamond.growthType}>
                <option value="lab-grown">Lab-grown</option>
                <option value="natural">Natural</option>
              </select>
            </label>
            <label className="field-block">
              <span>Carat</span>
              <input name="carat" type="number" step="0.01" min="0" defaultValue={diamond.carat} required />
            </label>
            <label className="field-block">
              <span>Price</span>
              <input name="price" type="number" step="1" min="0" defaultValue={diamond.price} required />
            </label>
            <label className="field-block">
              <span>Color</span>
              <input name="color" defaultValue={diamond.color} />
            </label>
            <label className="field-block">
              <span>Clarity</span>
              <input name="clarity" defaultValue={diamond.clarity} />
            </label>
            <label className="field-block">
              <span>Certificate</span>
              <input name="certificate" defaultValue={diamond.certificate} />
            </label>
            <label className="field-block field-span-2">
              <span>Certificate URL</span>
              <input
                name="certificateUrl"
                defaultValue={(diamond as any).certificateUrl || ""}
                placeholder="https://example.com/cert/123"
              />
            </label>
            <label className="field-block field-span-2">
              <span>Image URL</span>
              <input
                name="imageUrl"
                defaultValue={(diamond as any).imageUrl || ""}
                placeholder="https://example.com/diamond.jpg"
              />
              {((diamond as any).imageUrl) && (
                <img
                  src={(diamond as any).imageUrl}
                  alt="Current diamond image"
                  style={{ marginTop: "0.5rem", maxWidth: "200px", borderRadius: "8px", border: "1px solid #ddd" }}
                />
              )}
            </label>
            <label className="field-block">
              <span>Cut</span>
              <input name="cut" defaultValue={diamond.cut} />
            </label>
            <label className="field-block">
              <span>Polish</span>
              <input name="polish" defaultValue={diamond.polish} />
            </label>
            <label className="field-block">
              <span>Symmetry</span>
              <input name="symmetry" defaultValue={diamond.symmetry} />
            </label>
            <label className="field-block">
              <span>Measurements</span>
              <input name="measurements" defaultValue={diamond.measurements} />
            </label>
            <label className="field-block">
              <span>Table %</span>
              <input name="tablePercent" type="number" step="0.1" min="0" defaultValue={diamond.tablePercent} />
            </label>
            <label className="field-block">
              <span>Depth %</span>
              <input name="depthPercent" type="number" step="0.1" min="0" defaultValue={diamond.depthPercent} />
            </label>
            <label className="field-block">
              <span>Fluorescence</span>
              <input name="fluorescence" defaultValue={diamond.fluorescence} />
            </label>
            <label className="field-block">
              <span>Origin</span>
              <input name="origin" defaultValue={diamond.origin} />
            </label>
            <label className="field-block field-span-2">
              <span>Card caption</span>
              <input name="cardCaption" defaultValue={diamond.cardCaption} />
            </label>
            <label className="field-block field-span-2">
              <span>Description</span>
              <textarea name="description" rows={4} defaultValue={diamond.description} />
            </label>
            <label className="field-block">
              <span>Availability</span>
              <select name="availability" defaultValue={diamond.availability}>
                <option value="available">Available</option>
                <option value="reserved">Reserved</option>
                <option value="sold">Sold</option>
              </select>
            </label>
          </div>

          <div className="form-actions">
            <button className="button-primary" type="submit">
              Update diamond
            </button>
            <a href={`/apps/diamond-selector/vendors/diamonds/inventory${shopParam}`} className="button-secondary">
              Cancel
            </a>
          </div>
        </form>
      </section>
    </main>
  );
}
