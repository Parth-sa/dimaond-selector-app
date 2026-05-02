import InventoryClient from "./inventory-client";
import { loadManualDiamondsSync } from "@/lib/diamond-storage";

type SearchParamValue = string | string[] | undefined;

function getSingleParam(value: SearchParamValue) {
  return typeof value === "string" ? value : "";
}

export default async function DiamondInventoryPage({
  searchParams
}: {
  searchParams: Promise<Record<string, SearchParamValue>>;
}) {
  const params = await searchParams;
  const shop = getSingleParam(params.shop) || "ab159-ysv5urnh.myshopify.com";
  const pageValue = parseInt(getSingleParam(params.page) || "1", 10);
  const diamonds = loadManualDiamondsSync(shop);

  return (
    <InventoryClient
      initialDiamonds={diamonds}
      shop={shop}
      filters={{
        shape: getSingleParam(params.shape),
        color: getSingleParam(params.color),
        clarity: getSingleParam(params.clarity),
        certificate: getSingleParam(params.certificate),
        search: getSingleParam(params.search),
        page: Number.isFinite(pageValue) ? pageValue : 1
      }}
    />
  );
}
