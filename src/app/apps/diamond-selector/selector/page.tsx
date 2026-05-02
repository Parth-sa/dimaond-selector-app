import { SelectorShell } from "@/components/selector/selector-shell";
import { getSelectorDiamonds, getSelectorSettings } from "@/lib/selector-data";
import { getSelectorThemeSettings } from "@/lib/selector-theme-settings";
import type { DiamondRecord, DiamondSort } from "@/lib/types";

const CLARITY_SCALE = ["SI2", "SI1", "VS2", "VS1", "VVS2", "VVS1", "IF"] as const;
const COLOR_SCALE = ["Champagne", "J", "I", "H", "G", "F", "E", "D"] as const;
const PAGE_SIZE = 20;

export default async function SelectorPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const productHandle =
    typeof params.product === "string" ? params.product : undefined;
  const shop = typeof params.shop === "string" ? params.shop : "ab159-ysv5urnh.myshopify.com";
  const productTitle =
    parseTextParam(params.productTitle) ?? parseTextParam(params.title);
  const productType =
    parseTextParam(params.productType) ?? parseTextParam(params.type);
  const productCategory =
    parseTextParam(params.productCategory) ?? parseTextParam(params.category);
  const productCollection =
    parseTextParam(params.productCollection) ?? parseTextParam(params.collection);
  const productImage =
    parseTextParam(params.productImage) ?? parseTextParam(params.image);
  const productPrice =
    parseTextParam(params.productPrice) ??
    parseTextParam(params.price) ??
    parseTextParam(params.variantPrice);
  const selectorThemeSettings = getSelectorThemeSettings(shop);
  const themeBodyFont = resolveThemeFontFamily(
    selectorThemeSettings.fontFamily || parseTextParam(params.themeBodyFont),
    selectorThemeSettings.fontUrl
  );
  const themeHeadingFont = resolveThemeFontFamily(
    selectorThemeSettings.fontFamily || parseTextParam(params.themeHeadingFont),
    selectorThemeSettings.fontUrl
  );
  const themeTextColor = selectorThemeSettings.textColor || parseTextParam(params.themeTextColor);
  const themeSurfaceColor = parseTextParam(params.themeSurfaceColor);
  const themeBackgroundColor = parseTextParam(params.themeBackgroundColor);
  const themeAccentColor = parseTextParam(params.themeAccentColor);
  const fontUrl = selectorThemeSettings.fontUrl;
  const fontSizeScale = String(selectorThemeSettings.fontSizeScale || 1);
  const headingSizeScale = String(selectorThemeSettings.headingSizeScale || 1);
  const bodySizeScale = String(selectorThemeSettings.bodySizeScale || 1);
  const buttonSizeScale = String(selectorThemeSettings.buttonSizeScale || 1);
  const headingColor = selectorThemeSettings.headingColor || undefined;
  const bodyColor = selectorThemeSettings.bodyColor || undefined;
  const buttonTextColor = selectorThemeSettings.buttonTextColor || undefined;
  const detailsButtonColor = selectorThemeSettings.detailsButtonColor || undefined;
  const viewDetailsButtonColor = selectorThemeSettings.viewDetailsButtonColor || undefined;
  const hideDetailsButtonColor = selectorThemeSettings.hideDetailsButtonColor || undefined;
  const settingHandle =
    typeof params.setting === "string" ? params.setting : undefined;
  const returnUrl =
    typeof params.returnUrl === "string" ? params.returnUrl : undefined;
  const diamondType = parseDiamondType(params.diamondType);
  const labFilters = parseMultiValueParam(params.lab);
  const cutFilters = parseMultiValueParam(params.cut);
  const sort = parseSort(typeof params.sort === "string" ? params.sort : undefined);
  const minCarat = parseNumberParam(params.minCarat, 0.5);
  const maxCarat = parseNumberParam(params.maxCarat, 10);
  const minPrice = parseNumberParam(params.minPrice, 0);
  const maxPrice = parseNumberParam(params.maxPrice, 200000);
  const minClarityIndex = parseIndexParam(params.minClarityIndex, 0, CLARITY_SCALE.length - 1);
  const maxClarityIndex = parseIndexParam(params.maxClarityIndex, CLARITY_SCALE.length - 1, CLARITY_SCALE.length - 1);
  const minColorIndex = parseIndexParam(params.minColorIndex, 0, COLOR_SCALE.length - 1);
  const maxColorIndex = parseIndexParam(params.maxColorIndex, COLOR_SCALE.length - 1, COLOR_SCALE.length - 1);
  const normalizedClarityRange = normalizeRange(minClarityIndex, maxClarityIndex);
  const normalizedColorRange = normalizeRange(minColorIndex, maxColorIndex);
  const normalizedCaratRange = normalizeRange(minCarat, maxCarat);
  const normalizedPriceRange = normalizeRange(minPrice, maxPrice);
  const allDiamonds = getSelectorDiamonds(shop);
  const availableLabs = uniqueValues(allDiamonds.map((diamond) => diamond.growthType));
  const availableCuts = uniqueValues(allDiamonds.map((diamond) => diamond.cut));
  const currentPage = Math.max(1, Math.floor(parseNumberParam(params.page, 1)));

  const collectionShape = extractShapeFromProductInfo(
    productTitle,
    productType,
    productCategory,
    productCollection
  );

  const filteredDiamonds = allDiamonds
    // Collection-based shape filter
    .filter((diamond) => {
      if (!collectionShape) return true;
      return diamond.shape.toLowerCase() === collectionShape.toLowerCase();
    })
    .filter((diamond) => diamondMatchesGrowthType(diamond, diamondType))
    .filter((diamond) => matchesAnySelection(diamond.cut, cutFilters))
    .filter((diamond) => diamond.carat >= normalizedCaratRange.min && diamond.carat <= normalizedCaratRange.max)
    .filter((diamond) => diamond.price >= normalizedPriceRange.min && diamond.price <= normalizedPriceRange.max)
    .filter((diamond) => {
      const clarityIndex = getClarityIndex(diamond.clarity);
      return clarityIndex >= normalizedClarityRange.min && clarityIndex <= normalizedClarityRange.max;
    })
    .filter((diamond) => {
      const colorIndex = getColorIndex(diamond.color);
      return colorIndex >= normalizedColorRange.min && colorIndex <= normalizedColorRange.max;
    })
    .sort((left, right) => compareDiamonds(left, right, sort));

  const totalResults = filteredDiamonds.length;
  const totalPages = Math.max(1, Math.ceil(totalResults / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const visibleDiamonds = filteredDiamonds.slice(pageStart, pageStart + PAGE_SIZE);
  const attachDiamondUrlBase = "/apps/diamond-selector";

  return (
    <SelectorShell
      diamonds={visibleDiamonds}
      settings={getSelectorSettings()}
      shop={shop}
      attachDiamondUrlBase={attachDiamondUrlBase}
      productHandle={productHandle}
      productTitle={productTitle}
      productType={productType}
      productCategory={productCategory}
      productCollection={productCollection}
      productImage={productImage}
      productPrice={productPrice}
      themeBodyFont={themeBodyFont}
      themeHeadingFont={themeHeadingFont}
      themeTextColor={themeTextColor}
      headingColor={headingColor}
      bodyColor={bodyColor}
      buttonTextColor={buttonTextColor}
      detailsButtonColor={detailsButtonColor}
      viewDetailsButtonColor={viewDetailsButtonColor}
      hideDetailsButtonColor={hideDetailsButtonColor}
      themeSurfaceColor={themeSurfaceColor}
      themeBackgroundColor={themeBackgroundColor}
      themeAccentColor={themeAccentColor}
      fontUrl={fontUrl}
      fontSizeScale={fontSizeScale}
      headingSizeScale={headingSizeScale}
      bodySizeScale={bodySizeScale}
      buttonSizeScale={buttonSizeScale}
      settingHandle={settingHandle}
      returnUrl={returnUrl}
      availableLabs={availableLabs}
      availableCuts={availableCuts}
      appliedFilters={{
        diamondType,
        sort,
        labs: labFilters,
        cuts: cutFilters,
        collectionShape,
        minCarat: normalizedCaratRange.min,
        maxCarat: normalizedCaratRange.max,
        minPrice: normalizedPriceRange.min,
        maxPrice: normalizedPriceRange.max,
        minClarityIndex: normalizedClarityRange.min,
        maxClarityIndex: normalizedClarityRange.max,
        minColorIndex: normalizedColorRange.min,
        maxColorIndex: normalizedColorRange.max,
        clarityRangeLabel: `${CLARITY_SCALE[normalizedClarityRange.min]} - ${CLARITY_SCALE[normalizedClarityRange.max]}`,
        colorRangeLabel: `${COLOR_SCALE[normalizedColorRange.min]} - ${COLOR_SCALE[normalizedColorRange.max]}`,
        currentPage: safePage,
        totalPages,
        totalResults
      }}
    />
  );
}

function parseNumberParam(value: string | string[] | undefined, fallback: number) {
  if (typeof value !== "string") {
    return fallback;
  }

  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseTextParam(value: string | string[] | undefined) {
  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function extractShapeFromProductInfo(
  title: string | undefined,
  type: string | undefined,
  category: string | undefined,
  collection: string | undefined
): string | null {
  const SHAPES = ["round", "oval", "pear", "emerald", "cushion", "princess", "heart", "marquise", "asscher", "radiant"];

  for (const text of [type, category, collection, title]) {
    if (!text) {
      continue;
    }

    const lower = text.toLowerCase();
    for (const shape of SHAPES) {
      if (new RegExp(`\\b${shape}\\b`).test(lower)) {
        return shape;
      }
    }
  }

  return null;
}

function parseIndexParam(
  value: string | string[] | undefined,
  fallback: number,
  max: number
) {
  if (typeof value !== "string") {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }

  return Math.max(0, Math.min(max, parsed));
}

function parseMultiValueParam(value: string | string[] | undefined) {
  const values = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
  return values
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .filter((item, index, self) => self.indexOf(item) === index);
}

function parseDiamondType(value: string | string[] | undefined): "all" | "natural" | "lab-grown" {
  if (value === "natural" || value === "lab-grown" || value === "all") {
    return value;
  }

  return "all";
}

function parseSort(value: string | undefined): DiamondSort {
  switch (value) {
    case "price-desc":
    case "price-high-low":
      return "price-desc";
    case "carat-desc":
    case "carat-high-low":
      return "carat-desc";
    case "newest":
      return "newest";
    case "featured":
      return "featured";
    case "price-low-high":
    default:
      return "price-asc";
  }
}

function diamondMatchesGrowthType(diamond: DiamondRecord, diamondType: "all" | "natural" | "lab-grown") {
  if (diamondType === "all") {
    return true;
  }

  const diamondGrowth = diamond.growthType?.trim().toLowerCase() ?? "";
  const targetType = diamondType.trim().toLowerCase();
  return diamondGrowth === targetType;
}

function getClarityIndex(value: string) {
  const normalized = value.trim().toUpperCase();
  const exactIndex = CLARITY_SCALE.findIndex((label) => label === normalized);
  if (exactIndex >= 0) {
    return exactIndex;
  }

  return 0;
}

function getColorIndex(value: string) {
  const normalized = value.trim().toUpperCase();
  const exactIndex = COLOR_SCALE.findIndex((label) => label.toUpperCase() === normalized);
  if (exactIndex >= 0) {
    return exactIndex;
  }

  return 0;
}

function matchesAnySelection(value: string, selections: string[]) {
  if (selections.length === 0) {
    return true;
  }

  return selections.some((selection) => selection.toLowerCase() === value.trim().toLowerCase());
}

function uniqueValues(values: string[]) {
  return Array.from(
    new Set(values.map((value) => value.trim()).filter((value) => value.length > 0))
  ).sort((left, right) => left.localeCompare(right));
}

function normalizeRange(minimum: number, maximum: number) {
  if (minimum <= maximum) {
    return { min: minimum, max: maximum };
  }

  return { min: maximum, max: minimum };
}

function compareDiamonds(left: DiamondRecord, right: DiamondRecord, sort: DiamondSort) {
  switch (sort) {
    case "price-desc":
      return right.price - left.price;
    case "carat-desc":
      return right.carat - left.carat;
    case "newest":
      return new Date(right.publishedAt).getTime() - new Date(left.publishedAt).getTime();
    case "featured":
      return left.title.localeCompare(right.title);
    case "price-asc":
    default:
      return left.price - right.price;
  }
}

function resolveThemeFontFamily(fontFamily: string | undefined, fontUrl: string | undefined) {
  if (fontFamily?.trim()) {
    return fontFamily.trim();
  }

  const normalizedUrl = fontUrl?.trim().toLowerCase();
  if (!normalizedUrl) {
    return undefined;
  }

  if (normalizedUrl.endsWith(".css") || normalizedUrl.includes("fonts.googleapis.com")) {
    return undefined;
  }

  return "\"Selector Dynamic Font\", sans-serif";
}
