import type {
  NotificationItemApi,
  NotificationListDataApi,
  NotificationListViewModel,
  NotificationViewModel,
} from "./types";

function mapItem(item: NotificationItemApi | null | undefined): NotificationViewModel | null {
  const id =
    typeof item?.notification_id === "number" && Number.isFinite(item.notification_id)
      ? item.notification_id
      : null;
  if (id == null || id <= 0) return null;

  return {
    id,
    title: item?.title?.trim() || "Notification",
    description: item?.description?.trim() || "",
    createdAt: item?.time_stamp?.trim() || "",
    seen: Boolean(item?.seen),
    acknowledged: Boolean(item?.acknowledged),
  };
}

export function mapNotificationList(
  data: NotificationListDataApi | null | undefined
): NotificationListViewModel {
  const items = (data?.items ?? [])
    .map(mapItem)
    .filter((item): item is NotificationViewModel => item != null);

  const page = data?.pagination?.page ?? 1;
  const limit = data?.pagination?.limit ?? 20;
  const total = data?.pagination?.total ?? items.length;
  const totalPages = data?.pagination?.totalPages ?? 1;

  return {
    items,
    page: Number.isFinite(page) && page > 0 ? page : 1,
    limit: Number.isFinite(limit) && limit > 0 ? limit : 20,
    total: Number.isFinite(total) && total >= 0 ? total : items.length,
    totalPages: Number.isFinite(totalPages) && totalPages > 0 ? totalPages : 1,
  };
}
