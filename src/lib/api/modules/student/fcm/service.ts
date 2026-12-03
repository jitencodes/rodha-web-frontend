import {
  registerFcmToken,
  unregisterFcmToken,
} from "@/lib/api/modules/notifications/service";
import { ApiError } from "@/lib/api/types";

export type RegisterFcmTokenInput = {
  token: string;
  platform?: "web" | "ios" | "android";
};

/**
 * Register / refresh the browser FCM token (`POST api/notifications/fcm/register`).
 * Soft-fails 404/501 so older environments without the route still boot.
 */
export async function registerStudentFcmToken(
  accessToken: string,
  input: RegisterFcmTokenInput
): Promise<{ ok: true } | { ok: false; pending: true }> {
  try {
    await registerFcmToken(accessToken, {
      token: input.token,
      platform: input.platform ?? "web",
    });
    return { ok: true };
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 501)) {
      return { ok: false, pending: true };
    }
    throw error;
  }
}

export async function unregisterStudentFcmToken(
  accessToken: string,
  token: string
): Promise<{ ok: true } | { ok: false; pending: true }> {
  try {
    await unregisterFcmToken(accessToken, token);
    return { ok: true };
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 501)) {
      return { ok: false, pending: true };
    }
    throw error;
  }
}
