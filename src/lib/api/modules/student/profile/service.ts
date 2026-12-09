import { apiGet, apiPatch, apiPost } from "@/lib/api/client";
import {
  getApiBaseUrl,
  getApiKey,
  getApiSource,
} from "@/lib/api/env";
import { ApiError, type ApiEnvelope } from "@/lib/api/types";
import type { StudentProfileDetailApi } from "@/lib/api/modules/student/registration/types";
import { resolveWebsiteCategoryId } from "@/lib/api/website-category";
import { preferredWebsiteCategoryHeaders } from "@/lib/api/website-category.server";
import { getPreferredWebsiteCategoryId } from "@/lib/api/website-category-preference.server";
import { mapStudentProfileDetail } from "./mapper";
import type { StudentProfileViewModel } from "./types";

export type { StudentProfileViewModel } from "./types";

export async function getStudentProfile(
  accessToken: string,
  websiteCategoryId?: number | string | null
): Promise<StudentProfileViewModel | null> {
  try {
    const data = await apiGet<StudentProfileDetailApi>(
      "api/website/student/profile",
      {
        accessToken,
        cache: "no-store",
        headers: await preferredWebsiteCategoryHeaders(websiteCategoryId),
      }
    );
    return mapStudentProfileDetail(data ?? {});
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.warn("[getStudentProfile]", error);
    }
    return null;
  }
}

export async function updateStudentPassword(
  accessToken: string,
  currentPassword: string,
  newPassword: string,
  websiteCategoryId?: number | string | null
): Promise<void> {
  await apiPatch(
    "api/website/student/password",
    {
      currentPassword,
      newPassword,
    },
    { accessToken, headers: await preferredWebsiteCategoryHeaders(websiteCategoryId) }
  );
}

export async function updateProfilePicture(
  accessToken: string,
  file: Blob,
  fileName: string
): Promise<unknown> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new ApiError("NEXT_PUBLIC_API_BASE_URL is not configured", 0);
  }

  const form = new FormData();
  form.append("profilePicture", file, fileName);

  const headers: HeadersInit = {
    Accept: "application/json",
    "x-source": getApiSource(),
    Authorization: `Bearer ${accessToken}`,
  };
  const apiKey = getApiKey();
  if (apiKey) headers["x-api-key"] = apiKey;

  const response = await fetch(`${baseUrl}api/auth/me/profile-picture`, {
    method: "PATCH",
    headers,
    body: form,
    cache: "no-store",
  });

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new ApiError("Invalid JSON from profile-picture", response.status);
  }

  if (!response.ok) {
    const message =
      typeof body === "object" &&
      body !== null &&
      "message" in body &&
      typeof (body as { message: unknown }).message === "string"
        ? (body as { message: string }).message
        : `Request failed: ${response.status}`;
    throw new ApiError(message, response.status, body);
  }

  const envelope = body as ApiEnvelope<unknown>;
  if (!envelope || envelope.success !== true) {
    throw new ApiError(
      envelope?.message || "Profile picture update failed",
      response.status,
      body
    );
  }

  return envelope.data;
}

export type GraphySsoPayload = {
  ssoToken: string;
  ssoUrl: string;
  graphyLearnerId: string;
};

function mapGraphySso(graphy: {
  ssoToken?: string;
  ssoUrl?: string;
  graphyLearnerId?: string;
} | null | undefined): GraphySsoPayload | null {
  if (!graphy) return null;
  return {
    ssoToken: graphy.ssoToken?.trim() || "",
    ssoUrl: graphy.ssoUrl?.trim() || "",
    graphyLearnerId: graphy.graphyLearnerId?.trim() || "",
  };
}

async function resolveGraphyCategoryId(
  websiteCategoryId?: number | string | null
): Promise<number> {
  if (websiteCategoryId != null && String(websiteCategoryId).trim() !== "") {
    return resolveWebsiteCategoryId(websiteCategoryId);
  }
  return getPreferredWebsiteCategoryId();
}

export async function getGraphySso(
  accessToken: string,
  websiteCategoryId?: number | string | null
): Promise<GraphySsoPayload | null> {
  const categoryId = await resolveGraphyCategoryId(websiteCategoryId);
  const data = await apiGet<{
    graphy?: {
      ssoToken?: string;
      ssoUrl?: string;
      graphyLearnerId?: string;
    };
  }>(
    `api/graphy/sso?format=json&websiteCategoryId=${encodeURIComponent(String(categoryId))}`,
    {
      accessToken,
      cache: "no-store",
    }
  );

  return mapGraphySso(data.graphy);
}

/**
 * Preferred multi-account launch: backend returns the correct Graphy host
 * for `websiteCategoryId` in `graphy.ssoUrl`.
 * `POST api/graphy/sso/launch`
 */
export async function launchGraphySso(
  accessToken: string,
  options: {
    websiteCategoryId?: number | string | null;
    landingPath?: string | null;
  } = {}
): Promise<GraphySsoPayload | null> {
  const categoryId = await resolveGraphyCategoryId(options.websiteCategoryId);
  const landingPath = options.landingPath?.trim() || "/";
  const data = await apiPost<
    {
      graphy?: {
        ssoToken?: string;
        ssoUrl?: string;
        graphyLearnerId?: string;
      };
    },
    { websiteCategoryId: number; landingPath: string }
  >(
    "api/graphy/sso/launch",
    { websiteCategoryId: categoryId, landingPath },
    { accessToken }
  );

  return mapGraphySso(data?.graphy);
}
