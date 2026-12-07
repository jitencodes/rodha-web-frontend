"use client";

import {
  fetchAuthed,
  isUnauthorizedStatus,
} from "@/lib/auth/session-expired";
import {
  buildGraphyLiveClassroomUrl,
  buildGraphyOpenUrl,
  GRAPHY_DASHBOARD_LANDING_PATH,
  graphyLandingPathFromUrl,
  graphySsoApiPath,
  graphySsoLaunchApiPath,
} from "@/lib/graphy/accounts";

type GraphySsoBody = {
  ok: boolean;
  graphy?: { ssoToken?: string; ssoUrl?: string };
};

async function postLaunch(
  websiteCategoryId: number | string,
  landingPath: string
): Promise<{ data: GraphySsoBody | null; status: number }> {
  const res = await fetchAuthed(graphySsoLaunchApiPath(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      websiteCategoryId,
      landingPath,
    }),
  });
  const data = (await res.json().catch(() => null)) as GraphySsoBody | null;
  return { data: res.ok && data?.ok ? data : null, status: res.status };
}

async function getSsoFallback(
  websiteCategoryId: number | string
): Promise<{ data: GraphySsoBody | null; status: number }> {
  const res = await fetchAuthed(graphySsoApiPath(websiteCategoryId));
  const data = (await res.json().catch(() => null)) as GraphySsoBody | null;
  return { data: res.ok && data?.ok ? data : null, status: res.status };
}

/** Prefetch launch SSO for rewriting many takeUrls on a listing page. */
export async function fetchGraphySsoForCategory(
  websiteCategoryId: number | string,
  landingPath: string = "/"
): Promise<{ ssoToken: string; ssoUrl: string }> {
  const launched = await postLaunch(websiteCategoryId, landingPath);
  if (launched.data?.graphy) {
    return {
      ssoToken: launched.data.graphy.ssoToken || "",
      ssoUrl: launched.data.graphy.ssoUrl || "",
    };
  }
  const fallback = await getSsoFallback(websiteCategoryId);
  return {
    ssoToken: fallback.data?.graphy?.ssoToken || "",
    ssoUrl: fallback.data?.graphy?.ssoUrl || "",
  };
}

/**
 * Open Live Classroom for the selected exam via SSO launch
 * (`POST api/graphy/sso/launch`). Falls back to GET SSO + static host.
 */
export async function openGraphyLiveClassroom(
  websiteCategoryId: number | string
): Promise<{ href: string | null; unauthorized: boolean }> {
  const launched = await postLaunch(
    websiteCategoryId,
    GRAPHY_DASHBOARD_LANDING_PATH
  );
  if (isUnauthorizedStatus(launched.status)) {
    return { href: null, unauthorized: true };
  }
  if (launched.data?.graphy?.ssoUrl) {
    return {
      href: buildGraphyLiveClassroomUrl({
        websiteCategoryId,
        ssoToken: launched.data.graphy.ssoToken,
        ssoUrl: launched.data.graphy.ssoUrl,
      }),
      unauthorized: false,
    };
  }

  const fallback = await getSsoFallback(websiteCategoryId);
  if (isUnauthorizedStatus(fallback.status)) {
    return { href: null, unauthorized: true };
  }
  return {
    href: buildGraphyLiveClassroomUrl({
      websiteCategoryId,
      ssoToken: fallback.data?.graphy?.ssoToken,
      ssoUrl: fallback.data?.graphy?.ssoUrl,
    }),
    unauthorized: false,
  };
}

/**
 * Open a course/content take URL via SSO launch for the selected category.
 * Uses the take URL path as `landingPath` so the backend returns the right host.
 */
export async function openGraphyTakeUrl(
  takeUrl: string,
  websiteCategoryId: number | string
): Promise<string> {
  const landingPath = graphyLandingPathFromUrl(takeUrl);
  try {
    const launched = await postLaunch(websiteCategoryId, landingPath);
    if (launched.data?.graphy?.ssoUrl) {
      return buildGraphyOpenUrl({
        targetUrl: takeUrl,
        ssoToken: launched.data.graphy.ssoToken,
        ssoUrl: launched.data.graphy.ssoUrl,
        websiteCategoryId,
      });
    }

    const fallback = await getSsoFallback(websiteCategoryId);
    return buildGraphyOpenUrl({
      targetUrl: takeUrl,
      ssoToken: fallback.data?.graphy?.ssoToken,
      ssoUrl: fallback.data?.graphy?.ssoUrl,
      websiteCategoryId,
    });
  } catch {
    return buildGraphyOpenUrl({
      targetUrl: takeUrl,
      websiteCategoryId,
    });
  }
}
