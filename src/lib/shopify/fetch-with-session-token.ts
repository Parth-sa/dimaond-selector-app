export async function getShopifyIdToken(timeoutMs = 4000) {
  if (typeof window === "undefined") {
    throw new Error("Shopify session tokens are only available in the browser.");
  }

  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    if (window.shopify?.idToken) {
      return window.shopify.idToken();
    }

    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  throw new Error(
    "Shopify App Bridge did not expose shopify.idToken(). Open the app from Shopify admin."
  );
}

export async function fetchWithShopifySessionToken(
  input: RequestInfo | URL,
  init?: RequestInit
) {
  const token = await getShopifyIdToken();
  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${token}`);

  return fetch(input, {
    ...init,
    headers,
    cache: init?.cache ?? "no-store"
  });
}
