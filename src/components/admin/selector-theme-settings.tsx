"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import type { SelectorThemeSettings } from "@/lib/types";

interface SelectorThemeSettingsProps {
  shop: string;
  initialSettings: SelectorThemeSettings;
}

export function SelectorThemeSettings({
  shop,
  initialSettings
}: SelectorThemeSettingsProps) {
  const [fontUrl, setFontUrl] = useState(initialSettings.fontUrl ?? "");
  const [fontSizeScale, setFontSizeScale] = useState(String(initialSettings.fontSizeScale ?? 1));
  const [textColor, setTextColor] = useState(initialSettings.textColor || "#171311");
  const [headingSizeScale, setHeadingSizeScale] = useState(String(initialSettings.headingSizeScale ?? 1));
  const [bodySizeScale, setBodySizeScale] = useState(String(initialSettings.bodySizeScale ?? 1));
  const [buttonSizeScale, setButtonSizeScale] = useState(String(initialSettings.buttonSizeScale ?? 1));
  const [headingColor, setHeadingColor] = useState(initialSettings.headingColor || "#171311");
  const [bodyColor, setBodyColor] = useState(initialSettings.bodyColor || "#6f655d");
  const [buttonTextColor, setButtonTextColor] = useState(initialSettings.buttonTextColor || "#ffffff");
  const [detailsButtonColor, setDetailsButtonColor] = useState(initialSettings.detailsButtonColor || "#171311");
  const [viewDetailsButtonColor, setViewDetailsButtonColor] = useState(initialSettings.viewDetailsButtonColor || "#171311");
  const [hideDetailsButtonColor, setHideDetailsButtonColor] = useState(initialSettings.hideDetailsButtonColor || "#171311");
  const [statusMessage, setStatusMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const trimmedUrl = fontUrl.trim();
    if (!trimmedUrl) {
      return;
    }

    return mountFontAsset(trimmedUrl, "selector-theme-preview-font");
  }, [fontUrl]);

  const previewStyle = useMemo(
    () => ({
      fontFamily: resolveFontFamily("", fontUrl) || undefined,
      fontSize: `${Number(fontSizeScale) || 1}rem`,
      color: bodyColor || textColor || undefined
    }),
    [bodyColor, fontSizeScale, fontUrl, textColor]
  );
  const previewFontFamily = resolveFontFamily("", fontUrl) || undefined;

  const handleSave = () => {
    setStatusMessage("");

    startTransition(async () => {
      const response = await fetch(`/api/storefront-theme?shop=${encodeURIComponent(shop)}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          shop,
          fontFamily: "",
          fontUrl,
          fontSizeScale: Number(fontSizeScale),
          textColor,
          headingSizeScale: Number(headingSizeScale),
          bodySizeScale: Number(bodySizeScale),
          buttonSizeScale: Number(buttonSizeScale),
          headingColor,
          bodyColor,
          buttonTextColor,
          detailsButtonColor,
          viewDetailsButtonColor,
          hideDetailsButtonColor
        })
      });

      if (!response.ok) {
        setStatusMessage("Failed to save selector appearance.");
        return;
      }

      setStatusMessage("Selector appearance saved.");
    });
  };

  return (
    <article className="status-card selector-theme-card">
      <div className="selector-theme-card__header">
        <div>
          <p className="eyebrow">Diamond Shell</p>
          <h3>Selector appearance</h3>
        </div>
        <a
          className="button-secondary"
          href={`/apps/diamond-selector/selector?product=solstice-signet&shop=${encodeURIComponent(shop)}`}
          target="_blank"
          rel="noreferrer"
        >
          Open preview
        </a>
      </div>

      <div className="selector-theme-layout">
        <div className="selector-theme-form">
          <label className="selector-theme-form__wide">
            <span>Font URL</span>
            <input
              type="url"
              placeholder="https://example.com/font.woff2 or https://fonts.googleapis.com/..."
              value={fontUrl}
              onChange={(event) => setFontUrl(event.target.value)}
            />
            <small>Use a stylesheet URL or direct font file URL.</small>
          </label>

          <label>
            <span>Font size</span>
            <input
              type="range"
              min="0.8"
              max="1.6"
              step="0.05"
              value={fontSizeScale}
              onChange={(event) => setFontSizeScale(event.target.value)}
            />
            <small>{Number(fontSizeScale).toFixed(2)}x</small>
          </label>

          <label>
            <span>Text color</span>
            <input type="color" value={textColor} onChange={(event) => setTextColor(event.target.value)} />
            <small>{textColor}</small>
          </label>

          <label>
            <span>Heading size</span>
            <input type="range" min="0.8" max="1.8" step="0.05" value={headingSizeScale} onChange={(event) => setHeadingSizeScale(event.target.value)} />
            <small>{Number(headingSizeScale).toFixed(2)}x</small>
          </label>

          <label>
            <span>Heading color</span>
            <input type="color" value={headingColor} onChange={(event) => setHeadingColor(event.target.value)} />
            <small>{headingColor}</small>
          </label>

          <label>
            <span>Body size</span>
            <input type="range" min="0.8" max="1.8" step="0.05" value={bodySizeScale} onChange={(event) => setBodySizeScale(event.target.value)} />
            <small>{Number(bodySizeScale).toFixed(2)}x</small>
          </label>

          <label>
            <span>Body color</span>
            <input type="color" value={bodyColor} onChange={(event) => setBodyColor(event.target.value)} />
            <small>{bodyColor}</small>
          </label>

          <label>
            <span>Button text size</span>
            <input type="range" min="0.8" max="1.8" step="0.05" value={buttonSizeScale} onChange={(event) => setButtonSizeScale(event.target.value)} />
            <small>{Number(buttonSizeScale).toFixed(2)}x</small>
          </label>

          <label>
            <span>Button text color</span>
            <input type="color" value={buttonTextColor} onChange={(event) => setButtonTextColor(event.target.value)} />
            <small>{buttonTextColor}</small>
          </label>

          <label>
            <span>Details button color</span>
            <input type="color" value={detailsButtonColor} onChange={(event) => setDetailsButtonColor(event.target.value)} />
            <small>{detailsButtonColor}</small>
          </label>

          <label>
            <span>View Details color</span>
            <input type="color" value={viewDetailsButtonColor} onChange={(event) => setViewDetailsButtonColor(event.target.value)} />
            <small>{viewDetailsButtonColor}</small>
          </label>

          <label>
            <span>Hide Details color</span>
            <input type="color" value={hideDetailsButtonColor} onChange={(event) => setHideDetailsButtonColor(event.target.value)} />
            <small>{hideDetailsButtonColor}</small>
          </label>
        </div>

        <div className="selector-theme-preview-shell">
          <div className="selector-theme-preview" style={previewStyle}>
            <p className="eyebrow">Preview</p>
            <h4
              style={{
                fontFamily: previewFontFamily,
                fontSize: `${1.4 * (Number(headingSizeScale) || 1)}rem`,
                color: headingColor
              }}
            >
              Choose your diamond
            </h4>
            <p style={{ fontSize: `${1 * (Number(bodySizeScale) || 1)}rem`, color: bodyColor }}>
              Use the admin controls to set the selector font URL, text size, and text color.
            </p>
            <button
              type="button"
              className="button-primary"
              style={{ fontFamily: previewFontFamily, fontSize: `${1 * (Number(buttonSizeScale) || 1)}rem`, color: buttonTextColor }}
            >
              Preview button
            </button>
            <button type="button" className="button-secondary" style={{ fontFamily: previewFontFamily, color: detailsButtonColor, borderColor: detailsButtonColor }}>
              Details button
            </button>
            <button type="button" className="button-secondary" style={{ fontFamily: previewFontFamily, color: viewDetailsButtonColor, borderColor: viewDetailsButtonColor }}>
              View Details
            </button>
            <button type="button" className="button-secondary" style={{ fontFamily: previewFontFamily, color: hideDetailsButtonColor, borderColor: hideDetailsButtonColor }}>
              Hide Details
            </button>
          </div>
        </div>
      </div>

      <div className="selector-theme-actions">
        <button type="button" className="button-primary" onClick={handleSave} disabled={isPending}>
          {isPending ? "Saving..." : "Save appearance"}
        </button>
        {statusMessage ? <span className="muted-copy">{statusMessage}</span> : null}
      </div>
    </article>
  );
}

function resolveFontFamily(fontFamily: string, fontUrl: string) {
  if (fontFamily.trim()) {
    return fontFamily;
  }

  if (fontUrl.trim() && !fontUrl.toLowerCase().includes("fonts.googleapis.com") && !fontUrl.toLowerCase().endsWith(".css")) {
    return "\"Selector Dynamic Font\", sans-serif";
  }

  return "";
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
