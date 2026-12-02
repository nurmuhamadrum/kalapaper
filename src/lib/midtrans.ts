import crypto from "crypto";
import type { PaymentStatus } from "@/types/database";

/**
 * Integrasi Midtrans Snap API (Sandbox & Production)
 * --------------------------------------------------
 * Dokumentasi resmi: https://docs.midtrans.com/reference/snap-api
 */

export interface MidtransCustomerDetails {
  first_name: string;
  email: string;
  phone: string;
  shipping_address: {
    first_name: string;
    email: string;
    phone: string;
    address: string;
    country_code: "IDN";
  };
}

export interface MidtransItemDetail {
  id: string;
  price: number;
  quantity: number;
  name: string;
}

export interface MidtransSnapPayload {
  transaction_details: {
    order_id: string;
    gross_amount: number;
  };
  item_details: MidtransItemDetail[];
  customer_details: MidtransCustomerDetails;
  callbacks: {
    finish: string;
  };
}

export interface MidtransSnapResult {
  provider: "midtrans";
  mode: "snap" | "preview";
  snapToken: string | null;
  referenceId: string;
  paymentUrl: string;
  rawResponse?: unknown;
}

export interface MidtransWebhookPayload {
  order_id?: string;
  status_code?: string;
  gross_amount?: string;
  signature_key?: string;
  transaction_status?: string;
  fraud_status?: string;
  transaction_id?: string;
  payment_type?: string;
  settlement_time?: string;
  transaction_time?: string;
}

function getMidtransSnapEndpoint(): string {
  const isProd = process.env.MIDTRANS_IS_PRODUCTION === "true";
  return isProd
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";
}

function getMidtransCoreApiBaseUrl(): string {
  const isProd = process.env.MIDTRANS_IS_PRODUCTION === "true";
  return isProd
    ? "https://api.midtrans.com/v2"
    : "https://api.sandbox.midtrans.com/v2";
}

export function isMidtransConfigured(): boolean {
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();
  return Boolean(serverKey) && !serverKey!.includes("your-midtrans");
}

export function buildMidtransSnapPayload(params: {
  orderCode: string;
  amount: number;
  itemSku: string;
  itemName: string;
  unitPrice: number;
  quantity: number;
  customer: {
    name: string;
    email: string;
    phone: string;
    address: string;
  };
  appUrl: string;
}): MidtransSnapPayload {
  const baseUrl = params.appUrl.replace(/\/+$/, "");
  const safeName = params.itemName.slice(0, 50);

  return {
    transaction_details: {
      order_id: params.orderCode,
      gross_amount: params.amount,
    },
    item_details: [
      {
        id: params.itemSku,
        price: params.unitPrice,
        quantity: params.quantity,
        name: safeName,
      },
      {
        id: "FREE-SHIPPING-ID",
        price: 0,
        quantity: 1,
        name: "Gratis Ongkir (Seluruh Indonesia)",
      },
    ],
    customer_details: {
      first_name: params.customer.name,
      email: params.customer.email,
      phone: params.customer.phone,
      shipping_address: {
        first_name: params.customer.name,
        email: params.customer.email,
        phone: params.customer.phone,
        address: params.customer.address,
        country_code: "IDN",
      },
    },
    callbacks: {
      finish: `${baseUrl}/order/success?order_id=${encodeURIComponent(params.orderCode)}`,
    },
  };
}

/**
 * Membuat transaksi Snap di Midtrans.
 * Jika MIDTRANS_SERVER_KEY belum diisi di .env.local, mengembalikan mode `preview`
 * agar alur checkout lokal tetap bisa diuji menuju halaman konfirmasi /order/success.
 */
export async function createMidtransSnapTransaction(
  payload: MidtransSnapPayload,
  appUrl: string
): Promise<MidtransSnapResult> {
  const baseUrl = appUrl.replace(/\/+$/, "");
  const fallbackSuccessUrl = `${baseUrl}/order/success?order_id=${encodeURIComponent(
    payload.transaction_details.order_id
  )}`;

  if (!isMidtransConfigured()) {
    return {
      provider: "midtrans",
      mode: "preview",
      snapToken: null,
      referenceId: `MT-PREVIEW-${payload.transaction_details.order_id}`,
      paymentUrl: fallbackSuccessUrl,
    };
  }

  const serverKey = process.env.MIDTRANS_SERVER_KEY!.trim();
  const authHeader = Buffer.from(`${serverKey}:`).toString("base64");

  const response = await fetch(getMidtransSnapEndpoint(), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Basic ${authHeader}`,
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown Midtrans error");
    throw new Error(`Midtrans Snap API error (${response.status}): ${errorText}`);
  }

  const data = (await response.json()) as {
    token?: string;
    redirect_url?: string;
  };

  if (!data.redirect_url || !data.token) {
    throw new Error("Midtrans Snap API tidak mengembalikan token atau redirect_url.");
  }

  return {
    provider: "midtrans",
    mode: "snap",
    snapToken: data.token,
    referenceId: data.token,
    paymentUrl: data.redirect_url,
    rawResponse: data,
  };
}

/**
 * Verifikasi keaslian HTTP Notification webhook Midtrans.
 * Formula resmi Midtrans:
 *   SHA512(order_id + status_code + gross_amount + ServerKey) === signature_key
 */
export function verifyMidtransWebhookSignature(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string | undefined | null;
}): boolean {
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();

  if (!serverKey || serverKey.includes("your-midtrans")) {
    return process.env.NODE_ENV !== "production";
  }

  if (!params.signatureKey) {
    return false;
  }

  const expectedSignature = crypto
    .createHash("sha512")
    .update(`${params.orderId}${params.statusCode}${params.grossAmount}${serverKey}`)
    .digest("hex");

  const expectedBuf = Buffer.from(expectedSignature, "utf8");
  const actualBuf = Buffer.from(params.signatureKey.trim().toLowerCase(), "utf8");

  return (
    expectedBuf.length === actualBuf.length &&
    crypto.timingSafeEqual(expectedBuf, actualBuf)
  );
}

/**
 * Normalisasi status transaksi Midtrans ke enum `payment_status` Supabase.
 */
export function normalizeMidtransPaymentStatus(
  transactionStatus: string | undefined | null,
  fraudStatus?: string | undefined | null
): PaymentStatus | null {
  if (!transactionStatus) return null;
  const tx = transactionStatus.trim().toLowerCase();
  const fraud = fraudStatus?.trim().toLowerCase();

  if (tx === "capture") {
    if (fraud === "challenge") return "pending_payment";
    if (fraud === "deny") return "failed";
    return "paid";
  }

  if (tx === "settlement") {
    return "paid";
  }

  if (tx === "pending") {
    return "pending_payment";
  }

  if (tx === "expire") {
    return "expired";
  }

  if (["deny", "cancel", "failure", "refund", "partial_refund", "chargeback"].includes(tx)) {
    return "failed";
  }

  return null;
}

export interface MidtransTransactionStatusResult {
  paymentStatus: PaymentStatus | null;
  transactionStatus: string;
  transactionId: string | null;
  paidAt: string | null;
}

/**
 * Mengambil status transaksi terbaru langsung dari Midtrans Core Status API
 * (`GET /v2/{order_id}/status`) menggunakan MIDTRANS_SERVER_KEY.
 * Mengembalikan null bila transaksi belum dibuat di Midtrans (404) atau key belum aktif.
 */
export async function getMidtransTransactionStatus(
  orderCode: string
): Promise<MidtransTransactionStatusResult | null> {
  if (!isMidtransConfigured()) {
    return null;
  }

  const serverKey = process.env.MIDTRANS_SERVER_KEY!.trim();
  const authHeader = Buffer.from(`${serverKey}:`).toString("base64");
  const url = `${getMidtransCoreApiBaseUrl()}/${encodeURIComponent(orderCode)}/status`;

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Basic ${authHeader}`,
      },
      cache: "no-store",
    });

    if (response.status === 404) {
      return null;
    }

    const data = (await response.json()) as MidtransWebhookPayload & {
      status_code?: string;
    };

    if (!response.ok || data.status_code === "404" || !data.transaction_status) {
      return null;
    }

    const paymentStatus = normalizeMidtransPaymentStatus(
      data.transaction_status,
      data.fraud_status
    );

    return {
      paymentStatus,
      transactionStatus: data.transaction_status,
      transactionId: data.transaction_id || null,
      paidAt: data.settlement_time || data.transaction_time || null,
    };
  } catch (error) {
    console.error("[Midtrans Status API] Failed to fetch status:", error);
    return null;
  }
}
