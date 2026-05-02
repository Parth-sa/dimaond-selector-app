import type { DetailedHTMLProps, HTMLAttributes } from "react";

type ShopifyElementProps = DetailedHTMLProps<
  HTMLAttributes<HTMLElement>,
  HTMLElement
> & {
  variant?: string;
  tone?: string;
  size?: string;
};

declare global {
  namespace JSX {
    interface IntrinsicElements {
      "s-page": ShopifyElementProps;
      "s-section": ShopifyElementProps;
      "s-box": ShopifyElementProps;
      "s-grid": ShopifyElementProps;
      "s-stack": ShopifyElementProps;
      "s-text": ShopifyElementProps;
      "s-heading": ShopifyElementProps;
      "s-badge": ShopifyElementProps;
    }
  }
}

export {};
