const DEFAULT_PRODUCTION_URL = "https://kalapaper.id";

export function getSiteUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, "");
  }
  return DEFAULT_PRODUCTION_URL;
}
