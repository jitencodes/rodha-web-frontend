import { apiGet, apiPost } from "@/lib/api/client";
import { buildApiQuery } from "@/lib/api/query";

import { mapNotificationList } from "./mapper";
import type {
  FcmPlatform,
  NotificationListDataApi,
  NotificationListViewModel,
} from "./types";

const STUDENT_LIST_PATH = "api/notifications/student/list";
const FCM_REGISTER_PATH = "api/notifications/fcm/register";
const FCM_UNREGISTER_PATH = "api/notifications/fcm/unregister";

export async function getStudentNotifications(
  accessToken: string,
  options: { page?: number; limit?: number } = {}
): Promise<NotificationListViewModel> {
  const page = options.page ?? 1;
  const limit = Math.min(options.limit ?? 20, 100);
  const qs = buildApiQuery({ page, limit });
  const data = await apiGet<NotificationListDataApi>(`${STUDENT_LIST_PATH}${qs}`, {
    accessToken,
    cache: "no-store",
  });
  return mapNotificationList(data ?? {});
}

export async function registerFcmToken(
  accessToken: string,
  input: { token: string; platform?: FcmPlatform }
): Promise<{ token: string; platform: string }> {
  const token = input.token.trim();
  const platform = input.platform ?? "web";
  return apiPost<{ token: string; platform: string }, { token: string; platform: FcmPlatform }>(
    FCM_REGISTER_PATH,
    { token, platform },
    { accessToken }
  );
}

export async function unregisterFcmToken(
  accessToken: string,
  token: string
): Promise<{ deleted: boolean }> {
  return apiPost<{ deleted: boolean }, { token: string }>(
    FCM_UNREGISTER_PATH,
    { token: token.trim() },
    { accessToken }
  );
}
