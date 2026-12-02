import crypto from "crypto";
import type { PaymentStatus } from "@/types/database";

/**
 * Struktur Payload Integrasi Pembayaran OrderHero (https://orderhero.id/)
 * ----------------------------------------------------------------------
 * Sesuaikan mapping field di bawah ini jika endpoint OrderHero akun Anda
 * memakai skema field kustom dari dokumentasi API OrderHero.
 */
export interface OrderHeroCustomer {
  name: string;
  email: string;
  phone: string;
  address: string;
}

export interface OrderHeroItem {
  sku: string;
  name: string;
  quantity: number;
  price: number;
}

export interface OrderHeroCreateTransactionPayload {
  order_id: string;
  external_id: string;
  amount: number;
  currency: "IDR";
  description: string;
  customer: OrderHeroCustomer;
  items: OrderHeroItem[];
  callback_url: string;
  success_redirect_url: string;
  failure_redirect_url: string;
  metadata?: Record<string, string | number>;
}

export interface OrderHeroTransactionResult {
  provider: "orderhero";
  mode: "api" | "fallback_redirect";
  referenceId: string;
  paymentUrl: string;
  rawResponse?: unknown;
}

export interface OrderHeroWebhookPayload {
  event?: string;
  order_id?: string;
  external_id?: string;
  order_code?: string;
  reference_id?: string;
  transaction_id?: string;
  status?: string;
  payment_status?: string;
  amount?: number;
  paid_at?: string;
  data?: {
    order_id?: string;
    external_id?: string;
    order_code?: string;
    reference_id?: string;
    transaction_id?: string;
    status?: string;
    payment_status?: string;
    paid_at?: string;
  };
}

export function buildOrderHeroPayload(params: {
  orderCode: string;
  amount: number;
  description: string;
  customer: OrderHeroCustomer;
  items: OrderHeroItem[];
  appUrl: string;
  metadata?: Record<string, string | number>;
}): OrderHeroCreateTransactionPayload {
  const baseUrl = params.appUrl.replace(/\/+$/, "");

  return {
    order_id: params.orderCode,
    external_id: params.orderCode,
    amount: params.amount,
    currency: "IDR",
    description: params.description,
    customer: params.customer,
    items: params.items,
    callback_url: `${baseUrl}/api/webhooks/orderhero`,
    success_redirect_url: `${baseUrl}/order/success?order_id=${encodeURIComponent(params.orderCode)}`,
    failure_redirect_url: `${baseUrl}/track?code=${encodeURIComponent(params.orderCode)}`,
    metadata: params.metadata,
  };
}

/**
 * Membuat transaksi/invoice di OrderHero.
 * 1. Jika ORDERHERO_API_KEY & ORDERHERO_API_URL tersedia, kirim POST ke API OrderHero.
 * 2. Jika belum dikonfigurasi atau endpoint mengembalikan fallback, arahkan ke
 *    ORDERHERO_CHECKOUT_FALLBACK_URL dengan query parameter pesanan lengkap.
 */
export async function createOrderHeroTransaction(
  payload: OrderHeroCreateTransactionPayload
): Promise<OrderHeroTransactionResult> {
  const apiUrl = process.env.ORDERHERO_API_URL;
  const apiKey = process.env.ORDERHERO_API_KEY;
  const fallbackBaseUrl =
    process.env.ORDERHERO_CHECKOUT_FALLBACK_URL || "https://orderhero.id/checkout/kalapaper";

  const buildFallbackUrl = () => {
    const url = new URL(fallbackBaseUrl);
    url.searchParams.set("order_id", payload.order_id);
    url.searchParams.set("amount", String(payload.amount));
    url.searchParams.set("customer_name", payload.customer.name);
    url.searchParams.set("customer_email", payload.customer.email);
    url.searchParams.set("customer_phone", payload.customer.phone);
    url.searchParams.set("redirect_url", payload.success_redirect_url);
    return url.toString();
  };

  const hasValidApiKey =
    Boolean(apiUrl) && Boolean(apiKey) && !apiKey?.includes("your-orderhero");

  if (!hasValidApiKey || !apiUrl || !apiKey) {
    return {
      provider: "orderhero",
      mode: "fallback_redirect",
      referenceId: `OH-FALLBACK-${payload.order_id}`,
      paymentUrl: buildFallbackUrl(),
    };
  }

  try {
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${apiKey}`,
        "X-API-Key": apiKey,
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "Unknown OrderHero error");
      console.error("[OrderHero] API returned non-2xx:", response.status, errorText);

      // Fallback agar pelanggan tetap bisa diarahkan ke halaman checkout OrderHero
      return {
        provider: "orderhero",
        mode: "fallback_redirect",
        referenceId: `OH-FB-${payload.order_id}`,
        paymentUrl: buildFallbackUrl(),
        rawResponse: { status: response.status, error: errorText },
      };
    }

    const data = await response.json();

    // Fleksibel membaca berbagai variasi struktur response API payment gateway
    const paymentUrl: string =
      data?.payment_url ||
      data?.checkout_url ||
      data?.invoice_url ||
      data?.url ||
      data?.data?.payment_url ||
      data?.data?.checkout_url ||
      data?.data?.invoice_url ||
      buildFallbackUrl();

    const referenceId: string =
      data?.reference_id ||
      data?.transaction_id ||
      data?.invoice_id ||
      data?.id ||
      data?.data?.reference_id ||
      data?.data?.id ||
      `OH-${payload.order_id}`;

    return {
      provider: "orderhero",
      mode: "api",
      referenceId: String(referenceId),
      paymentUrl,
      rawResponse: data,
    };
  } catch (error) {
    console.error("[OrderHero] Network error, falling back to redirect URL:", error);
    return {
      provider: "orderhero",
      mode: "fallback_redirect",
      referenceId: `OH-NETFB-${payload.order_id}`,
      paymentUrl: buildFallbackUrl(),
    };
  }
}

/**
 * Verifikasi keaslian webhook OrderHero menggunakan ORDERHERO_WEBHOOK_SECRET.
 * Mendukung dua pola umum:
 * 1. HMAC-SHA256 signature di header `x-orderhero-signature` / `x-callback-signature` / `x-signature`
 * 2. Static shared secret di header `x-orderhero-secret` / `x-callback-token` / `authorization`
 */
export function verifyOrderHeroWebhook(params: {
  rawBody: string;
  signatureHeader: string | null;
  secretHeader: string | null;
}): boolean {
  const secret = process.env.ORDERHERO_WEBHOOK_SECRET;

  // Wajib ada secret di production
  if (!secret || secret.includes("your-orderhero")) {
    return process.env.NODE_ENV !== "production";
  }

  // 1. Cek static secret token bila tersedia
  if (params.secretHeader) {
    const cleanToken = params.secretHeader.replace(/^Bearer\s+/i, "").trim();
    const expectedBuf = Buffer.from(secret);
    const actualBuf = Buffer.from(cleanToken);
    if (
      expectedBuf.length === actualBuf.length &&
      crypto.timingSafeEqual(expectedBuf, actualBuf)
    ) {
      return true;
    }
  }

  // 2. Cek HMAC-SHA256 signature bila tersedia
  if (params.signatureHeader) {
    const cleanSig = params.signatureHeader.replace(/^sha256=/i, "").trim();
    const expectedHmac = crypto
      .createHmac("sha256", secret)
      .update(params.rawBody, "utf8")
      .digest("hex");

    const expectedBuf = Buffer.from(expectedHmac, "utf8");
    const actualBuf = Buffer.from(cleanSig, "utf8");
    if (
      expectedBuf.length === actualBuf.length &&
      crypto.timingSafeEqual(expectedBuf, actualBuf)
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Normalisasi status pembayaran dari OrderHero ke enum `payment_status` Supabase.
 */
export function normalizeOrderHeroPaymentStatus(
  rawStatus: string | undefined | null
): PaymentStatus | null {
  if (!rawStatus) return null;
  const normalized = rawStatus.trim().toLowerCase();

  if (["paid", "settled", "success", "succeeded", "completed", "capture"].includes(normalized)) {
    return "paid";
  }
  if (["expired", "expire", "timeout"].includes(normalized)) {
    return "expired";
  }
  if (["failed", "fail", "denied", "cancelled", "canceled", "void", "refunded"].includes(normalized)) {
    return "failed";
  }
  if (["pending", "pending_payment", "unpaid", "open"].includes(normalized)) {
    return "pending_payment";
  }

  return null;
}

/**
 * Ekstrak kode pesanan & reference ID dari payload webhook OrderHero
 */
export function extractOrderHeroWebhookFields(payload: OrderHeroWebhookPayload) {
  const orderCode =
    payload.order_code ||
    payload.order_id ||
    payload.external_id ||
    payload.data?.order_code ||
    payload.data?.order_id ||
    payload.data?.external_id ||
    null;

  const referenceId =
    payload.reference_id ||
    payload.transaction_id ||
    payload.data?.reference_id ||
    payload.data?.transaction_id ||
    null;

  const rawStatus =
    payload.payment_status ||
    payload.status ||
    payload.data?.payment_status ||
    payload.data?.status ||
    payload.event ||
    null;

  const paidAt = payload.paid_at || payload.data?.paid_at || null;

  return {
    orderCode,
    referenceId,
    rawStatus,
    paymentStatus: normalizeOrderHeroPaymentStatus(rawStatus),
    paidAt,
  };
}
