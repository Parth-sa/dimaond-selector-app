"use client";

import { useEffect, useState } from "react";
import type { DiamondRecord, MasterPricingRule } from "@/lib/types";

interface DiamondDetailPanelProps {
  diamond: DiamondRecord;
  selectionUrl: string;
  shop?: string;
}

const COLOR_GRADES = ["J", "I", "H", "G", "F", "E", "D"];
const CLARITY_GRADES = ["SI2", "SI1", "VS2", "VS1", "VVS2", "VVS1", "IF", "FL"];

export function DiamondDetailPanel({ diamond, selectionUrl, shop }: DiamondDetailPanelProps) {
  const [masterPricingRules, setMasterPricingRules] = useState<MasterPricingRule[] | null>(null);

  const LOCAL_MASTER_PRICING_FALLBACK: MasterPricingRule[] = [
    {
      id: "rule-0",
      minCarat: 0,
      maxCarat: 2,
      markupPercent: 200,
      enabled: true
    }
  ];

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const shopParam = encodeURIComponent(shop || "ab159-ysv5urnh.myshopify.com");
        const res = await fetch(`/apps/diamond-selector/api/master-pricing?shop=${shopParam}`, { credentials: 'same-origin' });
        if (!mounted) return;
        if (!res.ok) {
          setMasterPricingRules(LOCAL_MASTER_PRICING_FALLBACK);
          return;
        }
        const data = await res.json();
        const rules = Array.isArray(data?.settings?.rules) ? data.settings.rules : LOCAL_MASTER_PRICING_FALLBACK;
        setMasterPricingRules(rules);
      } catch (e) {
        if (!mounted) return;
        setMasterPricingRules(LOCAL_MASTER_PRICING_FALLBACK);
      }
    })();
    return () => { mounted = false; };
  }, []);

  function computeAdjustedDiamondPrice(originalPrice: number, carat: number) {
    if (!Array.isArray(masterPricingRules) || masterPricingRules.length === 0) return originalPrice;

    const priceRule = masterPricingRules.find((r) => {
      if (!r.enabled) return false;
      if (typeof r.minPrice === "number" && typeof r.maxPrice === "number") {
        return originalPrice >= r.minPrice && originalPrice <= r.maxPrice;
      }
      return false;
    });

    const caratRule = masterPricingRules.find((r) => {
      if (!r.enabled) return false;
      if (typeof r.minCarat === "number" && typeof r.maxCarat === "number") {
        return carat >= r.minCarat && carat <= r.maxCarat;
      }
      return false;
    });

    const rule = priceRule ?? caratRule ?? null;
    if (!rule) return originalPrice;
    const adjusted = originalPrice * (1 + (rule.markupPercent / 100));
    return Math.round(adjusted * 100) / 100;
  }

  function formatCurrency(amount: number) {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
  }

  return (
    <div className="selector-detail-panel">
      {/* Left: Image */}
      <div className="selector-detail-image">
        {diamond.imageUrl ? (
          <img src={diamond.imageUrl} alt={diamond.title} />
        ) : (
          <div className="selector-detail-image__placeholder" />
        )}
        <span className="selector-detail-image__zoom">&#128269;</span>
      </div>

      {/* Right: Details */}
      <div className="selector-detail-body">
        {/* Header: Title + Price */}
      <div className="selector-detail-body1">

        <div className="selector-detail-header">
          <h3 className="selector-detail-header__title">
            {diamond.carat.toFixed(2)}ct {diamond.shape} Diamond
          </h3>
          <span className="selector-detail-header__price">
            {formatCurrency(computeAdjustedDiamondPrice(diamond.price, diamond.carat))}
          </span>
        </div>

        {/* Color Scale */}
        <div className="selector-detail-section">
          <div className="selector-visual-scale">
            {COLOR_GRADES.map((grade) => (
              <span
                key={grade}
                className={`selector-visual-scale__item${diamond.color === grade ? " active" : ""}`}
              >
                {grade}
              </span>
            ))}
          </div>
          <div className="selector-visual-scale__labels">
            <span>Faint Color</span>
            <span>    Near Colorless</span>
            <span>Colorless</span>
          </div>
        </div>

        {/* Clarity Scale */}
        <div className="selector-detail-section">
          <div className="selector-visual-scale">
            {CLARITY_GRADES.map((grade) => (
              <span
                key={grade}
                className={`selector-visual-scale__item${diamond.clarity === grade ? " active" : ""}`}
              >
                {grade}
              </span>
            ))}
          </div>
          <div className="selector-visual-scale__labels">
            <span>Slightly Included</span>
            <span>Very Slightly</span>
            <span>VVS</span>
            <span>Flawless</span>
          </div>
        </div>
      </div>
      <div className="selector-detail-body2">
        {/* Specs (right-aligned) */}
        <div className="selector-detail-specs">
          <div className="selector-detail-specs__row">
            <span>Measurements : </span>
            <strong>{diamond.measurements}</strong>
          </div>
          <div className="selector-detail-specs__row">
            <span>Polish : </span>
            <strong>{diamond.polish}</strong>
          </div>
          <div className="selector-detail-specs__row">
            <span>Symmetry</span><span> : </span>
            <strong> {diamond.symmetry}</strong>
          </div>
        </div>
      </div>
        {/* CTAs */}
        <div className="selector-detail-actions">
          <a className="button-primary button-primary--cta" href={selectionUrl}>
            {formatCurrency(computeAdjustedDiamondPrice(diamond.price, diamond.carat))} — ADD THIS DIAMOND
          </a>
          
        </div>
        <div className="selector-detail-actions"><button
            className="button-secondary button-secondary--specialist"
            type="button"
            disabled
          >
            SPEAK WITH A SPECIALIST
          </button>
          </div>
      </div>
    </div>
  );
}
