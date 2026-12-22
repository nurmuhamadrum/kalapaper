export type ZineSize = "A6" | "A5";
export type ZinePageCount = 24 | 32;
export type PageCount = 20 | 24 | 32 | 40 | 60;

export type BindingType =
  | "saddle_stitch"
  | "post_bound_binder"
  | "ring_binder_6"
  | "refill_pack";

export type HardwareColorId = "brass" | "silver" | "matte_black";

export type CatalogSeriesFilter =
  | "all"
  | "stitch_zine"
  | "binder"
  | "refill_pack";

export type ProductCategory =
  | "photo_zine"
  | "archival_binder"
  | "refill_pack"
  | "notebook"
  | "stationery"
  | "art_print"
  | "gift_set"
  | (string & {});

export type ProductKind =
  | "custom_photo_zine"
  | "custom_cover_only"
  | "standard_goods";

export type CoverColorId =
  | "kuning"
  | "biru"
  | "hijau"
  | "merah_muda"
  | (string & {});

export interface ProductColorOption {
  id: string;
  name: string;
  hex: string;
  accentHex?: string;
  textOnCover?: "pine" | "ivory" | "charcoal";
  description?: string;
  image_url?: string | null;
  in_stock?: boolean;
}

export type LayoutThemeId =
  | "minimalist_editorial"
  | "photo_walk"
  | "couple_anniversary"
  | "film_strip";

export type PaymentStatus = "pending_payment" | "paid" | "expired" | "failed";

export type OrderChannelId =
  | "doku"
  | "midtrans"
  | "shopee"
  | "tokopedia"
  | "tiktok_shop"
  | "whatsapp"
  | "offline";

export type OrderStatus =
  | "pending_payment"
  | "payment_received"
  | "layout_design"
  | "printing_stitching"
  | "shipped"
  | "completed"
  | "cancelled";

export type PhotoSource = "upload" | "gdrive";

export type PrintColorMode = "color" | "bw";

export type CoverImageStyle = "none" | "framed" | "full";
export type CoverTextTone = "light" | "dark";
export type CoverImageOverlay = "none" | "soft" | "medium";

export type PageTemplateId =
  | "title_page"
  | "single_editorial"
  | "landscape_editorial"
  | "full_bleed"
  | "two_stack"
  | "two_grid"
  | "polaroid_note"
  | "film_strip"
  | "panorama_left"
  | "panorama_right"
  | "quote_page"
  | "closing_note"
  | "blank";

export type PhotoFilterId =
  | "none"
  | "matte_bright"
  | "vivid_cmyk"
  | "natural_soft"
  | "warm"
  | "cool_fuji"
  | "bw"
  | "bw_high"
  | "sepia_vintage";

export type PhotoFitMode = "cover" | "contain";

export type PhotoOrientation = "landscape" | "portrait" | "square";

export type PrintPaperMode = "a4_landscape" | "a4_portrait_2up" | "a5_precut";

export type DuplexPrintMode = "all" | "front" | "back";

export interface PhotoSlotConfig {
  photoId: string | null;
  zoom: number;
  posX: number;
  posY: number;
  rotation: 0 | 90 | 180 | 270;
  filter: PhotoFilterId;
  fit?: PhotoFitMode;
}

export interface PageLayoutConfig {
  pageNumber: number;
  template: PageTemplateId;
  slots: PhotoSlotConfig[];
  heading?: string;
  caption?: string;
  showPageNumber: boolean;
}

export interface CoverLayoutConfig {
  title: string;
  subtitle: string;
  colophon: string;
  coverColor: CoverColorId;
  titleSize: "sm" | "md" | "lg";
  titleAlign: "top" | "center";
  showLogo: boolean;
  inkOnlyPrint: boolean;
  showFoldAndStitchMarks: boolean;
  a6CoverCopies: 1 | 2;
  imageStyle?: CoverImageStyle;
  photoId?: string | null;
  imageZoom?: number;
  imagePosX?: number;
  imagePosY?: number;
  imageFilter?: PhotoFilterId;
  imageTextTone?: CoverTextTone;
  imageOverlay?: CoverImageOverlay;
}

export interface ZineLayoutConfig {
  version: 1;
  theme: LayoutThemeId;
  paperMode: PrintPaperMode;
  showInnerFoldMarks: boolean;
  showGlobalPageNumbers: boolean;
  printSafeMarginMm?: 0 | 4;
  cover: CoverLayoutConfig;
  pages: PageLayoutConfig[];
  updatedAt: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category?: ProductCategory;
  product_kind?: ProductKind;
  size: string;
  dimensions_label?: string | null;
  page_count: number;
  photo_slot_count: string;
  cover_paper: string;
  inner_paper: string;
  binding_type: BindingType | (string & {});
  image_url?: string | null;
  price_idr: number;
  badge: string | null;
  description: string;
  is_active: boolean;
  is_out_of_stock?: boolean;
  available_colors?: ProductColorOption[] | null;
  sort_order: number;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  size: ZineSize;
  page_count: PageCount;
  binding_type?: BindingType;
  hardware_color?: HardwareColorId | null;
  cover_color: CoverColorId;
  cover_image_style?: CoverImageStyle;
  layout_theme: LayoutThemeId;
  print_color_mode?: PrintColorMode;
  cover_title: string;
  colophon_text: string | null;
  photo_source: PhotoSource;
  photo_urls: string[];
  gdrive_link: string | null;
  customer_notes: string | null;
  layout_config?: ZineLayoutConfig | null;
  quantity: number;
  unit_price: number;
  subtotal: number;
  created_at: string;
}

export interface Order {
  id: string;
  order_code: string;
  customer_name: string;
  customer_email: string;
  customer_whatsapp: string;
  shipping_address: string;
  total_amount: number;
  payment_provider: string;
  payment_reference_id: string | null;
  payment_url: string | null;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  tracking_number: string | null;
  admin_notes: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
}

export interface OrderTrackingPayload {
  order_code: string;
  customer_name: string;
  total_amount: number;
  payment_provider: string;
  payment_status: PaymentStatus;
  payment_url: string | null;
  order_status: OrderStatus;
  tracking_number: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
  items: Array<{
    product_name: string;
    size: ZineSize;
    page_count: PageCount;
    binding_type?: BindingType;
    hardware_color?: HardwareColorId | null;
    cover_color: CoverColorId;
    cover_image_style?: CoverImageStyle;
    layout_theme: LayoutThemeId;
    print_color_mode?: PrintColorMode;
    cover_title: string;
    quantity: number;
    photo_count: number;
    photo_source: PhotoSource;
  }>;
}

export type AnalyticsEventType = "page_view" | "order_cta_click";

export interface AnalyticsEventRow {
  event_type: AnalyticsEventType;
  path: string;
  source: string | null;
  visitor_id: string | null;
  created_at: string;
}
