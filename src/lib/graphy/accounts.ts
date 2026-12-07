import { resolveWebsiteCategoryId } from "@/lib/api/website-category";
import { withSsoToken } from "@/lib/auth/sso";

/**
 * Fallback Graphy storefront origins when SSO launch does not return a host.
 * Prefer `POST /api/graphy/sso/launch` → `graphy.ssoUrl` for the live account.
 * Keep in sync with Multi Account Postman (MBA=1, CLAT=3, IPMAT=4, SSC=5).
 */
export const GRAPHY_ACCOUNT_ORIGINS: Readonly<Record<number, string>> = {
  1: "https://rodha.graphy.com",
  3: "https://clat.rodha.co.in",
  4: "https://ipmat.rodha.co.in",
  5: "https://ssc.rodha.co.in",
};

const DEFAULT_DASHBOARD_PATH = "/t/u/activeCourses";

const KNOWN_GRAPHY_HOSTS = new Set(
  Object.values(GRAPHY_ACCOUNT_ORIGINS)
    .map((origin) => {
      try {
        return new URL(origin).hostname.toLowerCase();
      } catch {
        return "";
      }
    })
    .filter(Boolean)
);

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

/** Origin extracted from a launch/SSO URL (preferred over static map). */
export function originFromGraphySsoUrl(
  ssoUrl?: string | null
): string | null {
  const trimmed = ssoUrl?.trim();
  if (!trimmed) return null;
  try {
    return stripTrailingSlash(new URL(trimmed).origin);
  } catch {
    return null;
  }
}

/** Origin for the selected exam vertical's Graphy account (static fallback). */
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
 * Live Classroom / dashboard path for a Graphy account.
 * Prefer launching via SSO API; this builds a fallback URL only.
 */
export function getGraphyDashboardUrl(
  websiteCategoryId?: number | string | null,
  ssoUrl?: string | null
): string {
  const origin =
    originFromGraphySsoUrl(ssoUrl) ||
    stripTrailingSlash(getGraphyOrigin(websiteCategoryId));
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

/** Landing path to send to SSO launch for a take / content URL. */
export function graphyLandingPathFromUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "/";
  try {
    const parsed = new URL(trimmed);
    return `${parsed.pathname}${parsed.search}${parsed.hash}` || "/";
  } catch {
    return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  }
}

/**
 * Rewrites a Graphy take / landing URL onto the selected account host.
 * Prefer the host from `ssoUrl` (launch API); fall back to static map.
 */
export function rewriteGraphyUrlForCategory(
  url: string,
  websiteCategoryId?: number | string | null,
  ssoUrl?: string | null
): string {
  const trimmed = url.trim();
  if (!trimmed) return trimmed;

  const origin = stripTrailingSlash(
    originFromGraphySsoUrl(ssoUrl) || getGraphyOrigin(websiteCategoryId)
  );

  try {
    const parsed = new URL(trimmed);
    if (
      !isKnownGraphyHost(parsed.hostname) &&
      parsed.hostname.toLowerCase() !== new URL(origin).hostname.toLowerCase()
    ) {
      // Already on a non-Graphy host — leave alone.
      return trimmed;
    }
    return `${origin}${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    if (trimmed.startsWith("/")) {
      return `${origin}${trimmed}`;
    }
    return trimmed;
  }
}

/** BFF GET path for token-only SSO (fallback). */
export function graphySsoApiPath(
  websiteCategoryId?: number | string | null
): string {
  const id = resolveWebsiteCategoryId(websiteCategoryId);
  return `/api/graphy/sso?websiteCategoryId=${encodeURIComponent(String(id))}`;
}

/** BFF path for preferred multi-account launch. */
export function graphySsoLaunchApiPath(): string {
  return "/api/graphy/sso/launch";
}

export const GRAPHY_DASHBOARD_LANDING_PATH = DEFAULT_DASHBOARD_PATH;

/**
 * Category-aware Graphy launch URL for an existing take URL.
 * Prefer host from launch `ssoUrl`, then append token if needed.
 */
export function buildGraphyOpenUrl(options: {
  targetUrl: string;
  ssoToken?: string | null;
  ssoUrl?: string | null;
  websiteCategoryId?: number | string | null;
}): string {
  // Launch API may already return the exact landing with token.
  const launched = options.ssoUrl?.trim();
  if (launched && !options.targetUrl.trim()) return launched;

  const rewritten = rewriteGraphyUrlForCategory(
    options.targetUrl,
    options.websiteCategoryId,
    options.ssoUrl
  );
  return withSsoToken(rewritten, options.ssoToken);
}

/**
 * Live Classroom href.
 * Prefer launch API `ssoUrl` as-is; otherwise build dashboard + token.
 */
export function buildGraphyLiveClassroomUrl(options: {
  websiteCategoryId?: number | string | null;
  ssoToken?: string | null;
  ssoUrl?: string | null;
}): string {
  const launched = options.ssoUrl?.trim();
  if (launched) return launched;

  const categoryId = resolveWebsiteCategoryId(options.websiteCategoryId);
  const dashboard = getGraphyDashboardUrl(categoryId);
  return withSsoToken(dashboard, options.ssoToken);
}
