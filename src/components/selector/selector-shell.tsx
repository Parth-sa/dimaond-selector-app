"use client";

import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useTransition, type CSSProperties, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Box from "@mui/material/Box";
import Slider from "@mui/material/Slider";
import { DiamondCard } from "@/components/selector/diamond-card";
import { DiamondDetailPanel } from "@/components/selector/DiamondDetailPanel";
import type { DiamondRecord, SettingRecord, DiamondSort, MasterPricingRule } from "@/lib/types";

const CLARITY_LABELS = ["SI2", "SI1", "VS2", "VS1", "VVS2", "VVS1", "IF"] as const;
const COLOR_LABELS = ["CH", "J", "I", "H", "G", "F", "E", "D"] as const;

function normalizeSliderRange(range: readonly [number, number]): [number, number] {
  // Ensure min <= max, but don't swap if they're already in correct order
  const min = Math.min(range[0], range[1]);
  const max = Math.max(range[0], range[1]);
  return [min, max];
}

function formatStepRangeLabel(labels: readonly string[], range: readonly [number, number]) {
  const [minValue, maxValue] = normalizeSliderRange(range);
  const minIndex = Math.max(0, Math.min(labels.length - 1, minValue));
  const maxIndex = Math.max(0, Math.min(labels.length - 1, maxValue));
  const lower = labels[minIndex];
  const upper = labels[maxIndex];
  return lower === upper ? lower : `${lower} - ${upper}`;
}

interface SelectorShellProps {
  shop?: string;
  attachDiamondUrlBase?: string;
  productHandle?: string;
  productTitle?: string;
  productType?: string;
  productCategory?: string;
  productCollection?: string;
  productImage?: string;
  productPrice?: string;
  themeBodyFont?: string;
  themeHeadingFont?: string;
  fontUrl?: string;
  themeTextColor?: string;
  headingColor?: string;
  bodyColor?: string;
  buttonTextColor?: string;
  detailsButtonColor?: string;
  viewDetailsButtonColor?: string;
  hideDetailsButtonColor?: string;
  themeSurfaceColor?: string;
  themeBackgroundColor?: string;
  themeAccentColor?: string;
  fontSizeScale?: string;
  headingSizeScale?: string;
  bodySizeScale?: string;
  buttonSizeScale?: string;
  settingHandle?: string;
  returnUrl?: string;
  diamonds: DiamondRecord[];
  settings: SettingRecord[];
  availableLabs: string[];
  availableCuts: string[];
  appliedFilters: {
    diamondType: "all" | "natural" | "lab-grown";
    sort: DiamondSort;
    labs: string[];
    cuts: string[];
    collectionShape: string | null;
    minCarat: number;
    maxCarat: number;
    minPrice: number;
    maxPrice: number;
    minClarityIndex: number;
    maxClarityIndex: number;
    minColorIndex: number;
    maxColorIndex: number;
    clarityRangeLabel: string;
    colorRangeLabel: string;
    currentPage: number;
    totalPages: number;
    totalResults: number;
  };
}

export function SelectorShell({
  shop,
  attachDiamondUrlBase,
  productHandle,
  productTitle,
  productType,
  productCategory,
  productCollection,
  productImage,
  productPrice,
  themeBodyFont,
  themeHeadingFont,
  fontUrl,
  themeTextColor,
  headingColor,
  bodyColor,
  buttonTextColor,
  detailsButtonColor,
  viewDetailsButtonColor,
  hideDetailsButtonColor,
  themeSurfaceColor,
  themeBackgroundColor,
  themeAccentColor,
  fontSizeScale,
  headingSizeScale,
  bodySizeScale,
  buttonSizeScale,
  settingHandle,
  returnUrl,
  diamonds,
  settings,
  availableLabs,
  availableCuts,
  appliedFilters
}: SelectorShellProps) {
  const pathname = usePathname();
  const selectorPathname = pathname ?? "/apps/diamond-selector/selector";
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isMoreFiltersOpen, setIsMoreFiltersOpen] = useState(false);
  const updateTimerRef = useRef<number | null>(null);
  const heroSetting = useMemo(() => {
    return settings.find((setting) => setting.handle === settingHandle) ?? settings[0];
  }, [settings, settingHandle]);
  const selectionTitle = heroSetting.heroTitle || heroSetting.title;
  const selectionCopy = heroSetting.heroCopy || heroSetting.description;
  const selectionProductTitle = productTitle?.trim() || selectionTitle;
  const selectionProductImage = productImage?.trim();
  const selectionProductPrice = useMemo(
    () => formatProductPriceLabel(productPrice),
    [productPrice]
  );
  const selectionProductPriceValue = useMemo(
    () => parseCurrencyValue(productPrice),
    [productPrice]
  );
  const productReturnHref = useMemo(() => resolveProductReturnHref(returnUrl, productHandle), [productHandle, returnUrl]);
  const selectionBasePrice = (selectionProductPriceValue ?? heroSetting.basePrice);

  // Master pricing rules fetched from the server to compute adjusted diamond prices
  const [masterPricingRules, setMasterPricingRules] = useState<MasterPricingRule[] | null>(null);

  // Local fallback rules for storefront contexts where the API endpoint is not reachable (CORS or missing API)
  const LOCAL_MASTER_PRICING_FALLBACK: Record<string, MasterPricingRule[]> = {
    "ab159-ysv5urnh.myshopify.com": [
      {
        id: "rule-0",
        minCarat: 0,
        maxCarat: 2,
        markupPercent: 200,
        enabled: true
      }
    ]
  };

  useEffect(() => {
    if (!shop) {
      setMasterPricingRules([]);
      return;
    }
    let mounted = true;

    (async () => {
      const shopParam = `shop=${encodeURIComponent(String(shop))}`;
      const attempts: string[] = [];
      try {
        if (attachDiamondUrlBase) {
          try {
            const attachUrl = new URL(String(attachDiamondUrlBase), window.location.origin);
            attempts.push(`${attachUrl.origin}/api/master-pricing?${shopParam}`);
            attempts.push(`${attachUrl.origin}${attachUrl.pathname.replace(/\/$/, "")}/api/master-pricing?${shopParam}`);
          } catch {}
        }
      } catch {}

      attempts.push(`/api/master-pricing?${shopParam}`);
      try { attempts.push(`${window.location.origin}/api/master-pricing?${shopParam}`); } catch {}

      console.debug("[SelectorShell] Master pricing fetch attempts:", attempts);

      let resolvedRules: any[] | null = null;
      for (const url of attempts) {
        try {
          const res = await fetch(url, { credentials: 'same-origin' });
          if (!mounted) return;
          if (!res.ok) {
            console.debug(`[SelectorShell] master-pricing fetch ${url} -> ${res.status}`);
            continue;
          }
          const data = await res.json();
          resolvedRules = Array.isArray(data?.settings?.rules) ? data.settings.rules : [];
          console.debug("[SelectorShell] Master pricing rules loaded from", url, resolvedRules);
          break;
        } catch (err) {
          console.debug(`[SelectorShell] master-pricing fetch error for ${url}`, err);
          continue;
        }
      }

      if (!mounted) return;
      if (resolvedRules === null) {
        console.debug("[SelectorShell] All master-pricing fetch attempts failed, applying local fallback if available");
        const fallback = (shop && LOCAL_MASTER_PRICING_FALLBACK[String(shop)]) || [];
        setMasterPricingRules(fallback);
      } else if (Array.isArray(resolvedRules) && resolvedRules.length === 0) {
        // No rules returned; allow fallback for known shops
        const fallback = (shop && LOCAL_MASTER_PRICING_FALLBACK[String(shop)]) || [];
        console.debug("[SelectorShell] No rules returned from API, applying local fallback if available", fallback);
        setMasterPricingRules(fallback);
      } else {
        setMasterPricingRules(resolvedRules);
      }
    })();

    return () => { mounted = false; };
  }, [shop]);

  function computeAdjustedDiamondPrice(originalPrice: number, carat: number) {
    if (!Array.isArray(masterPricingRules) || masterPricingRules.length === 0) {
      console.debug("[SelectorShell] No master pricing rules available, returning original price", { originalPrice, carat });
      return originalPrice;
    }

    // Prefer price-based rules when available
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
    if (!rule) {
      console.debug("[SelectorShell] No matching master rule for diamond", { originalPrice, carat });
      return originalPrice;
    }

    const adjusted = originalPrice * (1 + (rule.markupPercent / 100));
    const rounded = Math.round(adjusted * 100) / 100;
    console.debug("[SelectorShell] Applied master rule", rule, { originalPrice, adjusted: rounded });
    return rounded;
  }

  function findMatchingMasterRule(price: number, carat: number) {
    if (!Array.isArray(masterPricingRules) || masterPricingRules.length === 0) return null;
    const priceMatch = masterPricingRules.find((r) => {
      if (!r.enabled) return false;
      if (typeof r.minPrice === "number" && typeof r.maxPrice === "number") {
        return price >= r.minPrice && price <= r.maxPrice;
      }
      return false;
    });

    if (priceMatch) {
      console.debug("[SelectorShell] Matching price rule", price, priceMatch);
      return priceMatch;
    }

    const caratMatch = masterPricingRules.find((r) => {
      if (!r.enabled) return false;
      if (typeof r.minCarat === "number" && typeof r.maxCarat === "number") {
        return carat >= r.minCarat && carat <= r.maxCarat;
      }
      return false;
    }) ?? null;
    console.debug("[SelectorShell] Matching carat rule", carat, caratMatch);
    return caratMatch;
  }

  useLayoutEffect(() => {
    const trimmedUrl = fontUrl?.trim();
    if (!trimmedUrl) {
      return;
    }

    return mountFontAsset(trimmedUrl, "selector-shell-font");
  }, [fontUrl]);

  const selectorThemeStyle = useMemo(() => ({
    ["--selector-body-font"]: themeBodyFont,
    ["--selector-heading-font"]: themeHeadingFont,
    ["--selector-text"]: themeTextColor,
    ["--selector-heading-color"]: headingColor,
    ["--selector-body-color"]: bodyColor,
    ["--selector-button-text-color"]: buttonTextColor,
    ["--selector-details-button-color"]: detailsButtonColor,
    ["--selector-view-details-button-color"]: viewDetailsButtonColor,
    ["--selector-hide-details-button-color"]: hideDetailsButtonColor,
    ["--selector-surface"]: themeSurfaceColor,
    ["--selector-page-bg"]: themeBackgroundColor,
    ["--selector-accent"]: themeAccentColor,
    ["--selector-font-scale"]: fontSizeScale || "1.0",
    ["--selector-heading-scale"]: headingSizeScale || "1.0",
    ["--selector-body-scale"]: bodySizeScale || "1.0",
    ["--selector-button-scale"]: buttonSizeScale || "1.0"
  } as CSSProperties), [bodyColor, bodySizeScale, buttonSizeScale, buttonTextColor, detailsButtonColor, fontSizeScale, headingColor, headingSizeScale, hideDetailsButtonColor, themeAccentColor, themeBackgroundColor, themeBodyFont, themeHeadingFont, themeSurfaceColor, themeTextColor, viewDetailsButtonColor]);
  const formKey = useMemo(() => buildFormKey(appliedFilters), [appliedFilters]);
  const [caratRange, setCaratRange] = useState<[number, number]>([
    appliedFilters.minCarat,
    appliedFilters.maxCarat
  ]);
  const [clarityRange, setClarityRange] = useState<[number, number]>([
    appliedFilters.minClarityIndex,
    appliedFilters.maxClarityIndex
  ]);
  const [colorRange, setColorRange] = useState<[number, number]>([
    appliedFilters.minColorIndex,
    appliedFilters.maxColorIndex
  ]);
  const [priceRange, setPriceRange] = useState<[number, number]>([
    appliedFilters.minPrice,
    appliedFilters.maxPrice
  ]);
  const [liveClarityRangeLabel, setLiveClarityRangeLabel] = useState(appliedFilters.clarityRangeLabel);
  const [liveColorRangeLabel, setLiveColorRangeLabel] = useState(appliedFilters.colorRangeLabel);
  const [expandedDiamondId, setExpandedDiamondId] = useState<string | number | null>(null);
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [mobileDetailDiamond, setMobileDetailDiamond] = useState<DiamondRecord | null>(null);
  const pendingScrollRef = useRef<{ x: number; y: number } | null>(null);
  const resetUrl = useMemo(() => {
    return buildSelectorUrl(selectorPathname, {
      productHandle,
      productTitle,
      productType,
      productCategory,
      productCollection,
      productImage,
      productPrice,
      themeBodyFont,
      themeHeadingFont,
      themeTextColor,
      themeSurfaceColor,
      themeBackgroundColor,
      themeAccentColor,
      settingHandle: settingHandle ?? heroSetting.handle,
      returnUrl,
      diamondType: "all",
      sort: "price-asc",
      labs: [],
      cuts: [],
      minCarat: 0.5,
      maxCarat: 10,
      minPrice: 0,
      maxPrice: 200000,
      minClarityIndex: 0,
      maxClarityIndex: CLARITY_LABELS.length - 1,
      minColorIndex: 0,
      maxColorIndex: COLOR_LABELS.length - 1,
      page: 1
    });
  }, [heroSetting.handle, productHandle, returnUrl, selectorPathname, settingHandle]);

  useEffect(() => {
    const form = document.getElementById("selector-filter-form");
    if (!form) return;

    const controls = Array.from(
      form.querySelectorAll<HTMLElement>("[data-dual-control], [data-discrete-control]")
    );

    const clampPair = (minValue: string, maxValue: string) => {
      const min = Number.parseFloat(minValue);
      const max = Number.parseFloat(maxValue);
      if (!Number.isFinite(min) || !Number.isFinite(max)) {
        return { min: minValue, max: maxValue };
      }

      return min <= max ? { min, max } : { min: max, max: min };
    };

    const updateControl = (control: HTMLElement) => {
      const minRange = control.querySelector<HTMLInputElement>('[data-bound="min"]');
      const maxRange = control.querySelector<HTMLInputElement>('[data-bound="max"]');
      const rangeFill = control.querySelector<HTMLElement>(".selector-slider-range");
      const isDual = control.hasAttribute("data-dual-control");
      const minInput = isDual
        ? form.querySelector<HTMLInputElement>(
            '[name="' + (control.dataset.dualControl === "price" ? "minPrice" : "minCarat") + '"]'
          )
        : null;
      const maxInput = isDual
        ? form.querySelector<HTMLInputElement>(
            '[name="' + (control.dataset.dualControl === "price" ? "maxPrice" : "maxCarat") + '"]'
          )
        : null;

      const syncFill = () => {
        if (!minRange || !maxRange || !rangeFill) return;

        const min = Number(minRange.min);
        const max = Number(maxRange.max);
        const left = ((Number(minRange.value) - min) / (max - min)) * 100;
        const right = 100 - ((Number(maxRange.value) - min) / (max - min)) * 100;
        rangeFill.style.left = `${Math.max(0, Math.min(100, left))}%`;
        rangeFill.style.right = `${Math.max(0, Math.min(100, right))}%`;
      };

      const syncFromRanges = () => {
        if (!minRange || !maxRange || !minInput || !maxInput) return;
        const pair = clampPair(minRange.value, maxRange.value);
        minRange.value = String(pair.min);
        maxRange.value = String(pair.max);
        minInput.value = String(pair.min);
        maxInput.value = String(pair.max);
        syncFill();
      };

      const syncFromInputs = () => {
        if (!minRange || !maxRange || !minInput || !maxInput) return;
        const pair = clampPair(minInput.value, maxInput.value);
        minRange.value = String(pair.min);
        maxRange.value = String(pair.max);
        minInput.value = String(pair.min);
        maxInput.value = String(pair.max);
        syncFill();
      };

      if (minRange && maxRange) {
        minRange.addEventListener("input", syncFromRanges);
        maxRange.addEventListener("input", syncFromRanges);
      }

      if (minInput && maxInput) {
        minInput.addEventListener("input", syncFromInputs);
        maxInput.addEventListener("input", syncFromInputs);
      }

      if (!isDual || !minRange || !maxRange || !minInput || !maxInput) {
        syncFill();

        return () => {
          if (minRange && maxRange) {
            minRange.removeEventListener("input", syncFromRanges);
            maxRange.removeEventListener("input", syncFromRanges);
          }

          if (minInput && maxInput) {
            minInput.removeEventListener("input", syncFromInputs);
            maxInput.removeEventListener("input", syncFromInputs);
          }
        };
      }

      const getTrackMetrics = () => {
        const rect = control.getBoundingClientRect();
        const padding = 10;
        return {
          left: rect.left + padding,
          width: Math.max(0, rect.width - padding * 2)
        };
      };

      const getValueFromClientX = (clientX: number) => {
        const { left, width } = getTrackMetrics();
        const min = Number(minRange.min);
        const max = Number(maxRange.max);

        if (width <= 0 || max <= min) {
          return min;
        }

        const position = Math.max(0, Math.min(1, (clientX - left) / width));
        return min + (max - min) * position;
      };

      const getThumbCenter = (value: string) => {
        const { left, width } = getTrackMetrics();
        const min = Number(minRange.min);
        const max = Number(maxRange.max);

        if (width <= 0 || max <= min) {
          return left;
        }

        const position = (Number(value) - min) / (max - min);
        return left + Math.max(0, Math.min(1, position)) * width;
      };

      let activeHandle: "min" | "max" | null = null;
      let activePointerId: number | null = null;

      const finishDragging = () => {
        activeHandle = null;
        activePointerId = null;
        window.removeEventListener("pointermove", handlePointerMove);
        window.removeEventListener("pointerup", finishDragging);
        window.removeEventListener("pointercancel", finishDragging);
        scheduleFilterUpdate(form as HTMLFormElement);
      };

      const handlePointerMove = (event: PointerEvent) => {
        if (activeHandle === null || activePointerId !== event.pointerId) {
          return;
        }

        event.preventDefault();
        const minLimit = Number(minRange.min);
        const maxLimit = Number(maxRange.max);
        const nextValue = getValueFromClientX(event.clientX);

        if (activeHandle === "min") {
          minRange.value = String(Math.min(Number(maxRange.value), Math.max(minLimit, nextValue)));
        } else {
          maxRange.value = String(Math.max(Number(minRange.value), Math.min(maxLimit, nextValue)));
        }

        syncFromRanges();
      };

      const handlePointerDown = (event: PointerEvent) => {
        if (event.button !== 0) {
          return;
        }

        const minCenter = getThumbCenter(minRange.value);
        const maxCenter = getThumbCenter(maxRange.value);
        activeHandle = Math.abs(event.clientX - minCenter) <= Math.abs(event.clientX - maxCenter)
          ? "min"
          : "max";
        activePointerId = event.pointerId;

        if (activeHandle === "min") {
          minRange.value = String(getValueFromClientX(event.clientX));
        } else {
          maxRange.value = String(getValueFromClientX(event.clientX));
        }

        syncFromRanges();

        window.addEventListener("pointermove", handlePointerMove);
        window.addEventListener("pointerup", finishDragging, { once: true });
        window.addEventListener("pointercancel", finishDragging, { once: true });
      };

      control.addEventListener("pointerdown", handlePointerDown);
      syncFill();

      return () => {
        control.removeEventListener("pointerdown", handlePointerDown);
        if (minRange && maxRange) {
          minRange.removeEventListener("input", syncFromRanges);
          maxRange.removeEventListener("input", syncFromRanges);
        }

        if (minInput && maxInput) {
          minInput.removeEventListener("input", syncFromInputs);
          maxInput.removeEventListener("input", syncFromInputs);
        }

        window.removeEventListener("pointermove", handlePointerMove);
        window.removeEventListener("pointerup", finishDragging);
        window.removeEventListener("pointercancel", finishDragging);
      };
    };

    const cleanup = controls.map((control) => updateControl(control));

    return () => {
      cleanup.forEach((dispose) => {
        if (typeof dispose === "function") {
          dispose();
        }
      });
    };
  }, [formKey]);

  const scheduleFilterUpdate = useCallback(
    (form: HTMLFormElement) => {
      if (updateTimerRef.current) {
        window.clearTimeout(updateTimerRef.current);
      }

      updateTimerRef.current = window.setTimeout(() => {
        const nextUrl = buildSelectorUrl(selectorPathname, {
          productHandle,
          productTitle,
          productType,
          productCategory,
          productCollection,
          productImage,
          productPrice,
          themeBodyFont,
          themeHeadingFont,
          themeTextColor,
          themeSurfaceColor,
          themeBackgroundColor,
          themeAccentColor,
          settingHandle: settingHandle ?? heroSetting.handle,
          returnUrl,
          formData: new FormData(form),
          page: 1
        });

        pendingScrollRef.current = {
          x: window.scrollX,
          y: window.scrollY
        };

        startTransition(() => {
          router.replace(nextUrl, { scroll: false });
        });
      }, 120);
    },
    [heroSetting.handle, productHandle, returnUrl, router, selectorPathname, settingHandle, startTransition]
  );

  const handleFilterChange = useCallback((event?: FormEvent<HTMLFormElement>) => {
    const target = event?.target as HTMLElement | null;

    if (target?.closest("a, button")) {
      return;
    }

    if (
      target instanceof HTMLInputElement &&
      target.type === "range" &&
      event?.type !== "pointerup" &&
      event?.type !== "keyup"
    ) {
      return;
    }

    const form = event?.currentTarget ?? document.getElementById("selector-filter-form");
    if (!(form instanceof HTMLFormElement)) {
      return;
    }

    scheduleFilterUpdate(form);
  }, [scheduleFilterUpdate]);

  const handleSortChange = useCallback(
    (event: FormEvent<HTMLSelectElement>) => {
      const form = event.currentTarget.form ?? document.getElementById("selector-filter-form");
      if (!(form instanceof HTMLFormElement)) {
        return;
      }

      scheduleFilterUpdate(form);
    },
    [scheduleFilterUpdate]
  );

  useEffect(() => {
    setLiveClarityRangeLabel(appliedFilters.clarityRangeLabel);
    setLiveColorRangeLabel(appliedFilters.colorRangeLabel);
  }, [appliedFilters.clarityRangeLabel, appliedFilters.colorRangeLabel]);

  useEffect(() => {
    setCaratRange([appliedFilters.minCarat, appliedFilters.maxCarat]);
    setClarityRange([appliedFilters.minClarityIndex, appliedFilters.maxClarityIndex]);
    setColorRange([appliedFilters.minColorIndex, appliedFilters.maxColorIndex]);
    setPriceRange([appliedFilters.minPrice, appliedFilters.maxPrice]);
  }, [
    appliedFilters.minCarat,
    appliedFilters.maxCarat,
    appliedFilters.minClarityIndex,
    appliedFilters.maxClarityIndex,
    appliedFilters.minColorIndex,
    appliedFilters.maxColorIndex,
    appliedFilters.minPrice,
    appliedFilters.maxPrice
  ]);

  useEffect(() => {
    setExpandedDiamondId(null);
    setIsMobileFiltersOpen(false);
    setMobileDetailDiamond(null);
  }, [formKey]);

  useEffect(() => {
    if (!isMobileFiltersOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isMobileFiltersOpen]);

  useEffect(() => {
    if (!mobileDetailDiamond) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileDetailDiamond(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileDetailDiamond]);

  useLayoutEffect(() => {
    const pendingScroll = pendingScrollRef.current;
    if (!pendingScroll) {
      return;
    }

    pendingScrollRef.current = null;
    window.scrollTo(pendingScroll.x, pendingScroll.y);
  }, [formKey]);

  useEffect(() => {
    return () => {
      if (updateTimerRef.current) {
        window.clearTimeout(updateTimerRef.current);
      }
    };
  }, []);

  return (
    <div className={`selector-shell selector-shell--premium${isPending ? " is-pending" : ""}`} style={selectorThemeStyle}>
      <style>{`
        /* Mobile responsive overrides */
        @media (max-width: 768px) {
          /* Filter summary bar - in flow, not sticky */
          .filter-summary-bar {
            display: flex !important;
            position: relative !important;
            background: #fff !important;
            border: 1px solid rgba(34, 28, 22, 0.08) !important;
            border-radius: 18px !important;
            padding: 0.75rem !important;
            align-items: center !important;
            justify-content: space-between !important;
            gap: 0.75rem !important;
            box-shadow: 0 10px 24px rgba(17, 17, 17, 0.05) !important;
            margin-bottom: 0.9rem !important;
          }
          .filter-summary-bar__left { display: flex !important; align-items: center !important; gap: 0.4rem !important; min-width: 0 !important; }
          .filter-summary-bar__back-btn { white-space: nowrap !important; }
          .filter-summary-bar__open-btn {
            display: flex !important; align-items: center !important; gap: 0.3rem !important;
            background: var(--accent, #b08a4d) !important; color: #fff !important;
            border: none !important; border-radius: 1rem !important;
            padding: 0.45rem 0.85rem !important; font-size: calc(0.75rem * var(--selector-font-scale, 1) * var(--selector-button-scale, 1)) !important; font-weight: 700 !important;
            cursor: pointer !important;
          }

          /* Filter drawer */
          .filter-backdrop { display: none; position: fixed; inset: 0; z-index: 9998; background: rgba(17, 17, 17, 0.42); backdrop-filter: blur(4px); }
          .filter-backdrop.mobile-open { display: block; }
          .selector-sidebar {
            display: none;
            position: fixed !important;
            inset: 0 !important;
            z-index: 9999 !important;
            background: #fff !important;
            overflow: hidden !important;
            padding: 0 !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            transform: translateY(100%) !important;
            transition: transform 0.3s ease !important;
          }
          .selector-sidebar.mobile-open { display: block; transform: translateY(0) !important; }

          .selector-mobile-filter-shell {
            display: grid;
            grid-template-rows: auto minmax(0, 1fr) auto;
            height: 100vh;
            background:
              radial-gradient(circle at top left, rgba(184, 146, 71, 0.08), transparent 22%),
              linear-gradient(180deg, #fff 0%, #fcfaf6 100%);
          }

          .selector-mobile-filter-shell__header {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 1rem;
            padding: calc(0.9rem + env(safe-area-inset-top)) 1rem 0.9rem;
            border-bottom: 1px solid rgba(34, 28, 22, 0.08);
            background: rgba(255, 255, 255, 0.94);
            backdrop-filter: blur(10px);
          }

          .selector-mobile-filter-shell__header h3 {
            margin: 0.1rem 0 0;
            font-size: calc(1.05rem * var(--selector-font-scale, 1) * var(--selector-heading-scale, 1));
            color: #171311;
          }

          .selector-mobile-filter-shell__header .muted-copy {
            margin: 0.2rem 0 0;
            font-size: calc(0.8rem * var(--selector-font-scale, 1) * var(--selector-body-scale, 1));
          }

          .selector-mobile-filter-shell__close {
            flex: 0 0 auto;
            width: 40px;
            height: 40px;
            border-radius: 999px;
            border: 1px solid rgba(17, 17, 17, 0.12);
            background: rgba(255, 255, 255, 0.92);
            color: #171311;
            font-size: 1.1rem;
          }

          .selector-mobile-filter-shell__form {
            min-height: 0;
            display: grid;
            grid-template-rows: minmax(0, 1fr) auto;
          }

          .selector-mobile-filter-shell__body {
            min-height: 0;
            overflow-y: auto;
            padding: 0.95rem 1rem 1.1rem;
            display: grid;
            gap: 0.95rem;

          }

          .selector-mobile-filter-actions {
            position: sticky;
            bottom: 0;
            display: grid;
            gap: 0.6rem;
            padding: 0.85rem 1rem calc(0.85rem + env(safe-area-inset-bottom));
            background: rgba(255, 255, 255, 0.98);
            border-top: 1px solid rgba(34, 28, 22, 0.08);
            box-shadow: 0 -12px 24px rgba(17, 17, 17, 0.05);
          }

          .selector-mobile-filter-actions .selector-filter-submit,
          .selector-mobile-filter-actions .selector-reset-button {
            width: 100% !important;
            justify-content: center !important;
          }

          .mobile-close-btn {
            display: none !important;
          }

          /* Active filters section */
          .selector-active-filters { padding: 0 !important; }
          .selector-active-filters__header { flex-direction: row !important; align-items: center !important; gap: 0.25rem !important; }
          .selector-active-filters__chips { flex-wrap: nowrap !important; overflow-x: auto !important; gap: 0.35rem !important; padding-bottom: 0.15rem !important; }
          .selector-active-filters .selector-active-chip { font-size: calc(0.68rem * var(--selector-font-scale, 1) * var(--selector-body-scale, 1)) !important; padding: 0.32rem 0.55rem !important; white-space: nowrap !important; }

          /* Table shell */
          .selector-table-shell__header { flex-direction: column !important; gap: 0.55rem !important; align-items: stretch !important; }
          .selector-table-shell__header h1 { font-size: calc(1.08rem * var(--selector-font-scale, 1) * var(--selector-heading-scale, 1)) !important; line-height: 1.15 !important; }
          .selector-results-count { font-size: calc(0.72rem * var(--selector-font-scale, 1) * var(--selector-body-scale, 1)) !important; }
          .selector-sort { width: 100% !important; }
          .selector-sort select { width: 100% !important; }

          /* Table wrap for horizontal scroll */
          .selector-table-wrap { overflow-x: auto !important; -webkit-overflow-scrolling: touch; }
          .selector-table { min-width: 650px !important; font-size: calc(0.75rem * var(--selector-font-scale, 1) * var(--selector-body-scale, 1)) !important; }
          .selector-table th { padding: 0.4rem 0.3rem !important; font-size: calc(0.65rem * var(--selector-font-scale, 1) * var(--selector-body-scale, 1)) !important; }
          .selector-table td { padding: 0.5rem 0.3rem !important; }
          .selector-table-diamond { min-width: 100px !important; }
          .selector-table-thumb { width: 45px !important; height: 45px !important; }
          .selector-price-cell { font-size: calc(0.7rem * var(--selector-font-scale, 1) * var(--selector-body-scale, 1)) !important; }
          .selector-details-toggle { font-size: calc(0.7rem * var(--selector-font-scale, 1) * var(--selector-button-scale, 1)) !important; padding: 0.3rem 0.5rem !important; }

          /* Detail panel */
          .selector-details__panel { padding: 0.6rem !important; }
          .selector-details__facts { grid-template-columns: 1fr 1fr !important; gap: 0.4rem !important; }
          .selector-detail-stat { font-size: calc(0.7rem * var(--selector-font-scale, 1) * var(--selector-body-scale, 1)) !important; }

          /* Pagination */
          .selector-pagination { flex-direction: column !important; gap: 0.6rem !important; align-items: center !important; }
          .selector-pagination .button-secondary { padding: 0.4rem 0.6rem !important; font-size: calc(0.75rem * var(--selector-font-scale, 1) * var(--selector-button-scale, 1)) !important; }

          /* Filter chips in sidebar */
          .selector-filter-group { margin-bottom: 0.75rem !important; }
          .selector-chip-grid { gap: 0.3rem !important; }
          .selector-chip { font-size: calc(0.7rem * var(--selector-font-scale, 1) * var(--selector-body-scale, 1)) !important; padding: 0.3rem 0.5rem !important; }

          /* Range sliders */
          .selector-control-labels { font-size: calc(0.7rem * var(--selector-font-scale, 1) * var(--selector-body-scale, 1)) !important; }
          .selector-control-group { margin-bottom: 0.75rem !important; }
          .selector-input-row { gap: 0.4rem !important; }
          .selector-input-row input { width: 100% !important; padding: 0.4rem !important; font-size: calc(0.75rem * var(--selector-font-scale, 1) * var(--selector-body-scale, 1)) !important; }

          /* Apply / Reset buttons */
          .selector-filter-submit { width: 100% !important; padding: 0.6rem !important; font-size: calc(0.85rem * var(--selector-font-scale, 1) * var(--selector-button-scale, 1)) !important; }
          .selector-reset-button { width: 100% !important; padding: 0.6rem !important; font-size: calc(0.8rem * var(--selector-font-scale, 1) * var(--selector-button-scale, 1)) !important; text-align: center !important; }
        }
        @media (min-width: 769px) {
          .filter-summary-bar { display: none !important; }
          .filter-backdrop { display: none !important; }
          .selector-mobile-filter-shell__header { display: none !important; }
        }
      `}</style>

      {/* Mobile Filter Summary Bar */}
      <div className="filter-summary-bar" style={{ display: "none" }}>
        <div className="filter-summary-bar__left">
          <a
            href={productReturnHref}
            className="filter-summary-bar__back-btn"
            style={{
              display: "flex", alignItems: "center", gap: "0.3rem",
              textDecoration: "none", color: "var(--accent, #b08a4d)",
              fontWeight: 600, fontSize: "0.75rem"
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
            Back
          </a>
        </div>
        <button
          type="button"
          className="filter-summary-bar__open-btn"
          aria-expanded={isMobileFiltersOpen}
          onClick={() => setIsMobileFiltersOpen(true)}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="4" y1="6" x2="20" y2="6"/><line x1="8" y1="12" x2="20" y2="12"/><line x1="12" y1="18" x2="20" y2="18"/>
            <circle cx="6" cy="6" r="2" fill="currentColor"/><circle cx="10" cy="12" r="2" fill="currentColor"/><circle cx="14" cy="18" r="2" fill="currentColor"/>
          </svg>
          Filters
        </button>
      </div>

      {/* Mobile Filter Backdrop */}
      <div
        className={`filter-backdrop${isMobileFiltersOpen ? " mobile-open" : ""}`}
        onClick={() => setIsMobileFiltersOpen(false)}
      />
      <aside className={`selector-sidebar${isMobileFiltersOpen ? " mobile-open" : ""}`}>
        <div className="selector-mobile-filter-shell">
          <div className="selector-mobile-filter-shell__header">
            <div>
              <p className="eyebrow">Filters</p>
              <h3>{heroSetting.title}</h3>
              <p className="muted-copy">Refine results, then tap Apply to close the drawer.</p>
            </div>
            <button
              type="button"
              className="selector-mobile-filter-shell__close"
              onClick={() => setIsMobileFiltersOpen(false)}
              aria-label="Close filters"
            >
              x
            </button>
          </div>
        <div className="mobile-close-btn" style={{ display: "none", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
          <h3 style={{ margin: 0, fontSize: "0.9rem" }}>Filters</h3>
          <button
            type="button"
            onClick={() => {
              const sidebar = document.querySelector('.selector-sidebar') as HTMLElement | null;
              const backdrop = document.querySelector('.filter-backdrop') as HTMLElement | null;
              if (sidebar) sidebar.classList.remove('mobile-open');
              if (backdrop) backdrop.classList.remove('mobile-open');
            }}
            style={{
              background: "rgba(0,0,0,0.08)",
              border: "none",
              borderRadius: "50%",
              width: "28px",
              height: "28px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              fontSize: "0.85rem",
              color: "#666"
            }}
          >
            ✕
          </button>
        </div>
        <form
          key={formKey}
          id="selector-filter-form"
          className="selector-sidebar__panel selector-filter-form selector-mobile-filter-shell__form"
          method="get"
          onChange={handleFilterChange}
          onInput={handleFilterChange}
          onPointerUp={handleFilterChange}
          onKeyUp={handleFilterChange}
          onSubmit={(event) => {
            event.preventDefault();
            handleFilterChange(event);
          }}
        >
          <input type="hidden" name="product" value={productHandle ?? ""} />
          <input type="hidden" name="setting" value={settingHandle ?? heroSetting.handle} />
          <input type="hidden" name="returnUrl" value={returnUrl ?? ""} />
          <div className="selector-mobile-filter-shell__body">
          <p className="eyebrow">Filters</p>
          <h2 className="selector-sidebar__title">{heroSetting.title}</h2>
          <p className="muted-copy selector-sidebar__lede">{heroSetting.description}</p>
          <button
            className="selector-sidebar-link"
            type="button"
            aria-expanded={isMoreFiltersOpen}
            aria-controls="selector-more-filters"
            onClick={() => setIsMoreFiltersOpen((current) => !current)}
          >
            {isMoreFiltersOpen ? "Hide More Options" : "View More Options"}
          </button>

          <div
            id="selector-more-filters"
            className="selector-more-filters"
            hidden={!isMoreFiltersOpen}
          >
            <FilterChipGroup
              title="Diamond Type"
              name="diamondType"
              options={["natural", "lab-grown"]}
              selected={appliedFilters.diamondType ? [appliedFilters.diamondType] : []}
            />
            <FilterChipGroup
              title="Cut"
              name="cut"
              options={availableCuts}
              selected={appliedFilters.cuts}
            />
          </div>

          <div className="selector-control-group selector-control-group--range">
            <div className="selector-control-labels">
              <span>Carat</span>
              <span>{caratRange[0].toFixed(1)}ct - {caratRange[1].toFixed(1)}ct</span>
            </div>
            <Box sx={{ width: "100%" }}>
              <Slider
                key="carat-slider"
                className="selector-price-slider"
                getAriaLabel={(index) => (index === 0 ? "Minimum carat" : "Maximum carat")}
                getAriaValueText={(value) => `${value.toFixed(2)} ct`}
                max={10}
                min={0.5}
                step={0.01}
                value={caratRange}
                valueLabelDisplay="auto"
                valueLabelFormat={(value) => `${value.toFixed(2)} ct`}
                onChange={(_, newValue) => {
                  if (!Array.isArray(newValue)) {
                    return;
                  }

                  setCaratRange([newValue[0], newValue[1]]);
                }}
                onChangeCommitted={(_, newValue) => {
                  if (!Array.isArray(newValue)) {
                    return;
                  }

                  setCaratRange(normalizeSliderRange([newValue[0], newValue[1]]));

                  const form = document.getElementById("selector-filter-form");
                  if (!(form instanceof HTMLFormElement)) {
                    return;
                  }

                  scheduleFilterUpdate(form);
                }}
                sx={{
                  width: "100%",
                  mt: 0.25,
                  "& .MuiSlider-rail": {
                    opacity: 1,
                    height: 3,
                    backgroundColor: "rgba(17, 17, 17, 0.09)"
                  },
                  "& .MuiSlider-track": {
                    border: "none",
                    height: 3,
                    background: "linear-gradient(90deg, #b89247 0%, #8f6a2d 100%)",
                    borderRadius: "2px"
                  },
                  "& .MuiSlider-thumb": {
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    backgroundColor: "#ffffff",
                    border: "1px solid rgba(17, 17, 17, 0.16)",
                    boxShadow: "0 4px 10px rgba(17, 17, 17, 0.16)",
                    "&:hover, &.Mui-focusVisible, &.Mui-active": {
                      boxShadow: "0 6px 14px rgba(17, 17, 17, 0.22)"
                    }
                  },
                  "& .MuiSlider-valueLabel": {
                    backgroundColor: "#111111",
                    color: "#ffffff",
                    borderRadius: "999px",
                    fontWeight: 700
                  }
                }}
              />
            </Box>
            <div className="selector-input-row">
              <input
                type="number"
                name="minCarat"
                step="0.01"
                min="0.5"
                max="10"
                value={caratRange[0]}
                onChange={(event) => {
                  const nextValue = Number(event.currentTarget.value);
                  if (!Number.isFinite(nextValue)) {
                    return;
                  }

                  setCaratRange((current) => normalizeSliderRange([nextValue, current[1]]));
                }}
                aria-label="Minimum carat"
              />
              <input
                type="number"
                name="maxCarat"
                step="0.01"
                min="0.5"
                max="10"
                value={caratRange[1]}
                onChange={(event) => {
                  const nextValue = Number(event.currentTarget.value);
                  if (!Number.isFinite(nextValue)) {
                    return;
                  }

                  setCaratRange((current) => normalizeSliderRange([current[0], nextValue]));
                }}
                aria-label="Maximum carat"
              />
            </div>
          </div>

          <div className="selector-control-group selector-control-group--range">
            <div className="selector-control-labels">
              <span>Clarity</span>
              <span>{formatStepRangeLabel(CLARITY_LABELS, clarityRange)}</span>
            </div>
            <Box sx={{ width: "100%" }}>
              <Slider
                key="clarity-slider"
                className="selector-price-slider"
                getAriaLabel={(index) => (index === 0 ? "Minimum clarity" : "Maximum clarity")}
                sx={{
                  width: "100%",
                  mt: 0.25,
                  "& .MuiSlider-rail": {
                    opacity: 1,
                    height: 3,
                    backgroundColor: "rgba(17, 17, 17, 0.09)"
                  },
                  "& .MuiSlider-track": {
                    border: "none",
                    height: 3,
                    background: "linear-gradient(90deg, #b89247 0%, #8f6a2d 100%)",
                    borderRadius: "2px"
                  },
                  "& .MuiSlider-thumb": {
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    backgroundColor: "#ffffff",
                    border: "1px solid rgba(17, 17, 17, 0.16)",
                    boxShadow: "0 4px 10px rgba(17, 17, 17, 0.16)"
                  },
                  "& .MuiSlider-valueLabel": {
                    backgroundColor: "#111111",
                    color: "#ffffff",
                    borderRadius: "999px",
                    fontWeight: 700
                  },
                  "& .MuiSlider-mark": {
                    backgroundColor: "rgba(17, 17, 17, 0.28)",
                    height: 3
                  }
                }}
                getAriaValueText={(value) => CLARITY_LABELS[value]}
                max={CLARITY_LABELS.length - 1}
                min={0}
                marks
                step={1}
                value={clarityRange}
                valueLabelDisplay="auto"
                valueLabelFormat={(value) => CLARITY_LABELS[value]}
                onChange={(_, newValue) => {
                  if (!Array.isArray(newValue)) {
                    return;
                  }

                  setClarityRange([newValue[0], newValue[1]]);
                }}
                onChangeCommitted={(_, newValue) => {
                  if (!Array.isArray(newValue)) {
                    return;
                  }

                  setClarityRange(normalizeSliderRange([newValue[0], newValue[1]]));

                  const form = document.getElementById("selector-filter-form");
                  if (!(form instanceof HTMLFormElement)) {
                    return;
                  }

                  scheduleFilterUpdate(form);
                }}
              />
            </Box>
            <input type="hidden" name="minClarityIndex" value={clarityRange[0]} readOnly />
            <input type="hidden" name="maxClarityIndex" value={clarityRange[1]} readOnly />
            <div className="selector-scale-labels" aria-hidden="true">
              {CLARITY_LABELS.map((label) => (
                <span key={label}>{label}</span>
              ))}
            </div>
          </div>

          <div className="selector-control-group selector-control-group--range">
            <div className="selector-control-labels">
              <span>Color</span>
              <span>{formatStepRangeLabel(COLOR_LABELS, colorRange)}</span>
            </div>
            <Box sx={{ width: "100%" }}>
              <Slider
                key="color-slider"
                className="selector-price-slider"
                getAriaLabel={(index) => (index === 0 ? "Minimum color" : "Maximum color")}
                getAriaValueText={(value) => COLOR_LABELS[value]}
                max={COLOR_LABELS.length - 1}
                min={0}
                marks
                step={1}
                value={colorRange}
                valueLabelDisplay="auto"
                valueLabelFormat={(value) => COLOR_LABELS[value]}
                onChange={(_, newValue) => {
                  if (!Array.isArray(newValue)) {
                    return;
                  }

                  setColorRange([newValue[0], newValue[1]]);
                }}
                onChangeCommitted={(_, newValue) => {
                  if (!Array.isArray(newValue)) {
                    return;
                  }

                  setColorRange(normalizeSliderRange([newValue[0], newValue[1]]));

                  const form = document.getElementById("selector-filter-form");
                  if (!(form instanceof HTMLFormElement)) {
                    return;
                  }

                  scheduleFilterUpdate(form);
                }}
                sx={{
                  width: "100%",
                  mt: 0.25,
                  "& .MuiSlider-rail": { opacity: 1, height: 3, backgroundColor: "rgba(17, 17, 17, 0.09)" },
                  "& .MuiSlider-track": { border: "none", height: 3, background: "linear-gradient(90deg, #b89247 0%, #8f6a2d 100%)", borderRadius: "2px" },
                  "& .MuiSlider-thumb": { width: 10, height: 10, borderRadius: "50%", backgroundColor: "#ffffff", border: "1px solid rgba(17, 17, 17, 0.16)", boxShadow: "0 4px 10px rgba(17, 17, 17, 0.16)" },
                  "& .MuiSlider-valueLabel": { backgroundColor: "#111111", color: "#ffffff", borderRadius: "999px", fontWeight: 700 },
                  "& .MuiSlider-mark": { backgroundColor: "rgba(17, 17, 17, 0.28)", height: 3 },
                  "& .MuiSlider-markLabel": { color: "#6f6b66", fontSize: "0.66rem", fontWeight: 700 }
                }}
              />
            </Box>
            <input type="hidden" name="minColorIndex" value={colorRange[0]} readOnly />
            <input type="hidden" name="maxColorIndex" value={colorRange[1]} readOnly />
            <div className="selector-scale-labels" aria-hidden="true">
              {COLOR_LABELS.map((label) => (
                <span key={label}>{label}</span>
              ))}
            </div>
          </div>

          <div className="selector-control-group selector-control-group--range selector-price-control">
            <div className="selector-control-labels">
              <span>Price</span>
              <span>
                ${priceRange[0].toLocaleString("en-US")} - ${priceRange[1].toLocaleString("en-US")}
              </span>
            </div>
            <Box sx={{ width: "100%" }}>
              <Slider
                key="price-slider"
                className="selector-price-slider"
                getAriaLabel={(index) => (index === 0 ? "Minimum price" : "Maximum price")}
                getAriaValueText={(value) => `$${value.toLocaleString("en-US")}`}
                max={200000}
                min={0}
                step={1}
                value={priceRange}
                valueLabelDisplay="auto"
                valueLabelFormat={(value) => `$${value.toLocaleString("en-US")}`}
                onChange={(_, newValue) => {
                  if (!Array.isArray(newValue)) {
                    return;
                  }

                  setPriceRange([newValue[0], newValue[1]]);
                }}
                onChangeCommitted={(_, newValue) => {
                  if (!Array.isArray(newValue)) {
                    return;
                  }

                  setPriceRange([newValue[0], newValue[1]]);

                  const form = document.getElementById("selector-filter-form");
                  if (!(form instanceof HTMLFormElement)) {
                    return;
                  }

                  scheduleFilterUpdate(form);
                }}
                sx={{
                  width: "100%",
                  color: "#b89247",
                  mt: 0.25,
                  "& .MuiSlider-rail": { opacity: 1, height: 3, backgroundColor: "rgba(17, 17, 17, 0.09)" },
                  "& .MuiSlider-track": { border: "none", height: 3, background: "linear-gradient(90deg, #b89247 0%, #8f6a2d 100%)", borderRadius: "2px" },
                  "& .MuiSlider-thumb": { width: 10, height: 10, borderRadius: "50%", backgroundColor: "#ffffff", border: "1px solid rgba(17, 17, 17, 0.16)", boxShadow: "0 4px 10px rgba(17, 17, 17, 0.16)" },
                  "& .MuiSlider-valueLabel": { backgroundColor: "#111111", color: "#ffffff", borderRadius: "999px", fontWeight: 700 }
                }}
              />
            </Box>
            <input type="hidden" name="minPrice" value={priceRange[0]} readOnly />
            <input type="hidden" name="maxPrice" value={priceRange[1]} readOnly />
          </div>
          </div>
          <div className="selector-mobile-filter-actions">
          <button className="button-primary selector-filter-submit" type="submit" onClick={() => setIsMobileFiltersOpen(false)}>
            Apply Filters
          </button>
          <a className="button-secondary selector-reset-button" href={resetUrl} onClick={(event) => {
            event.preventDefault();
            setIsMobileFiltersOpen(false);
            router.replace(resetUrl, { scroll: false });
          }}>
            RESET
          </a>
          </div>
        </form>
        </div>
      </aside>

      <main className="selector-content">
        <section className="selector-active-filters">
          <div className="selector-active-filters__header">
            <p className="eyebrow">Active filters</p>
            <span>{appliedFilters.totalResults} matches</span>
          </div>
          <div className="selector-active-filters__chips">
            {appliedFilters.collectionShape && (
              <ActiveChip label={`Shape: ${formatLabel(appliedFilters.collectionShape)}`} />
            )}
            {appliedFilters.labs.map((lab) => (
              <ActiveChip key={`lab-${lab}`} label={`Lab: ${lab}`} />
            ))}
            {appliedFilters.cuts.map((cut) => (
              <ActiveChip key={`cut-${cut}`} label={`Cut: ${cut}`} />
            ))}
            <ActiveChip label={`Carat: ${appliedFilters.minCarat.toFixed(1)} - ${appliedFilters.maxCarat.toFixed(1)} ct`} />
            <ActiveChip label={`Clarity: ${appliedFilters.clarityRangeLabel}`} />
            <ActiveChip label={`Color: ${appliedFilters.colorRangeLabel}`} />
            <ActiveChip label={`Price: $${appliedFilters.minPrice.toLocaleString("en-US")} - $${appliedFilters.maxPrice.toLocaleString("en-US")}`} />
          </div>
        </section>

        <section className="selector-selection-bar">
          <div className="selector-selection-bar__left">
            
            
            <div className="selector-selection-media" aria-hidden={selectionProductImage ? undefined : "true"}>
              {selectionProductImage ? (
                <img
                  className="selector-selection-media__image"
                  src={selectionProductImage}
                  alt={selectionProductTitle}
                />
              ) : (
                <div className="selector-ring-thumb" aria-hidden="true" />
              )}
            </div>
            <div className="selector-selection-copy">
              <p className="eyebrow">Your Selection</p>
              <div className="selector-selection-heading-row">
                <h2>{selectionProductTitle}</h2>
                {selectionProductPrice ? (
                  <p className="selector-selection-price">{selectionProductPrice}</p>
                ) : null}
              </div>
              <p className="muted-copy">
                Select a diamond to add to your {selectionProductTitle}.
              </p>
              <div className="selector-selection-bar__actions">
            <a className="button-secondary" href={productReturnHref}>
              Modify Choices
            </a>
            
          </div>
            </div>
            
          </div>
          
        </section>

        <section className="selector-table-shell" aria-busy={isPending ? "true" : undefined}>
          <div className="selector-table-shell__header">
            <div>
              <p className="eyebrow">Diamond listing</p>
              <h1>{selectionTitle}</h1>
              
              <p className="selector-results-count">
                {appliedFilters.totalResults} diamonds matched · page {appliedFilters.currentPage} of {appliedFilters.totalPages}
              </p>
            </div>
            <label className="selector-sort">
              <span>Sort</span>
              <select
                defaultValue={appliedFilters.sort}
                name="sort"
                form="selector-filter-form"
                aria-label="Sort diamonds"
                onChange={handleSortChange}
                onInput={handleSortChange}
              >
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="carat-desc">Carat: High to Low</option>
                <option value="featured">Featured</option>
              </select>
            </label>
          </div>

        <div className={`selector-table-wrap${isPending ? " is-loading" : ""}`}>
          {isPending ? (
            <SelectorTableSkeleton />
          ) : (
            <>
                <table className="selector-table">
                  <thead>
                    <tr>
                      <th>Diamond image</th>
                      <th>Carat</th>
                      <th>Color</th>
                      <th>Clarity</th>
                      <th>Cut Precision</th>
                      <th>Certificate</th>
                      <th className="selector-price-cell">Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {diamonds.map((diamond) => (
                      <Fragment key={diamond.id}>
                        <tr
                          className={expandedDiamondId === diamond.id ? "is-expanded" : undefined}
                          onClick={() => {
                            setExpandedDiamondId((current) => (current === diamond.id ? null : diamond.id));
                          }}
                        >
                          <td>
                            <div className="selector-table-diamond">
                              <div className="selector-table-thumb" aria-hidden="true">
                                {(diamond as any).imageUrl ? (
                                  <img
                                    src={(diamond as any).imageUrl}
                                    alt={diamond.title}
                                    style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "4px" }}
                                  />
                                ) : (
                                  <div className="selector-table-diamond-placeholder" />
                                )}
                              </div>
                            </div>
                          </td>
                          <td>{diamond.carat.toFixed(2)} ct</td>
                          <td>{diamond.color}</td>
                          <td>{diamond.clarity}</td>
                          <td>{diamond.cut}</td>
                          <td>
                            {diamond.certificateUrl ? (
                              <a href={diamond.certificateUrl} target="_blank" rel="noopener noreferrer" className="cert-link">
                                {diamond.certificate} Certificate ↗
                              </a>
                            ) : (
                              <span className="selector-certificate-badge">{diamond.certificate}</span>
                            )}
                          </td>
                          <td className="selector-price-cell">
                            {(() => {
                              const adjusted = computeAdjustedDiamondPrice(diamond.price, diamond.carat);
                              return <span>{formatCurrency(adjusted)}</span>;
                            })()}
                          </td>
                          <td>
                            <button
                              className="selector-details-toggle"
                              type="button"
                              aria-expanded={expandedDiamondId === diamond.id}
                              aria-controls={`selector-details-panel-${diamond.id}`}
                              onClick={(event) => {
                                event.stopPropagation();
                                setExpandedDiamondId((current) => (current === diamond.id ? null : diamond.id));
                              }}
                            >
                              {expandedDiamondId === diamond.id ? "Hide Details" : "View Details"}
                            </button>
                          </td>
                        </tr>
                        {expandedDiamondId === diamond.id ? (
                          <tr className="selector-details-row">
                            <td colSpan={8}>
                              <div
                                id={`selector-details-panel-${diamond.id}`}
                                className="selector-details__panel selector-details__panel--row"
                              >
                                 <DiamondDetailPanel
                                    diamond={diamond}
                                    shop={shop}
                                    selectionUrl={buildSelectionUrl(
                                      diamond,
                                      computeAdjustedDiamondPrice(diamond.price, diamond.carat),
                                      productPrice,
                                      returnUrl,
                                      productHandle,
                                      settingHandle ?? heroSetting.handle,
                                      shop,
                                      attachDiamondUrlBase
                                    )}
                                 />
                              </div>
                            </td>
                          </tr>
                        ) : null}
                      </Fragment>
                    ))}
              </tbody>
            </table>
            </>
          )}
        </div>

        {isPending ? (
          <div className="selector-mobile-loading" aria-hidden="true">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={`mobile-loading-${index}`} className="selector-mobile-diamond-card selector-mobile-diamond-card--skeleton">
                <div className="selector-skeleton selector-mobile-diamond-card__thumb" />
                <div className="selector-mobile-diamond-card__copy">
                  <div className="selector-skeleton selector-skeleton--text selector-skeleton--wide" />
                  <div className="selector-skeleton selector-skeleton--text selector-skeleton--narrow" />
                </div>
                <div className="selector-mobile-diamond-card__actions">
                  <div className="selector-skeleton selector-mobile-diamond-card__button selector-mobile-diamond-card__button--skeleton" />
                  <div className="selector-skeleton selector-mobile-diamond-card__button selector-mobile-diamond-card__button--skeleton" />
                </div>
              </div>
            ))}
          </div>
        ) : null}

          {!isPending && diamonds.length > 0 ? (
            <div className="selector-mobile-diamond-list" aria-label="Diamond results">
              {diamonds.map((diamond) => {
                return (
                  <article key={diamond.id} className="selector-mobile-diamond-card">
                    <div className="selector-mobile-diamond-card__media" aria-hidden="true">
                      <div className="selector-table-thumb selector-mobile-diamond-card__thumb">
                        {(diamond as any).imageUrl && (
                          <img
                            src={(diamond as any).imageUrl}
                            alt={diamond.title}
                            style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "4px" }}
                          />
                        )}
                      </div>
                    </div>
                    <div className="selector-mobile-diamond-card__copy">
                      <p className="eyebrow">{diamond.shape} · {diamond.carat.toFixed(2)} ct</p>
                      <span>Color {diamond.color} · Clarity {diamond.clarity} · {diamond.certificate}</span>
                    </div>
                    <div className="selector-mobile-diamond-card__actions">
                      <button
                        className="button-secondary selector-mobile-diamond-card__button"
                        type="button"
                        aria-haspopup="dialog"
                        aria-expanded={mobileDetailDiamond?.id === diamond.id}
                        onClick={() => {
                          setMobileDetailDiamond(diamond);
                        }}
                      >
                        View Details
                      </button>
                      
                    </div>
                  </article>
                );
              })}
            </div>
          ) : null}

          {!isPending && diamonds.length === 0 ? (
            <div className="selector-empty-state">
              <p className="eyebrow">No matches</p>
              <h3>No diamonds match the current filter set.</h3>
              <p className="muted-copy">Reset the filters or widen the carat and price ranges to continue.</p>
              <a className="button-secondary" href={resetUrl}>
                Reset filters
              </a>
            </div>
          ) : null}

          {mobileDetailDiamond ? (
            <div
              className="selector-diamond-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby={`selector-diamond-modal-title-${mobileDetailDiamond.id}`}
            >
              <button
                type="button"
                className="selector-diamond-modal__backdrop"
                aria-label="Close diamond details"
                onClick={() => setMobileDetailDiamond(null)}
              />
              <div className="selector-diamond-modal__dialog">
                <div className="selector-diamond-modal__header">
                  <div>
                    <p className="eyebrow">Diamond details</p>
                    <h2 id={`selector-diamond-modal-title-${mobileDetailDiamond.id}`}>{mobileDetailDiamond.title}</h2>
                    <p className="muted-copy">{mobileDetailDiamond.cardCaption}</p>
                  </div>
                  <button
                    type="button"
                    className="selector-diamond-modal__close"
                    onClick={() => setMobileDetailDiamond(null)}
                    aria-label="Close details"
                  >
                    ×
                  </button>
                </div>
                <div className="selector-diamond-modal__body">
                  <DiamondCard
                    diamond={mobileDetailDiamond}
                    highlighted={false}
                    selectionUrl={buildSelectionUrl(
                      mobileDetailDiamond,
                      computeAdjustedDiamondPrice(mobileDetailDiamond.price, mobileDetailDiamond.carat),
                      productPrice,
                      returnUrl,
                      productHandle,
                      settingHandle ?? heroSetting.handle,
                      shop,
                      attachDiamondUrlBase
                    )}
                  />
                </div>
              </div>
            </div>
          ) : null}

          <div className="selector-pagination">
            <Link
              href={buildSelectorUrl(selectorPathname, {
                productHandle,
                productTitle,
                productType,
                productCategory,
                productCollection,
                productImage,
                productPrice,
                themeBodyFont,
                themeHeadingFont,
                themeTextColor,
                themeSurfaceColor,
                themeBackgroundColor,
                themeAccentColor,
                settingHandle: settingHandle ?? heroSetting.handle,
                returnUrl,
                formData: null,
                page: Math.max(1, appliedFilters.currentPage - 1),
                preserveCurrentFilters: true,
                appliedFilters
              })}
              className={`button-secondary${appliedFilters.currentPage <= 1 ? " is-disabled" : ""}`}
              aria-disabled={appliedFilters.currentPage <= 1}
            >
              Previous
            </Link>
            <span className="selector-pagination__status">
              Page {appliedFilters.currentPage} of {appliedFilters.totalPages}
            </span>
            <Link
              href={buildSelectorUrl(selectorPathname, {
                productHandle,
                productTitle,
                productType,
                productCategory,
                productCollection,
                productImage,
                productPrice,
                themeBodyFont,
                themeHeadingFont,
                themeTextColor,
                themeSurfaceColor,
                themeBackgroundColor,
                themeAccentColor,
                settingHandle: settingHandle ?? heroSetting.handle,
                returnUrl,
                formData: null,
                page: Math.min(appliedFilters.totalPages, appliedFilters.currentPage + 1),
                preserveCurrentFilters: true,
                appliedFilters
              })}
              className={`button-secondary${appliedFilters.currentPage >= appliedFilters.totalPages ? " is-disabled" : ""}`}
              aria-disabled={appliedFilters.currentPage >= appliedFilters.totalPages}
            >
              Next
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}

function FilterChipGroup({
  title,
  name,
  options,
  selected
}: {
  title: string;
  name: "lab" | "cut" | "diamondType";
  options: string[];
  selected: string[];
}) {
  return (
    <section className="selector-filter-group">
      <div className="selector-control-labels selector-control-labels--tight">
        <span>{title}</span>
        <span>{selected.length > 0 ? `${selected.length} selected` : "All"}</span>
      </div>
      <div className="selector-chip-grid">
        {options.map((option) => {
          const isSelected = selected.some((value) => value.toLowerCase() === option.toLowerCase());
          const displayLabel = formatLabel(option);
          return (
            <label key={option} className={`selector-chip${isSelected ? " active" : ""}`}>
              <input
                type={name === "diamondType" ? "radio" : "checkbox"}
                name={name}
                value={option}
                defaultChecked={isSelected}
              />
              <span>{displayLabel}</span>
            </label>
          );
        })}
      </div>
    </section>
  );
}

function ActiveChip({ label }: { label: string }) {
  return <span className="selector-active-chip">{label}</span>;
}

function SelectorTableSkeleton() {
  return (
    <div className="selector-table-skeleton" aria-hidden="true">
      <div className="selector-table-skeleton__row selector-table-skeleton__row--head">
        <div className="selector-skeleton selector-table-skeleton__cell selector-table-skeleton__cell--diamond">
          <div className="selector-skeleton selector-table-skeleton__thumb" />
          <div className="selector-table-skeleton__copy">
            <div className="selector-skeleton selector-skeleton--text selector-skeleton--wide" />
            <div className="selector-skeleton selector-skeleton--text selector-skeleton--narrow" />
          </div>
        </div>
        <div className="selector-skeleton selector-table-skeleton__cell" />
        <div className="selector-skeleton selector-table-skeleton__cell" />
        <div className="selector-skeleton selector-table-skeleton__cell" />
        <div className="selector-skeleton selector-table-skeleton__cell" />
        <div className="selector-skeleton selector-table-skeleton__cell" />
        <div className="selector-skeleton selector-table-skeleton__cell selector-table-skeleton__cell--price" />
        <div className="selector-skeleton selector-table-skeleton__cell selector-table-skeleton__cell--action" />
      </div>

      {Array.from({ length: 5 }).map((_, index) => (
        <div key={`table-skeleton-row-${index}`} className="selector-table-skeleton__row">
          <div className="selector-skeleton selector-table-skeleton__cell selector-table-skeleton__cell--diamond">
            <div className="selector-skeleton selector-table-skeleton__thumb" />
            <div className="selector-table-skeleton__copy">
              <div className="selector-skeleton selector-skeleton--text selector-skeleton--wide" />
              <div className="selector-skeleton selector-skeleton--text selector-skeleton--narrow" />
            </div>
          </div>
          <div className="selector-skeleton selector-table-skeleton__cell" />
          <div className="selector-skeleton selector-table-skeleton__cell" />
          <div className="selector-skeleton selector-table-skeleton__cell" />
          <div className="selector-skeleton selector-table-skeleton__cell" />
          <div className="selector-skeleton selector-table-skeleton__cell" />
          <div className="selector-skeleton selector-table-skeleton__cell selector-table-skeleton__cell--price" />
          <div className="selector-skeleton selector-table-skeleton__cell selector-table-skeleton__cell--action" />
        </div>
      ))}
    </div>
  );
}

function buildSelectionUrl(
  diamond: DiamondRecord,
  adjustedDiamondPrice: number,
  productPrice?: string,
  returnUrl?: string,
  productHandle?: string,
  settingHandle?: string,
  shop?: string,
  attachDiamondUrlBase?: string
) {
  const directReturnCandidate = returnUrl ?? (productHandle ? `/products/${productHandle}` : "");

  if (directReturnCandidate) {
    const productUrl =
      /^https?:\/\//i.test(directReturnCandidate) || directReturnCandidate.startsWith("/")
        ? new URL(
            directReturnCandidate,
            /^https?:\/\//i.test(directReturnCandidate)
              ? undefined
              : `https://${shop || "ab159-ysv5urnh.myshopify.com"}`
          )
        : new URL(`/products/${directReturnCandidate}`, `https://${shop || "ab159-ysv5urnh.myshopify.com"}`);

    productUrl.searchParams.set("diamondId", String(diamond.id));
    productUrl.searchParams.set("diamondTitle", diamond.title);
    productUrl.searchParams.set("diamondSummary", `${diamond.carat.toFixed(2)} ct ${diamond.shape} - ${diamond.color} ${diamond.clarity}`);
    productUrl.searchParams.set("diamondCarat", diamond.carat.toFixed(2));
    productUrl.searchParams.set("diamondShape", diamond.shape);
    productUrl.searchParams.set("diamondColor", diamond.color);
    productUrl.searchParams.set("diamondClarity", diamond.clarity);
    productUrl.searchParams.set("diamondOrigin", diamond.origin);
    productUrl.searchParams.set("diamondPrice", String(adjustedDiamondPrice));
    const normalizedProductPrice = (productPrice ?? "").replace(/[^0-9.-]/g, "").trim();
    const baseProductPrice = Number.parseFloat(normalizedProductPrice);
    if (Number.isFinite(baseProductPrice)) {
      const totalPrice = Math.round((baseProductPrice + adjustedDiamondPrice) * 100) / 100;
      productUrl.searchParams.set(
        "diamondTotalPrice",
        new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(totalPrice)
      );
    }

    if (diamond.variantId) {
      productUrl.searchParams.set("diamondVariantId", diamond.variantId);
    }

    if (diamond.imageUrl) {
      productUrl.searchParams.set("diamondImageUrl", diamond.imageUrl);
    }

    return /^https?:\/\//i.test(directReturnCandidate)
      ? productUrl.toString()
      : `${productUrl.pathname}${productUrl.search}${productUrl.hash}`;
  }

  const baseUrl = attachDiamondUrlBase ?? "/apps/diamond-selector";
  const isAbsoluteBase = /^https?:\/\//i.test(baseUrl);
  const nextUrl = isAbsoluteBase
    ? new URL(baseUrl)
    : new URL(baseUrl, "https://diamond-selector.local");

  nextUrl.searchParams.set("diamondId", String(diamond.id));
  if (settingHandle) {
    nextUrl.searchParams.set("settingHandle", settingHandle);
  }

  if (productHandle) {
    nextUrl.searchParams.set("productHandle", productHandle);
  }

  if (shop) {
    nextUrl.searchParams.set("shop", shop);
  }

  nextUrl.searchParams.set(
    "returnUrl",
    returnUrl ?? (productHandle ? `/products/${productHandle}` : "/")
  );

  if (isAbsoluteBase) {
    return nextUrl.toString();
  }

  return `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`;
}

function resolveProductReturnHref(returnUrl?: string, productHandle?: string) {
  const candidate = returnUrl ?? productHandle;

  if (!candidate) {
    return "/";
  }

  if (/^https?:\/\//i.test(candidate) || candidate.startsWith("/")) {
    return candidate;
  }

  return `/products/${candidate}`;
}

function formatProductPriceLabel(value?: string) {
  if (!value) {
    return undefined;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }

  const normalized = trimmed.replace(/[$,\s]/g, "");
  if (/^-?\d+(\.\d+)?$/.test(normalized)) {
    const amount = Number(normalized);
    if (Number.isFinite(amount)) {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD"
      }).format(amount);
    }
  }

  return trimmed;
}

function parseCurrencyValue(value?: string) {
  if (!value) {
    return null;
  }

  const normalized = value.replace(/[^0-9.-]/g, "").trim();
  if (!normalized) {
    return null;
  }

  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(amount);
}

function formatTypeLabel(value: "all" | "natural" | "lab-grown") {
  switch (value) {
    case "natural":
      return "Natural Diamonds";
    case "lab-grown":
      return "Lab-Grown Diamonds";
    default:
      return "All Diamonds";
  }
}


function formatLabel(value: string) {
  return value
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function buildFormKey(appliedFilters: SelectorShellProps["appliedFilters"]) {
  return [
    appliedFilters.diamondType,
    appliedFilters.sort,
    appliedFilters.labs.join(","),
    appliedFilters.cuts.join(","),
    appliedFilters.minCarat,
    appliedFilters.maxCarat,
    appliedFilters.minPrice,
    appliedFilters.maxPrice,
    appliedFilters.minClarityIndex,
    appliedFilters.maxClarityIndex,
    appliedFilters.minColorIndex,
    appliedFilters.maxColorIndex,
    appliedFilters.currentPage
  ].join("|");
}

type BuildSelectorUrlOptions = {
  productHandle?: string;
  productTitle?: string;
  productType?: string;
  productCategory?: string;
  productCollection?: string;
  productImage?: string;
  productPrice?: string;
  themeBodyFont?: string;
  themeHeadingFont?: string;
  fontUrl?: string;
  themeTextColor?: string;
  headingColor?: string;
  bodyColor?: string;
  buttonTextColor?: string;
  detailsButtonColor?: string;
  viewDetailsButtonColor?: string;
  hideDetailsButtonColor?: string;
  themeSurfaceColor?: string;
  themeBackgroundColor?: string;
  themeAccentColor?: string;
  fontSizeScale?: string;
  headingSizeScale?: string;
  bodySizeScale?: string;
  buttonSizeScale?: string;
  settingHandle?: string;
  returnUrl?: string;
  formData?: FormData | null;
  preserveCurrentFilters?: boolean;
  appliedFilters?: SelectorShellProps["appliedFilters"];
  diamondType?: "all" | "natural" | "lab-grown";
  sort?: DiamondSort;
  labs?: string[];
  cuts?: string[];
  minCarat?: number;
  maxCarat?: number;
  minPrice?: number;
  maxPrice?: number;
  minClarityIndex?: number;
  maxClarityIndex?: number;
  minColorIndex?: number;
  maxColorIndex?: number;
  page?: number;
};

function buildSelectorUrl(pathname: string, options: BuildSelectorUrlOptions) {
  const selectorUrl = new URL(pathname, "https://diamond-selector.local");
  const formData = options.formData;

  if (options.productHandle) {
    selectorUrl.searchParams.set("product", options.productHandle);
  }

  if (options.productTitle) {
    selectorUrl.searchParams.set("productTitle", options.productTitle);
  }

  if (options.productType) {
    selectorUrl.searchParams.set("productType", options.productType);
  }

  if (options.productCategory) {
    selectorUrl.searchParams.set("productCategory", options.productCategory);
  }

  if (options.productCollection) {
    selectorUrl.searchParams.set("productCollection", options.productCollection);
  }

  if (options.productImage) {
    selectorUrl.searchParams.set("productImage", options.productImage);
  }

  if (options.productPrice) {
    selectorUrl.searchParams.set("productPrice", options.productPrice);
  }

  if (options.themeBodyFont) {
    selectorUrl.searchParams.set("themeBodyFont", options.themeBodyFont);
  }

  if (options.themeHeadingFont) {
    selectorUrl.searchParams.set("themeHeadingFont", options.themeHeadingFont);
  }

  if (options.fontUrl) {
    selectorUrl.searchParams.set("fontUrl", options.fontUrl);
  }

  if (options.themeTextColor) {
    selectorUrl.searchParams.set("themeTextColor", options.themeTextColor);
  }

  if (options.headingColor) {
    selectorUrl.searchParams.set("headingColor", options.headingColor);
  }

  if (options.bodyColor) {
    selectorUrl.searchParams.set("bodyColor", options.bodyColor);
  }

  if (options.buttonTextColor) {
    selectorUrl.searchParams.set("buttonTextColor", options.buttonTextColor);
  }

  if (options.detailsButtonColor) {
    selectorUrl.searchParams.set("detailsButtonColor", options.detailsButtonColor);
  }

  if (options.viewDetailsButtonColor) {
    selectorUrl.searchParams.set("viewDetailsButtonColor", options.viewDetailsButtonColor);
  }

  if (options.hideDetailsButtonColor) {
    selectorUrl.searchParams.set("hideDetailsButtonColor", options.hideDetailsButtonColor);
  }

  if (options.themeSurfaceColor) {
    selectorUrl.searchParams.set("themeSurfaceColor", options.themeSurfaceColor);
  }

  if (options.themeBackgroundColor) {
    selectorUrl.searchParams.set("themeBackgroundColor", options.themeBackgroundColor);
  }

  if (options.themeAccentColor) {
    selectorUrl.searchParams.set("themeAccentColor", options.themeAccentColor);
  }

  if (options.fontSizeScale) {
    selectorUrl.searchParams.set("fontSizeScale", options.fontSizeScale);
  }

  if (options.headingSizeScale) {
    selectorUrl.searchParams.set("headingSizeScale", options.headingSizeScale);
  }

  if (options.bodySizeScale) {
    selectorUrl.searchParams.set("bodySizeScale", options.bodySizeScale);
  }

  if (options.buttonSizeScale) {
    selectorUrl.searchParams.set("buttonSizeScale", options.buttonSizeScale);
  }

  if (options.settingHandle) {
    selectorUrl.searchParams.set("setting", options.settingHandle);
  }

  if (options.returnUrl) {
    selectorUrl.searchParams.set("returnUrl", options.returnUrl);
  }

  if (formData) {
    const processedKeys = new Set<string>();
    for (const [key, value] of formData.entries()) {
      if (typeof value !== "string" || value.trim().length === 0) {
        continue;
      }

      if (["product", "setting", "returnUrl", "page"].includes(key)) {
        continue;
      }

      if (key === "diamondType" || key === "sort" || key === "minCarat" || key === "maxCarat" || key === "minPrice" || key === "maxPrice" || key.startsWith("minClarity") || key.startsWith("maxClarity") || key.startsWith("minColor") || key.startsWith("maxColor")) {
        selectorUrl.searchParams.set(key, value);
      } else {
        selectorUrl.searchParams.append(key, value);
      }
      processedKeys.add(key);
    }
  } else if (options.preserveCurrentFilters && options.appliedFilters) {
    selectorUrl.searchParams.set("diamondType", options.appliedFilters.diamondType);
    selectorUrl.searchParams.set("sort", options.appliedFilters.sort);
    options.appliedFilters.labs.forEach((lab) => selectorUrl.searchParams.append("lab", lab));
    options.appliedFilters.cuts.forEach((cut) => selectorUrl.searchParams.append("cut", cut));
    selectorUrl.searchParams.set("minCarat", String(options.appliedFilters.minCarat));
    selectorUrl.searchParams.set("maxCarat", String(options.appliedFilters.maxCarat));
    selectorUrl.searchParams.set("minPrice", String(options.appliedFilters.minPrice));
    selectorUrl.searchParams.set("maxPrice", String(options.appliedFilters.maxPrice));
    selectorUrl.searchParams.set(
      "minClarityIndex",
      String(options.appliedFilters.minClarityIndex)
    );
    selectorUrl.searchParams.set(
      "maxClarityIndex",
      String(options.appliedFilters.maxClarityIndex)
    );
    selectorUrl.searchParams.set("minColorIndex", String(options.appliedFilters.minColorIndex));
    selectorUrl.searchParams.set("maxColorIndex", String(options.appliedFilters.maxColorIndex));
  }

  if (options.diamondType) {
    selectorUrl.searchParams.set("diamondType", options.diamondType);
  }

  if (options.sort) {
    selectorUrl.searchParams.set("sort", options.sort);
  }

  if (options.labs) {
    options.labs.forEach((lab) => selectorUrl.searchParams.append("lab", lab));
  }

  if (options.cuts) {
    options.cuts.forEach((cut) => selectorUrl.searchParams.append("cut", cut));
  }

  if (typeof options.minCarat === "number") {
    selectorUrl.searchParams.set("minCarat", String(options.minCarat));
  }

  if (typeof options.maxCarat === "number") {
    selectorUrl.searchParams.set("maxCarat", String(options.maxCarat));
  }

  if (typeof options.minPrice === "number") {
    selectorUrl.searchParams.set("minPrice", String(options.minPrice));
  }

  if (typeof options.maxPrice === "number") {
    selectorUrl.searchParams.set("maxPrice", String(options.maxPrice));
  }

  if (typeof options.minClarityIndex === "number") {
    selectorUrl.searchParams.set("minClarityIndex", String(options.minClarityIndex));
  }

  if (typeof options.maxClarityIndex === "number") {
    selectorUrl.searchParams.set("maxClarityIndex", String(options.maxClarityIndex));
  }

  if (typeof options.minColorIndex === "number") {
    selectorUrl.searchParams.set("minColorIndex", String(options.minColorIndex));
  }

  if (typeof options.maxColorIndex === "number") {
    selectorUrl.searchParams.set("maxColorIndex", String(options.maxColorIndex));
  }

  if (typeof options.page === "number") {
    selectorUrl.searchParams.set("page", String(options.page));
  }

  return `${selectorUrl.pathname}${selectorUrl.search}`;
}

function mountFontAsset(url: string, key: string) {
  const lowerUrl = url.toLowerCase();

  if (lowerUrl.endsWith(".css") || lowerUrl.includes("fonts.googleapis.com")) {
    const existingLink = document.getElementById(key) as HTMLLinkElement | null;
    if (existingLink) {
      existingLink.href = url;
      return () => {};
    }

    const link = document.createElement("link");
    link.id = key;
    link.rel = "stylesheet";
    link.href = url;
    document.head.appendChild(link);
    return () => {
      if (link.parentNode) {
        link.parentNode.removeChild(link);
      }
    };
  }

  const existingStyle = document.getElementById(key) as HTMLStyleElement | null;
  const style = existingStyle ?? document.createElement("style");
  style.id = key;
  style.textContent = `@font-face { font-family: "Selector Dynamic Font"; src: url("${url}") format("woff2"); font-display: swap; }`;
  if (!existingStyle) {
    document.head.appendChild(style);
  }

  return () => {};
}


