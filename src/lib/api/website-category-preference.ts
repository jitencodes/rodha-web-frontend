/**
 * Selected exam vertical for student APIs + Graphy SSO.
 * Shared by website Header and AccountHeader via cookie + jotai.
 */

import { cookies } from "next/headers";

export const WEBSITE_CATEGORY_COOKIE = "rodha_website_category_id";

const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const FALLBACK_ID = 1;

function parseCategoryId(value: unknown): number {
  const parsed =
    typeof value === "number" ? value : Number.parseInt(String(value ?? ""), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : FALLBACK_ID;
}

function cookieMatch(raw: string): string | undefined {
  const match = raw.match(
    new RegExp(`(?:^|;\\s*)${WEBSITE_CATEGORY_COOKIE}=([^;]*)`)
  );
  return match?.[1] ? decodeURIComponent(match[1]) : undefined;
}

/** Client: read preferred category id from `document.cookie`. */
export function readPreferredWebsiteCategoryIdClient(): number {
  if (typeof document === "undefined") return FALLBACK_ID;
  return parseCategoryId(cookieMatch(document.cookie));
}

/** Client: persist preferred category (readable by SSR on next request). */
export function writePreferredWebsiteCategoryIdClient(categoryId: number): void {
  if (typeof document === "undefined") return;
  const id = parseCategoryId(categoryId);
  const secure =
    typeof window !== "undefined" && window.location.protocol === "https:"
      ? "; Secure"
      : "";
  document.cookie = `${WEBSITE_CATEGORY_COOKIE}=${id}; Path=/; Max-Age=${COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
}

/** Server: preferred category from cookie (falls back to MBA = 1). */
export async function getPreferredWebsiteCategoryId(): Promise<number> {
  try {
    const jar = await cookies();
    return parseCategoryId(jar.get(WEBSITE_CATEGORY_COOKIE)?.value);
  } catch {
    return FALLBACK_ID;
  }
}
