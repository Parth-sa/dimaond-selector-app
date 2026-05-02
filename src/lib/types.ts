export type DiamondType =
  | "round"
  | "oval"
  | "pear"
  | "emerald"
  | "cushion"
  | "princess";

export type DiamondAvailability = "available" | "reserved" | "sold";
export type PublicationState = "published" | "draft";
export type DiamondSort =
  | "featured"
  | "price-asc"
  | "price-desc"
  | "carat-desc"
  | "newest";

export interface DiamondRecord {
  id: number;
  sku: string;
  vendorRef: string;
  title: string;
  shape: DiamondType;
  growthType: "natural" | "lab-grown";
  carat: number;
  color: string;
  clarity: string;
  certificate: string;
  certificateUrl: string;
  imageUrl: string;
  cut: string;
  polish: string;
  symmetry: string;
  measurements: string;
  tablePercent: number;
  depthPercent: number;
  fluorescence: string;
  price: number;
  availability: DiamondAvailability;
  publicationState: PublicationState;
  compatibleSettingIds: string[];
  accentColor: string;
  cardCaption: string;
  origin: string;
  description: string;
  publishedAt: string;
  variantId?: string;
}

export interface SettingRecord {
  id: string;
  handle: string;
  title: string;
  metal: string;
  style: string;
  description: string;
  basePrice: number;
  published: boolean;
  allowedDiamondTypes: DiamondType[];
  minCarat: number;
  maxCarat: number;
  heroTitle: string;
  heroCopy: string;
  summaryPoints: string[];
  accentColor: string;
}

export type VendorStatus = "active" | "paused" | "pending";

export interface VendorRecord {
  id: string;
  slug: string;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  region: string;
  status: VendorStatus;
  specialties: string[];
  notes: string;
}

export interface VendorDashboardRecord extends VendorRecord {
  inventoryCount: number;
  availableCount: number;
  averageCarat: number;
  totalValue: number;
  lastSyncAt: string;
  topShapes: string[];
  featuredDiamonds: DiamondRecord[];
}

export interface MerchandisingRule {
  id: string;
  settingId: string;
  title: string;
  active: boolean;
  behavior: "surcharge" | "feature";
  surchargeType: "flat" | "percentage" | null;
  surchargeValue: number;
  highlightedDiamondIds: string[];
  note: string;
}

export interface PriceBreakdown {
  baseSettingPrice: number;
  diamondPrice: number;
  surchargeAmount: number;
  totalPrice: number;
}

export interface ConfigurationDraft {
  id: string;
  settingId: string;
  diamondId: string;
  valid: boolean;
  errors: string[];
  warnings: string[];
  appliedRuleIds: string[];
  priceBreakdown: PriceBreakdown;
}

export interface ConfiguredProduct {
  id: string;
  handle: string;
  title: string;
  status: "ready";
  settingId: string;
  diamondId: string;
  createdAt: string;
  priceBreakdown: PriceBreakdown;
}

export interface SyncStatus {
  state: "healthy" | "warning" | "stale";
  vendor: string;
  lastSyncAt: string;
  totalDiamonds: number;
  publishedDiamonds: number;
  availableDiamonds: number;
}

export interface StorefrontSettings {
  publishState: "published" | "draft";
  heroEyebrow: string;
  heroTitle: string;
  heroBody: string;
  highlightPoints: string[];
  defaultSort: DiamondSort;
  previewBaseUrl: string;
  themeExtensionStatus: "ready" | "pending";
}

export interface SelectorThemeSettings {
  fontFamily?: string;
  fontUrl?: string;
  fontSizeScale: number;
  textColor?: string;
  headingSizeScale?: number;
  bodySizeScale?: number;
  buttonSizeScale?: number;
  headingColor?: string;
  bodyColor?: string;
  buttonTextColor?: string;
  detailsButtonColor?: string;
  viewDetailsButtonColor?: string;
  hideDetailsButtonColor?: string;
}

export interface MasterPricingRule {
  id: string;
  // Carat-based range (optional)
  minCarat?: number;
  maxCarat?: number;
  // Price-based range (optional)
  minPrice?: number;
  maxPrice?: number;
  markupPercent: number;
  enabled: boolean;
}

export interface MasterPricingSettings {
  rules: MasterPricingRule[];
}

export interface ConfiguredOrderRecord {
  id: string;
  orderNumber: string;
  status: "open" | "fulfilled" | "cancelled";
  customerName: string;
  configuredProductId: string;
  settingId: string;
  diamondId: string;
  totalPrice: number;
  createdAt: string;
}

export interface DiamondSearchQuery {
  settingHandle?: string;
  search?: string;
  type?: DiamondType | "all";
  availability?: DiamondAvailability | "all";
  sort?: DiamondSort;
  minCarat?: number;
  maxCarat?: number;
}

export interface DiamondSearchResponse {
  results: DiamondRecord[];
  total: number;
  setting: SettingRecord | null;
  appliedQuery: DiamondSearchQuery;
  availableTypes: DiamondType[];
}
