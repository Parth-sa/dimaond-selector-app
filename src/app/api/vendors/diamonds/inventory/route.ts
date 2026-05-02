import { NextResponse } from "next/server";
import { loadManualDiamondsSync } from "@/lib/diamond-storage";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const shop = searchParams.get("shop") || "ab159-ysv5urnh.myshopify.com";
  
  const diamonds = loadManualDiamondsSync(shop);
  
  return NextResponse.json({ diamonds, shop });
}