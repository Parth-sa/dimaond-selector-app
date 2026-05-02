import { existsSync, readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { SelectorThemeSettings } from "@/lib/types";

const SETTINGS_DIR = path.join(process.cwd(), "data", "selector-theme-settings");

const DEFAULT_SELECTOR_THEME_SETTINGS: SelectorThemeSettings = {
  fontFamily: "",
  fontUrl: "",
  fontSizeScale: 1,
  textColor: "",
  headingSizeScale: 1,
  bodySizeScale: 1,
  buttonSizeScale: 1,
  headingColor: "",
  bodyColor: "",
  buttonTextColor: "",
  detailsButtonColor: "",
  viewDetailsButtonColor: "",
  hideDetailsButtonColor: ""
};

function getSettingsPath(shop: string) {
  const safeShop = shop.replace(/[^a-z0-9.-]/gi, "_").toLowerCase();
  return path.join(SETTINGS_DIR, `${safeShop}.json`);
}

function normalizeSettings(input: Partial<SelectorThemeSettings> | null | undefined): SelectorThemeSettings {
  const fontFamily = typeof input?.fontFamily === "string" ? input.fontFamily.trim() : "";
  const fontUrl = typeof input?.fontUrl === "string" ? input.fontUrl.trim() : "";
  const textColor = typeof input?.textColor === "string" ? input.textColor.trim() : "";
  const headingColor = typeof input?.headingColor === "string" ? input.headingColor.trim() : "";
  const bodyColor = typeof input?.bodyColor === "string" ? input.bodyColor.trim() : "";
  const buttonTextColor = typeof input?.buttonTextColor === "string" ? input.buttonTextColor.trim() : "";
  const detailsButtonColor = typeof input?.detailsButtonColor === "string" ? input.detailsButtonColor.trim() : "";
  const viewDetailsButtonColor = typeof input?.viewDetailsButtonColor === "string" ? input.viewDetailsButtonColor.trim() : "";
  const hideDetailsButtonColor = typeof input?.hideDetailsButtonColor === "string" ? input.hideDetailsButtonColor.trim() : "";
  const parsedScale = Number(input?.fontSizeScale);
  const fontSizeScale = Number.isFinite(parsedScale)
    ? Math.min(2, Math.max(0.7, parsedScale))
    : DEFAULT_SELECTOR_THEME_SETTINGS.fontSizeScale;
  const parsedHeadingScale = Number(input?.headingSizeScale);
  const headingSizeScale = Number.isFinite(parsedHeadingScale)
    ? Math.min(2, Math.max(0.7, parsedHeadingScale))
    : DEFAULT_SELECTOR_THEME_SETTINGS.headingSizeScale;
  const parsedBodyScale = Number(input?.bodySizeScale);
  const bodySizeScale = Number.isFinite(parsedBodyScale)
    ? Math.min(2, Math.max(0.7, parsedBodyScale))
    : DEFAULT_SELECTOR_THEME_SETTINGS.bodySizeScale;
  const parsedButtonScale = Number(input?.buttonSizeScale);
  const buttonSizeScale = Number.isFinite(parsedButtonScale)
    ? Math.min(2, Math.max(0.7, parsedButtonScale))
    : DEFAULT_SELECTOR_THEME_SETTINGS.buttonSizeScale;

  return {
    fontFamily,
    fontUrl,
    fontSizeScale,
    textColor,
    headingSizeScale,
    bodySizeScale,
    buttonSizeScale,
    headingColor,
    bodyColor,
    buttonTextColor,
    detailsButtonColor,
    viewDetailsButtonColor,
    hideDetailsButtonColor
  };
}

export function getSelectorThemeSettings(shop: string): SelectorThemeSettings {
  try {
    const filePath = getSettingsPath(shop);
    if (!existsSync(filePath)) {
      return DEFAULT_SELECTOR_THEME_SETTINGS;
    }

    const raw = readFileSync(filePath, "utf8");
    return normalizeSettings(JSON.parse(raw) as Partial<SelectorThemeSettings>);
  } catch {
    return DEFAULT_SELECTOR_THEME_SETTINGS;
  }
}

export async function saveSelectorThemeSettings(shop: string, settings: Partial<SelectorThemeSettings>) {
  const filePath = getSettingsPath(shop);
  await mkdir(path.dirname(filePath), { recursive: true });
  const nextSettings = normalizeSettings(settings);
  await writeFile(filePath, JSON.stringify(nextSettings, null, 2), "utf8");
  return nextSettings;
}
