import { resolveWebsiteCategoryId } from "@/lib/api/website-category";
import { withSsoToken } from "@/lib/auth/sso";

/**
 * Multi-account Graphy storefront origins (MBA=1, CLAT=3, IPMAT=4, SSC=5).
 * Keep in sync with `docs/api-collection/Rodha Graphy — Multi Account.postman_collection`.
 */
export const GRAPHY_ACCOUNT_ORIGINS: Readonly<Record<number, string>> = {
  1: "https://rodha.graphy.com",
  3: "https://clat.rodha.co.in",
  4: "https://ipmat.rodha.co.in",
  5: "https://ssc.rodha.co.in",
};

const DEFAULT_DASHBOARD_PATH = "/t/u/activeCourses";

const KNOWN_GRAPHY_HOSTS = new Set(
  Object.values(GRAPHY_ACCOUNT_ORIGINS).map((origin) => {
    try {
      return new URL(origin).hostname.toLowerCase();
    } catch {
      return "";
    }
  }).filter(Boolean)
);

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

/** Origin for the selected exam vertical's Graphy account. */
export function getGraphyOrigin(
  websiteCategoryId?: number | string | null
): string {
  const id = resolveWebsiteCategoryId(websiteCategoryId);
  return (
    GRAPHY_ACCOUNT_ORIGINS[id] ??
    GRAPHY_ACCOUNT_ORIGINS[1] ??
    "https://rodha.graphy.com"
  );
}

/**
 * Live Classroom / dashboard URL for a Graphy account.
 * Uses the category origin; path comes from `NEXT_PUBLIC_GRAPHY_DASHBOARD_URL`
 * (pathname only) or `/t/u/activeCourses`.
 */
export function getGraphyDashboardUrl(
  websiteCategoryId?: number | string | null
): string {
  const origin = getGraphyOrigin(websiteCategoryId);
  const env = process.env.NEXT_PUBLIC_GRAPHY_DASHBOARD_URL?.trim();
  let path = DEFAULT_DASHBOARD_PATH;

  if (env) {
    try {
      const parsed = new URL(env);
      const combined = `${parsed.pathname}${parsed.search}${parsed.hash}`;
      if (combined && combined !== "/") path = combined;
    } catch {
      if (env.startsWith("/")) path = env;
    }
  }

  return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
}

function isKnownGraphyHost(hostname: string): boolean {
  return KNOWN_GRAPHY_HOSTS.has(hostname.toLowerCase());
}

/**
 * Rewrites a Graphy take / landing URL onto the selected category's account host.
 * Leaves non-Graphy hosts untouched. Relative paths are resolved against the
 * category origin.
 */
export function rewriteGraphyUrlForCategory(
  url: string,
  websiteCategoryId?: number | string | null
): string {
  const trimmed = url.trim();
  if (!trimmed) return trimmed;

  const origin = stripTrailingSlash(getGraphyOrigin(websiteCategoryId));

  try {
    const parsed = new URL(trimmed);
    if (!isKnownGraphyHost(parsed.hostname)) return trimmed;
    return `${origin}${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    if (trimmed.startsWith("/")) {
      return `${origin}${trimmed}`;
    }
    return trimmed;
  }
}

/** BFF path that requests SSO for the given (or preferred) website category. */
export function graphySsoApiPath(
  websiteCategoryId?: number | string | null
): string {
  const id = resolveWebsiteCategoryId(websiteCategoryId);
  return `/api/graphy/sso?websiteCategoryId=${encodeURIComponent(String(id))}`;
}

/**
 * Category-aware Graphy launch URL: rewrite host for the selected account,
 * then append `ssoToken` (preserving `#fragment`).
 */
export function buildGraphyOpenUrl(options: {
  targetUrl: string;
  ssoToken?: string | null;
  websiteCategoryId?: number | string | null;
}): string {
  const rewritten = rewriteGraphyUrlForCategory(
    options.targetUrl,
    options.websiteCategoryId
  );
  return withSsoToken(rewritten, options.ssoToken);
}

/**
 * Live Classroom href for the selected exam.
 * Prefer category dashboard + token; fall back to rewritten API `ssoUrl`.
 */
export function buildGraphyLiveClassroomUrl(options: {
  websiteCategoryId?: number | string | null;
  ssoToken?: string | null;
  ssoUrl?: string | null;
}): string {
  const categoryId = resolveWebsiteCategoryId(options.websiteCategoryId);
  const dashboard = getGraphyDashboardUrl(categoryId);
  const fromToken = withSsoToken(dashboard, options.ssoToken);
  if (fromToken) return fromToken;

  const fallback = options.ssoUrl?.trim();
  if (!fallback) return "";
  return rewriteGraphyUrlForCategory(fallback, categoryId);
}
