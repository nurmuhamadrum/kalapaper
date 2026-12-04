const DEFAULT_PRODUCTION_URL = "https://kalapaper.id";

export function getSiteUrl(): string {
  const envUrl = process.env.NEXT_APP_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, "");
  }
  return DEFAULT_PRODUCTION_URL;
}

export interface MarketplaceStoreLink {
  id: "shopee" | "tokopedia" | "tiktok_shop";
  name: string;
  tagline: string;
  url: string;
  analyticsSource: string;
  accentDotClass: string;
  badgeClass: string;
}

export const MARKETPLACE_STORES: MarketplaceStoreLink[] = [
  {
    id: "shopee",
    name: "Shopee",
    tagline: "Voucher & ShopeePay",
    url:
      process.env.NEXT_PUBLIC_SHOPEE_URL?.trim() ||
      "https://shopee.co.id/kalapaperid",
    analyticsSource: "marketplace_shopee",
    accentDotClass: "bg-[#EE4D2D]",
    badgeClass: "border-[#EE4D2D]/30 hover:border-[#EE4D2D]",
  },
  {
    id: "tokopedia",
    name: "Tokopedia",
    tagline: "GoPay & Bebas Ongkir Plus",
    url:
      process.env.NEXT_PUBLIC_TOKOPEDIA_URL?.trim() ||
      "https://www.tokopedia.com/kalapaperid",
    analyticsSource: "marketplace_tokopedia",
    accentDotClass: "bg-[#03AC0E]",
    badgeClass: "border-[#03AC0E]/30 hover:border-[#03AC0E]",
  },
  {
    id: "tiktok_shop",
    name: "TikTok Shop",
    tagline: "Promo Live & Video",
    url:
      process.env.NEXT_PUBLIC_TIKTOK_SHOP_URL?.trim() ||
      "https://www.tiktok.com/@kalapaperid",
    analyticsSource: "marketplace_tiktok_shop",
    accentDotClass: "bg-[#2B2B2B]",
    badgeClass: "border-charcoal/25 hover:border-charcoal",
  },
];
