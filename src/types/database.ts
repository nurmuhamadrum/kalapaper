export type ZineSize = "A6" | "A5";
export type PageCount = 24 | 32;

export type CoverColorId =
  | "kuning_kunyit"
  | "putih_gading"
  | "hijau_pinus"
  | "hitam_arang";

export type LayoutThemeId =
  | "minimalist_editorial"
  | "photo_walk"
  | "couple_anniversary"
  | "film_strip";

export type PaymentStatus = "pending_payment" | "paid" | "expired" | "failed";

export type OrderStatus =
  | "pending_payment"
  | "payment_received"
  | "layout_design"
  | "printing_stitching"
  | "shipped"
  | "completed"
  | "cancelled";

export type PhotoSource = "upload" | "gdrive";

export interface Product {
  id: string;
  slug: string;
  name: string;
  size: ZineSize;
  page_count: PageCount;
  photo_slot_count: string;
  cover_paper: string;
  inner_paper: string;
  binding_type: string;
  price_idr: number;
  badge: string | null;
  description: string;
  is_active: boolean;
  sort_order: number;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  size: ZineSize;
  page_count: PageCount;
  cover_color: CoverColorId;
  layout_theme: LayoutThemeId;
  cover_title: string;
  colophon_text: string | null;
  photo_source: PhotoSource;
  photo_urls: string[];
  gdrive_link: string | null;
  customer_notes: string | null;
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
    cover_color: CoverColorId;
    layout_theme: LayoutThemeId;
    cover_title: string;
    quantity: number;
    photo_count: number;
    photo_source: PhotoSource;
  }>;
}
