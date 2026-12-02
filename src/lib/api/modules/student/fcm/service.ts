import { apiPost } from "@/lib/api/client";
import { ApiError } from "@/lib/api/types";
import { preferredWebsiteCategoryHeaders } from "@/lib/api/website-category.server";

/**
 * Upstream path once the backend ships FCM token upsert.
 * Until then the BFF soft-fails and keeps the token client-side.
 */
const FCM_TOKEN_PATH = "api/website/student/fcm-token";

export type RegisterFcmTokenInput = {
  token: string;
  platform?: "web";
};

/**
 * Register / refresh the browser FCM token with the student API.
 * Throws ApiError when the upstream rejects; 404 means "not ready yet".
 */
export async function registerStudentFcmToken(
  accessToken: string,
  input: RegisterFcmTokenInput
): Promise<{ ok: true } | { ok: false; pending: true }> {
  try {
    await apiPost(FCM_TOKEN_PATH, {
      token: input.token,
      platform: input.platform ?? "web",
    }, {
      accessToken,
      headers: await preferredWebsiteCategoryHeaders(),
    });
    return { ok: true };
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 501)) {
      return { ok: false, pending: true };
    }
    throw error;
  }
}
