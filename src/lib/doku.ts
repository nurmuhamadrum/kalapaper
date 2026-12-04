import crypto from "crypto";
import type { PaymentStatus } from "@/types/database";

export interface DokuLineItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
}

export interface DokuCheckoutPayload {
  order: {
    amount: number;
    invoice_number: string;
    currency: "IDR";
    callback_url?: string;
    callback_url_cancel?: string;
    auto_redirect?: boolean;
    line_items: DokuLineItem[];
  };
  payment: {
    payment_due_date: number;
  };
  customer: {
    id: string;
    name: string;
    email: string;
    phone: string;
    address: string;
    country: "ID";
  };
}

export class DokuApiError extends Error {
  status: number;
  dokuMessage: string;

  constructor(status: number, dokuMessage: string) {
    super(`DOKU Checkout API error (${status}): ${dokuMessage}`);
    this.name = "DokuApiError";
    this.status = status;
    this.dokuMessage = dokuMessage;
  }
}

export interface DokuCheckoutResult {
  provider: "doku";
  mode: "checkout" | "preview";
  referenceId: string;
  paymentUrl: string;
}

export interface DokuWebhookPayload {
  service?: {
    id?: string;
    name?: string;
  };
  acquirer?: {
    id?: string;
    name?: string;
  };
  channel?: {
    id?: string;
  };
  order?: {
    invoice_number?: string;
    amount?: number | string;
  };
  transaction?: {
    status?: string;
    date?: string;
    original_request_id?: string;
  };
}

function getDokuApiBaseUrl(): string {
  const isProd = process.env.DOKU_IS_PRODUCTION === "true";
  return isProd ? "https://api.doku.com" : "https://api-sandbox.doku.com";
}

function getDokuCredentials(): { clientId: string; secretKey: string } | null {
  const clientId = process.env.DOKU_CLIENT_ID?.trim() ?? "";
  const secretKey = process.env.DOKU_SECRET_KEY?.trim() ?? "";
  if (
    !clientId ||
    !secretKey ||
    clientId.includes("your-doku") ||
    secretKey.includes("your-doku")
  ) {
    return null;
  }
  return { clientId, secretKey };
}

export function isDokuConfigured(): boolean {
  return getDokuCredentials() !== null;
}

/**
 * Timestamp UTC ISO-8601 tanpa milidetik sesuai spesifikasi DOKU (`YYYY-MM-DDTHH:mm:ssZ`).
 */
function formatDokuTimestamp(date = new Date()): string {
  return date.toISOString().replace(/\.\d{3}Z$/, "Z");
}

function normalizePhoneForDoku(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "628000000000";
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("62")) return digits;
  return `62${digits}`;
}

/**
 * Membersihkan teks agar aman terhadap validasi regex karakter DOKU Checkout.
 */
function sanitizeDokuText(value: string, maxLen: number, fallback = "Pelanggan"): string {
  const cleaned = value
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[^a-zA-Z0-9\s.,-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return (cleaned || fallback).slice(0, maxLen);
}

function isPublicHttpsUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (host === "localhost" || host === "127.0.0.1" || host.endsWith(".local")) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Menghasilkan header Signature resmi DOKU (HMAC-SHA256 Base64).
 * - Untuk POST (dengan rawBody): menyertakan baris `Digest:<Base64(SHA256(rawBody))>`
 * - Untuk GET (tanpa rawBody): tanpa baris `Digest`
 */
export function generateDokuSignature(params: {
  clientId: string;
  requestId: string;
  requestTimestamp: string;
  requestTarget: string;
  secretKey: string;
  rawBody?: string;
}): string {
  const lines = [
    `Client-Id:${params.clientId}`,
    `Request-Id:${params.requestId}`,
    `Request-Timestamp:${params.requestTimestamp}`,
    `Request-Target:${params.requestTarget}`,
  ];

  if (typeof params.rawBody === "string") {
    const digest = crypto
      .createHash("sha256")
      .update(params.rawBody, "utf8")
      .digest("base64");
    lines.push(`Digest:${digest}`);
  }

  const componentString = lines.join("\n");
  const hmacBase64 = crypto
    .createHmac("sha256", params.secretKey)
    .update(componentString, "utf8")
    .digest("base64");

  return `HMACSHA256=${hmacBase64}`;
}

export function buildDokuCheckoutPayload(params: {
  orderCode: string;
  productSlug: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  customerName: string;
  customerEmail: string;
  customerWhatsapp: string;
  shippingAddress: string;
  appUrl: string;
}): DokuCheckoutPayload {
  const cleanUrl = params.appUrl.replace(/\/+$/, "");
  const encodedCode = encodeURIComponent(params.orderCode);
  const canUseCallback = isPublicHttpsUrl(cleanUrl);

  const orderBlock: DokuCheckoutPayload["order"] = {
    amount: Math.round(params.totalAmount),
    invoice_number: params.orderCode,
    currency: "IDR",
    line_items: [
      {
        id: sanitizeDokuText(params.productSlug, 50, "kalapaper-item"),
        name: sanitizeDokuText(params.productName, 64, "Kalapaper Photo Zine"),
        quantity: Math.max(1, Math.round(params.quantity)),
        price: Math.round(params.unitPrice),
      },
    ],
  };

  if (canUseCallback) {
    orderBlock.callback_url = `${cleanUrl}/order/success?order_id=${encodedCode}`;
    orderBlock.callback_url_cancel = `${cleanUrl}/track?code=${encodedCode}`;
    orderBlock.auto_redirect = true;
  }

  return {
    order: orderBlock,
    payment: {
      // Batas waktu pembayaran 24 jam (1440 menit)
      payment_due_date: 1440,
    },
    customer: {
      id: params.orderCode.slice(0, 64),
      name: sanitizeDokuText(params.customerName, 100, "Pelanggan Kalapaper"),
      email: params.customerEmail.trim().slice(0, 100),
      phone: normalizePhoneForDoku(params.customerWhatsapp).slice(0, 20),
      address: sanitizeDokuText(params.shippingAddress, 200, "Indonesia"),
      country: "ID",
    },
  };
}

/**
 * Membuat sesi pembayaran DOKU Checkout (`POST /checkout/v1/payment`).
 * Jika DOKU_CLIENT_ID / DOKU_SECRET_KEY belum diisi, mengembalikan mode `preview`
 * agar pengembangan lokal tetap berjalan tanpa error.
 */
export async function createDokuCheckoutSession(
  payload: DokuCheckoutPayload,
  appUrl: string
): Promise<DokuCheckoutResult> {
  const cleanUrl = appUrl.replace(/\/+$/, "");
  const fallbackSuccessUrl = `${cleanUrl}/order/success?order_id=${encodeURIComponent(
    payload.order.invoice_number
  )}&mode=preview`;

  const creds = getDokuCredentials();
  if (!creds) {
    return {
      provider: "doku",
      mode: "preview",
      referenceId: `PREVIEW-${payload.order.invoice_number}`,
      paymentUrl: fallbackSuccessUrl,
    };
  }

  const requestTarget = "/checkout/v1/payment";
  const requestId = crypto.randomUUID();
  const requestTimestamp = formatDokuTimestamp();
  const rawBody = JSON.stringify(payload);
  const signature = generateDokuSignature({
    clientId: creds.clientId,
    requestId,
    requestTimestamp,
    requestTarget,
    secretKey: creds.secretKey,
    rawBody,
  });

  const response = await fetch(`${getDokuApiBaseUrl()}${requestTarget}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Client-Id": creds.clientId,
      "Request-Id": requestId,
      "Request-Timestamp": requestTimestamp,
      Signature: signature,
    },
    body: rawBody,
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown DOKU error");
    let parsedMessage = errorText;
    try {
      const parsed = JSON.parse(errorText) as {
        error?: { message?: string; code?: string };
        message?: string | string[];
      };
      if (parsed.error?.message) {
        parsedMessage = parsed.error.code
          ? `${parsed.error.code}: ${parsed.error.message}`
          : parsed.error.message;
      } else if (Array.isArray(parsed.message)) {
        parsedMessage = parsed.message.join("; ");
      } else if (typeof parsed.message === "string") {
        parsedMessage = parsed.message;
      }
    } catch {
      // gunakan errorText mentah bila bukan JSON
    }
    throw new DokuApiError(response.status, parsedMessage.slice(0, 240));
  }

  const data = (await response.json()) as {
    response?: {
      payment?: {
        token_id?: string;
        url?: string;
      };
    };
  };

  const paymentUrl = data.response?.payment?.url;
  const tokenId = data.response?.payment?.token_id;

  if (!paymentUrl) {
    throw new Error("DOKU Checkout API tidak mengembalikan URL pembayaran.");
  }

  return {
    provider: "doku",
    mode: "checkout",
    referenceId: tokenId || requestId,
    paymentUrl,
  };
}

/**
 * Verifikasi keaslian HTTP Notification webhook DOKU (HMAC-SHA256).
 */
export function verifyDokuWebhookSignature(params: {
  clientId: string;
  requestId: string;
  requestTimestamp: string;
  requestTarget: string;
  rawBody: string;
  incomingSignature: string;
}): boolean {
  const creds = getDokuCredentials();
  if (!creds) return false;
  if (!params.clientId || !params.requestId || !params.requestTimestamp || !params.incomingSignature) {
    return false;
  }

  // Pastikan Client-Id cocok dengan akun DOKU milik kita
  if (params.clientId.trim() !== creds.clientId) {
    return false;
  }

  const expected = generateDokuSignature({
    clientId: params.clientId.trim(),
    requestId: params.requestId.trim(),
    requestTimestamp: params.requestTimestamp.trim(),
    requestTarget: params.requestTarget,
    secretKey: creds.secretKey,
    rawBody: params.rawBody,
  });

  try {
    const expectedBuf = Buffer.from(expected, "utf8");
    const providedBuf = Buffer.from(params.incomingSignature.trim(), "utf8");
    if (expectedBuf.length !== providedBuf.length) {
      return false;
    }
    return crypto.timingSafeEqual(expectedBuf, providedBuf);
  } catch {
    return false;
  }
}

/**
 * Normalisasi status transaksi DOKU ke enum `payment_status` Supabase.
 */
export function normalizeDokuPaymentStatus(
  transactionStatus?: string | null
): PaymentStatus {
  const st = (transactionStatus ?? "").trim().toUpperCase();
  if (st === "SUCCESS") return "paid";
  if (st === "EXPIRED") return "expired";
  if (st === "FAILED" || st === "CANCELLED" || st === "CANCELED") return "failed";
  return "pending_payment";
}

export interface DokuOrderStatusResult {
  paymentStatus: PaymentStatus;
  rawStatus: string;
  referenceId: string | null;
  paidAt: string | null;
}

/**
 * Mengambil status transaksi terbaru langsung dari DOKU Check Status API
 * (`GET /orders/v1/status/{invoice_number}`).
 */
export async function getDokuOrderStatus(
  orderCode: string
): Promise<DokuOrderStatusResult | null> {
  const creds = getDokuCredentials();
  if (!creds) return null;

  const requestTarget = `/orders/v1/status/${encodeURIComponent(orderCode)}`;
  const requestId = crypto.randomUUID();
  const requestTimestamp = formatDokuTimestamp();
  const signature = generateDokuSignature({
    clientId: creds.clientId,
    requestId,
    requestTimestamp,
    requestTarget,
    secretKey: creds.secretKey,
  });

  try {
    const response = await fetch(`${getDokuApiBaseUrl()}${requestTarget}`, {
      method: "GET",
      headers: {
        "Client-Id": creds.clientId,
        "Request-Id": requestId,
        "Request-Timestamp": requestTimestamp,
        Signature: signature,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as {
      transaction?: {
        status?: string;
        date?: string;
        original_request_id?: string;
      };
    };

    const rawStatus = data.transaction?.status ?? "";
    if (!rawStatus) return null;

    const paymentStatus = normalizeDokuPaymentStatus(rawStatus);
    return {
      paymentStatus,
      rawStatus,
      referenceId: data.transaction?.original_request_id ?? null,
      paidAt:
        paymentStatus === "paid"
          ? data.transaction?.date || new Date().toISOString()
          : null,
    };
  } catch (error) {
    console.error("[DOKU Status API] Failed to fetch status:", error);
    return null;
  }
}
