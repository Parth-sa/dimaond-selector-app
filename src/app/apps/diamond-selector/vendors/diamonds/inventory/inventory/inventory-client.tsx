"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import BulkDeleteControls from "@/components/admin/bulk-delete-controls";
import type { DiamondRecord, MasterPricingRule } from "@/lib/types";

type InventoryClientProps = {
  initialDiamonds: DiamondRecord[];
  shop: string;
  filters: {
    shape: string;
    color: string;
    clarity: string;
    certificate: string;
    search: string;
    page: number;
  };
};

type MasterPricingSettings = {
  rules: MasterPricingRule[];
};

function FilterToggle() {
  return (
    <button
      type="button"
      className="button-secondary button-small filter-toggle-btn"
      style={{ background: "transparent", border: "1px solid #ccc" }}
      onClick={() => {
        const panel = document.querySelector(".filter-panel");
        if (panel) {
          panel.classList.toggle("filter-open");
        }
      }}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <line x1="4" y1="6" x2="20" y2="6" />
        <line x1="8" y1="12" x2="20" y2="12" />
        <line x1="12" y1="18" x2="20" y2="18" />
        <circle cx="6" cy="6" r="2" fill="currentColor" />
        <circle cx="10" cy="12" r="2" fill="currentColor" />
        <circle cx="14" cy="18" r="2" fill="currentColor" />
      </svg>
      Filters
    </button>
  );
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(value);
}

function createEmptyPricingRule(index: number): MasterPricingRule {
  return {
    id: `rule-${Date.now()}-${index}`,
    minCarat: 0,
    maxCarat: 1,
    minPrice: undefined,
    maxPrice: undefined,
    markupPercent: 0,
    enabled: true
  };
}

function buildInventoryHref(
  shop: string,
  filters: InventoryClientProps["filters"],
  overrides?: Partial<InventoryClientProps["filters"]>,
  clearFilters = false
) {
  const params = new URLSearchParams();
  const nextFilters = { ...filters, ...overrides };

  if (shop) {
    params.set("shop", shop);
  }

  if (!clearFilters) {
    if (nextFilters.page > 1) {
      params.set("page", String(nextFilters.page));
    }
    if (nextFilters.shape) {
      params.set("shape", nextFilters.shape);
    }
    if (nextFilters.color) {
      params.set("color", nextFilters.color);
    }
    if (nextFilters.clarity) {
      params.set("clarity", nextFilters.clarity);
    }
    if (nextFilters.certificate) {
      params.set("certificate", nextFilters.certificate);
    }
    if (nextFilters.search) {
      params.set("search", nextFilters.search);
    }
  }

  const query = params.toString();
  return `/apps/diamond-selector/vendors/diamonds/inventory${query ? `?${query}` : ""}`;
}

export default function InventoryClient({ shop, filters }: InventoryClientProps) {
  const [manualDiamonds, setManualDiamonds] = useState<DiamondRecord[]>([]);
  const [initialLoadDone, setInitialLoadDone] = useState(false);
  const [pricingSettings, setPricingSettings] = useState<MasterPricingSettings>({ rules: [] });
  const [pricingLoading, setPricingLoading] = useState(true);
  const [pricingSaving, setPricingSaving] = useState(false);
  const [pricingNotice, setPricingNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    setInitialLoadDone(false);

    fetch(`/api/vendors/diamonds/inventory?shop=${encodeURIComponent(shop)}`, {
      signal: controller.signal
    })
      .then((response) => response.json())
      .then((data) => {
        if (controller.signal.aborted) {
          return;
        }

        setManualDiamonds(Array.isArray(data.diamonds) ? data.diamonds : []);
        setInitialLoadDone(true);
      })
      .catch(() => {
        if (controller.signal.aborted) {
          return;
        }

        setManualDiamonds([]);
        setInitialLoadDone(true);
      });

    return () => {
      controller.abort();
    };
  }, [shop]);

  useEffect(() => {
    const controller = new AbortController();
    setPricingLoading(true);
    setPricingNotice("");

    fetch(`/api/master-pricing?shop=${encodeURIComponent(shop)}`, {
      signal: controller.signal
    })
      .then((response) => response.json())
      .then((data) => {
        if (controller.signal.aborted) {
          return;
        }

        setPricingSettings({
          rules: Array.isArray(data?.settings?.rules) ? data.settings.rules : []
        });
        setPricingLoading(false);
      })
      .catch(() => {
        if (controller.signal.aborted) {
          return;
        }

        setPricingSettings({ rules: [] });
        setPricingLoading(false);
      });

    return () => controller.abort();
  }, [shop]);

  const normalizedShape = filters.shape.toLowerCase();
  const normalizedColor = filters.color.toLowerCase();
  const normalizedClarity = filters.clarity.toLowerCase();
  const normalizedCertificate = filters.certificate.toLowerCase();
  const normalizedSearch = filters.search.toLowerCase().trim();

  const filteredDiamonds = useMemo(() => {
    if (!initialLoadDone) {
      return manualDiamonds;
    }

    return manualDiamonds.filter((diamond) => {
      if (normalizedShape && diamond.shape.toLowerCase() !== normalizedShape) {
        return false;
      }
      if (normalizedColor && diamond.color.toLowerCase() !== normalizedColor) {
        return false;
      }
      if (normalizedClarity && diamond.clarity.toLowerCase() !== normalizedClarity) {
        return false;
      }
      if (normalizedCertificate && diamond.certificate.toLowerCase() !== normalizedCertificate) {
        return false;
      }
      if (normalizedSearch && !diamond.title.toLowerCase().includes(normalizedSearch)) {
        return false;
      }

      return true;
    });
  }, [
    initialLoadDone,
    manualDiamonds,
    normalizedCertificate,
    normalizedClarity,
    normalizedColor,
    normalizedSearch,
    normalizedShape
  ]);

  if (!initialLoadDone) {
    return (
      <main className="diamond-intake-shell">
        <div style={{ padding: "2rem", textAlign: "center" }}>Loading diamonds...</div>
      </main>
    );
  }

  const totalDiamonds = manualDiamonds.length;
  const totalValue = manualDiamonds.reduce((sum, diamond) => sum + diamond.price, 0);
  const totalCarats = manualDiamonds.reduce((sum, diamond) => sum + diamond.carat, 0);
  const shapesCount = manualDiamonds.reduce((map, diamond) => {
    map[diamond.shape] = (map[diamond.shape] || 0) + 1;
    return map;
  }, {} as Record<string, number>);
  const topShapes = Object.entries(shapesCount)
    .sort((left, right) => right[1] - left[1])
    .slice(0, 3)
    .map(([shape, count]) => `${shape} (${count})`);

  const uniqueShapes = Array.from(new Set(manualDiamonds.map((diamond) => diamond.shape))).sort();
  const uniqueColors = Array.from(new Set(manualDiamonds.map((diamond) => diamond.color))).sort();
  const uniqueClarity = Array.from(new Set(manualDiamonds.map((diamond) => diamond.clarity))).sort();
  const uniqueCertificates = Array.from(new Set(manualDiamonds.map((diamond) => diamond.certificate))).sort();

  const diamondsPerPage = 50;
  const filteredTotal = filteredDiamonds.length;
  const totalPages = Math.max(1, Math.ceil(filteredTotal / diamondsPerPage));
  const currentPage = Math.min(Math.max(1, filters.page || 1), totalPages);
  const pageStart = (currentPage - 1) * diamondsPerPage;
  const pageEnd = pageStart + diamondsPerPage;
  const pagedDiamonds = filteredDiamonds.slice(pageStart, pageEnd);
  const hasFilters =
    normalizedShape ||
    normalizedColor ||
    normalizedClarity ||
    normalizedCertificate ||
    normalizedSearch;
  const shopParam = shop ? `?shop=${encodeURIComponent(shop)}` : "";

  async function savePricingSettings() {
    setPricingSaving(true);
    setPricingNotice("");

    try {
      const response = await fetch("/api/master-pricing", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          shop,
          rules: pricingSettings.rules
        })
      });

      if (!response.ok) {
        throw new Error("Failed to save master pricing rules.");
      }

      const data = await response.json();
      setPricingSettings({
        rules: Array.isArray(data?.settings?.rules) ? data.settings.rules : []
      });
      setPricingNotice("Master pricing saved.");
    } catch (error) {
      setPricingNotice(error instanceof Error ? error.message : "Failed to save master pricing rules.");
    } finally {
      setPricingSaving(false);
    }
  }

  return (
    <main className="diamond-intake-shell">
      <section className="vendor-hero">
        <div className="vendor-hero__copy">
          <p className="eyebrow">Diamond inventory</p>
          <h1>All saved diamonds for this shop.</h1>
          <p className="muted-copy large-copy">
            Browse, edit, or bulk-delete diamonds that have been saved locally.
          </p>
        </div>
        <div className="vendor-hero__actions">
          <Link className="button-secondary" href={`/apps/diamond-selector/vendors/diamonds${shopParam}`}>
            Add diamonds
          </Link>
          <Link className="button-secondary" href={shopParam ? `/${shopParam}` : "/"}>
            Back to dashboard
          </Link>
        </div>
      </section>

      {totalDiamonds > 0 && (
        <section className="diamond-stats-grid">
          <article className="diamond-stat-card">
            <span className="diamond-stat-label">Total Diamonds</span>
            <strong className="diamond-stat-value">{totalDiamonds}</strong>
          </article>
          <article className="diamond-stat-card">
            <span className="diamond-stat-label">Total Value</span>
            <strong className="diamond-stat-value">{formatCurrency(totalValue)}</strong>
          </article>
          <article className="diamond-stat-card">
            <span className="diamond-stat-label">Total Carats</span>
            <strong className="diamond-stat-value">{totalCarats.toFixed(2)} ct</strong>
          </article>
          <article className="diamond-stat-card">
            <span className="diamond-stat-label">Top Shapes</span>
            <strong className="diamond-stat-value diamond-stat-shapes">{topShapes.join(", ")}</strong>
          </article>
        </section>
      )}

      <section className="intake-card" style={{ marginBottom: "1.5rem" }}>
        <div className="vendor-panel-header">
          <div>
            <p className="eyebrow">Master pricing</p>
            <h2>Master pricing rules</h2>
            <p className="muted-copy">
              Example: define carat ranges or price ranges with a markup percent. Price ranges take precedence when both are present.
            </p>
          </div>
          <button
            type="button"
            className="button-secondary button-small"
            onClick={() =>
              setPricingSettings((current) => ({
                rules: [...current.rules, createEmptyPricingRule(current.rules.length)]
              }))
            }
          >
            Add rule
          </button>
        </div>

        {pricingLoading ? (
          <div style={{ padding: "1rem 0" }}>Loading pricing rules...</div>
        ) : (
          <>
            <div style={{ display: "grid", gap: "0.75rem" }}>
              {pricingSettings.rules.length > 0 ? (
                pricingSettings.rules.map((rule, index) => (
                  <div
                    key={rule.id}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr 1fr 1fr 1fr auto",
                      gap: "0.75rem",
                      alignItems: "end"
                    }}
                  >
                    <label>
                      <span className="eyebrow" style={{ display: "block", marginBottom: "0.35rem" }}>Min price</span>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={rule.minPrice ?? ""}
                        onChange={(event) => {
                          const raw = event.target.value;
                          const value = raw === "" ? undefined : Number(raw);
                          setPricingSettings((current) => ({
                            rules: current.rules.map((entry) =>
                              entry.id === rule.id ? { ...entry, minPrice: value } : entry
                            )
                          }));
                        }}
                      />
                    </label>
                    <label>
                      <span className="eyebrow" style={{ display: "block", marginBottom: "0.35rem" }}>Max price</span>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={rule.maxPrice ?? ""}
                        onChange={(event) => {
                          const raw = event.target.value;
                          const value = raw === "" ? undefined : Number(raw);
                          setPricingSettings((current) => ({
                            rules: current.rules.map((entry) =>
                              entry.id === rule.id ? { ...entry, maxPrice: value } : entry
                            )
                          }));
                        }}
                      />
                    </label>
                    <label>
                      <span className="eyebrow" style={{ display: "block", marginBottom: "0.35rem" }}>Min carat</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={rule.minCarat ?? ""}
                        onChange={(event) => {
                          const raw = event.target.value;
                          const value = raw === "" ? undefined : Number(raw);
                          setPricingSettings((current) => ({
                            rules: current.rules.map((entry) =>
                              entry.id === rule.id ? { ...entry, minCarat: value } : entry
                            )
                          }));
                        }}
                      />
                    </label>
                    <label>
                      <span className="eyebrow" style={{ display: "block", marginBottom: "0.35rem" }}>Max carat</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={rule.maxCarat ?? ""}
                        onChange={(event) => {
                          const raw = event.target.value;
                          const value = raw === "" ? undefined : Number(raw);
                          setPricingSettings((current) => ({
                            rules: current.rules.map((entry) =>
                              entry.id === rule.id ? { ...entry, maxCarat: value } : entry
                            )
                          }));
                        }}
                      />
                    </label>
                    <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                      <label style={{ display: "flex", gap: "0.5rem", alignItems: "center", paddingBottom: "0.4rem" }}>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={rule.markupPercent}
                          onChange={(event) => {
                            const value = Number(event.target.value);
                            setPricingSettings((current) => ({
                              rules: current.rules.map((entry) =>
                                entry.id === rule.id ? { ...entry, markupPercent: Number.isFinite(value) ? value : 0 } : entry
                              )
                            }));
                          }}
                          style={{ width: "5.5rem" }}
                        />
                        <span>%</span>
                      </label>
                      <label style={{ display: "flex", gap: "0.5rem", alignItems: "center", paddingBottom: "0.4rem" }}>
                        <input
                          type="checkbox"
                          checked={rule.enabled}
                          onChange={(event) => {
                            setPricingSettings((current) => ({
                              rules: current.rules.map((entry) =>
                                entry.id === rule.id ? { ...entry, enabled: event.target.checked } : entry
                              )
                            }));
                          }}
                        />
                        <span>Enabled</span>
                      </label>
                    </div>
                    <button
                      type="button"
                      className="button-secondary button-small button-danger"
                      onClick={() =>
                        setPricingSettings((current) => ({
                          rules: current.rules.filter((entry) => entry.id !== rule.id)
                        }))
                      }
                    >
                      Remove
                    </button>
                  </div>
                ))
              ) : (
                <p className="muted-copy">No master pricing rules yet.</p>
              )}
            </div>

            <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", marginTop: "1rem", flexWrap: "wrap" }}>
              <button
                type="button"
                className="button-primary button-small"
                onClick={savePricingSettings}
                disabled={pricingSaving}
              >
                {pricingSaving ? "Saving..." : "Save master pricing"}
              </button>
              {pricingNotice ? <span className="muted-copy">{pricingNotice}</span> : null}
            </div>
          </>
        )}
      </section>

      <section className="intake-card intake-card--list">
        {manualDiamonds.length > 0 && (
          <div>
            <style>{`
              @media (max-width: 768px) {
                .filter-panel { display: none; flex-direction: column; }
                .filter-panel.filter-open { display: flex; }
                .diamond-intake-shell .intake-table-wrap { overflow-x: auto; }
                .diamond-intake-shell .intake-table { min-width: 800px; }
                .diamond-intake-shell .vendor-hero { flex-direction: column; text-align: center; }
                .diamond-intake-shell .vendor-hero__actions { justify-content: center; }
                .diamond-intake-shell .diamond-stats-grid { grid-template-columns: 1fr 1fr; }
                .diamond-intake-shell .vendor-panel-header { flex-direction: column; align-items: flex-start; gap: 0.5rem; }
              }
              .filter-toggle-btn { display: flex; align-items: center; gap: 0.5rem; cursor: pointer; }
            `}</style>
            <div
              style={{
                display: "flex",
                gap: "0.5rem",
                marginBottom: "0.75rem",
                alignItems: "center"
              }}
            >
              <FilterToggle />
              {hasFilters && (
                <Link
                  href={buildInventoryHref(shop, filters, { page: 1 }, true)}
                  className="button-secondary button-small"
                  style={{ textDecoration: "none" }}
                >
                  Clear
                </Link>
              )}
            </div>
            <form
              method="get"
              action="/apps/diamond-selector/vendors/diamonds/inventory"
              className="filter-panel diamond-toolbar"
              style={{
                marginBottom: "1rem",
                display: "flex",
                flexWrap: "wrap",
                gap: "0.75rem",
                alignItems: "center"
              }}
            >
              {shop && <input type="hidden" name="shop" value={shop} />}
              <input
                type="text"
                name="search"
                defaultValue={filters.search}
                placeholder="Search title..."
                style={{
                  flex: "1 1 100%",
                  padding: "0.5rem 0.75rem",
                  border: "1px solid #ccc",
                  borderRadius: "6px",
                  fontSize: "0.9rem"
                }}
              />
              <select
                name="shape"
                defaultValue={filters.shape}
                style={{
                  flex: "1 1 calc(50% - 0.375rem)",
                  padding: "0.5rem 0.75rem",
                  border: "1px solid #ccc",
                  borderRadius: "6px",
                  fontSize: "0.9rem"
                }}
              >
                <option value="">All Shapes</option>
                {uniqueShapes.map((shape) => (
                  <option key={shape} value={shape}>
                    {shape.charAt(0).toUpperCase() + shape.slice(1)}
                  </option>
                ))}
              </select>
              <select
                name="color"
                defaultValue={filters.color}
                style={{
                  flex: "1 1 calc(50% - 0.375rem)",
                  padding: "0.5rem 0.75rem",
                  border: "1px solid #ccc",
                  borderRadius: "6px",
                  fontSize: "0.9rem"
                }}
              >
                <option value="">All Colors</option>
                {uniqueColors.map((color) => (
                  <option key={color} value={color}>
                    {color}
                  </option>
                ))}
              </select>
              <select
                name="clarity"
                defaultValue={filters.clarity}
                style={{
                  flex: "1 1 calc(50% - 0.375rem)",
                  padding: "0.5rem 0.75rem",
                  border: "1px solid #ccc",
                  borderRadius: "6px",
                  fontSize: "0.9rem"
                }}
              >
                <option value="">All Clarity</option>
                {uniqueClarity.map((clarity) => (
                  <option key={clarity} value={clarity}>
                    {clarity}
                  </option>
                ))}
              </select>
              <select
                name="certificate"
                defaultValue={filters.certificate}
                style={{
                  flex: "1 1 calc(50% - 0.375rem)",
                  padding: "0.5rem 0.75rem",
                  border: "1px solid #ccc",
                  borderRadius: "6px",
                  fontSize: "0.9rem"
                }}
              >
                <option value="">All Certificates</option>
                {uniqueCertificates.map((certificate) => (
                  <option key={certificate} value={certificate}>
                    {certificate}
                  </option>
                ))}
              </select>
              <button type="submit" className="button-primary button-small" style={{ width: "100%" }}>
                Apply Filters
              </button>
            </form>
          </div>
        )}

        <div className="vendor-panel-header">
          <div>
            <p className="eyebrow">Diamond inventory</p>
            <h2>
              {filteredTotal} of {totalDiamonds} diamonds
              {hasFilters && (
                <span
                  style={{
                    fontSize: "0.85em",
                    fontWeight: "normal",
                    marginLeft: "0.5rem",
                    color: "#666"
                  }}
                >
                  (filtered)
                </span>
              )}
            </h2>
          </div>
          {manualDiamonds.length > 0 && (
            <button
              type="button"
              id="bulk-delete-btn"
              className="button-secondary button-small button-danger"
              style={{ display: "none" }}
            >
              Delete Selected
            </button>
          )}
        </div>

        {manualDiamonds.length > 0 && (
          <form id="bulk-delete-form" method="post" action={`/api/vendors/diamonds/bulk-delete${shopParam}`}>
            <div id="bulk-delete-selected" style={{ display: "none" }}>
              {manualDiamonds.map((diamond) => (
                <input
                  key={diamond.id}
                  type="hidden"
                  name="diamondIds[]"
                  value={diamond.id}
                  className="bulk-delete-id"
                />
              ))}
            </div>
          </form>
        )}

        <div className="intake-table-wrap">
          <table className="intake-table">
            <thead>
              <tr>
                <th style={{ width: "40px" }}>
                  <input type="checkbox" id="select-all-diamonds" title="Select all" />
                </th>
                <th>Diamond</th>
                <th>Shape</th>
                <th>Carat</th>
                <th>Color</th>
                <th>Clarity</th>
                <th>Certificate</th>
                <th>Price</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="diamond-table-body">
              {pagedDiamonds.length > 0 ? (
                pagedDiamonds.map((diamond) => (
                  <tr
                    key={diamond.id}
                    data-diamond-id={diamond.id}
                    data-shape={diamond.shape.toLowerCase()}
                    data-certificate={diamond.certificate.toLowerCase()}
                    data-color={diamond.color.toLowerCase()}
                    data-clarity={diamond.clarity.toLowerCase()}
                    data-title={diamond.title.toLowerCase()}
                  >
                    <td>
                      <input type="checkbox" className="diamond-checkbox" value={diamond.id} />
                    </td>
                    <td>
                      <div className="vendor-diamond-cell">
                        <div className="vendor-diamond-thumb" aria-hidden="true">
                          {(diamond as DiamondRecord & { imageUrl?: string }).imageUrl && (
                            <img
                              src={(diamond as DiamondRecord & { imageUrl?: string }).imageUrl}
                              alt={diamond.title}
                              style={{
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                                borderRadius: "4px"
                              }}
                            />
                          )}
                        </div>
                        <div>
                          <strong>{diamond.title}</strong>
                          <span>{diamond.cardCaption}</span>
                        </div>
                      </div>
                    </td>
                    <td>{diamond.shape}</td>
                    <td>{diamond.carat.toFixed(2)} ct</td>
                    <td>{diamond.color}</td>
                    <td>{diamond.clarity}</td>
                    <td>
                      {(diamond as DiamondRecord & { certificateUrl?: string }).certificateUrl ? (
                        <a
                          href={(diamond as DiamondRecord & { certificateUrl?: string }).certificateUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="cert-link"
                        >
                          {diamond.certificate} view
                        </a>
                      ) : (
                        diamond.certificate
                      )}
                    </td>
                    <td>{formatCurrency(diamond.price)}</td>
                    <td>
                      <div className="vendor-diamond-actions">
                        <Link
                          href={`/apps/diamond-selector/vendors/diamonds/edit?id=${diamond.id}${shop ? `&shop=${encodeURIComponent(shop)}` : ""}`}
                          className="button-secondary button-small"
                        >
                          Edit
                        </Link>
                        <form
                          method="post"
                          action={`/api/vendors/diamonds/delete${shopParam}`}
                          style={{ display: "inline" }}
                        >
                          <input type="hidden" name="diamondId" value={diamond.id} />
                          <button type="submit" className="button-secondary button-small button-danger">
                            Delete
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9}>
                    <div className="empty-panel">
                      <p className="eyebrow">No diamonds</p>
                      <h3>No diamonds found.</h3>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div
            className="diamond-pagination"
            style={{
              marginTop: "1rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "1rem"
            }}
          >
            <span className="muted-copy" style={{ fontSize: "0.9rem" }}>
              Showing {pageStart + 1}-{Math.min(pageEnd, filteredTotal)} of {filteredTotal}
            </span>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
              {currentPage > 1 && (
                <Link
                  href={buildInventoryHref(shop, filters, { page: currentPage - 1 })}
                  className="button-secondary button-small"
                >
                  Prev
                </Link>
              )}
              {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => {
                const showPage = page <= 3 || page > totalPages - 3 || Math.abs(page - currentPage) <= 1;
                const showEllipsis =
                  (page === 4 && currentPage > 5) ||
                  (page === totalPages - 3 && currentPage < totalPages - 4);

                if (!showPage && !showEllipsis) {
                  return null;
                }

                if (!showPage && showEllipsis) {
                  return (
                    <span key={`ellipsis-${page}`} style={{ padding: "0.4rem 0.5rem" }}>
                      ...
                    </span>
                  );
                }

                return (
                  <Link
                    key={page}
                    href={buildInventoryHref(shop, filters, { page })}
                    className={`button-secondary button-small${page === currentPage ? " active" : ""}`}
                    style={
                      page === currentPage
                        ? { background: "var(--accent)", color: "#fff", borderColor: "var(--accent)" }
                        : {}
                    }
                  >
                    {page}
                  </Link>
                );
              })}
              {currentPage < totalPages && (
                <Link
                  href={buildInventoryHref(shop, filters, { page: currentPage + 1 })}
                  className="button-secondary button-small"
                >
                  Next
                </Link>
              )}
            </div>
          </div>
        )}
      </section>

      <BulkDeleteControls />
    </main>
  );
}
