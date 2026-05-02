export default function EmbeddedHead() {
  return (
    <>
      <meta
        name="shopify-api-key"
        content={
          process.env.NEXT_PUBLIC_SHOPIFY_API_KEY ??
          process.env.SHOPIFY_API_KEY ??
          "demo-shopify-api-key"
        }
      />
      <script src="https://cdn.shopify.com/shopifycloud/app-bridge.js"></script>
      <script src="https://cdn.shopify.com/shopifycloud/polaris.js"></script>
    </>
  );
}
