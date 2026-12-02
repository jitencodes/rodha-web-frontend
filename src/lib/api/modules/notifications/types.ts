export type FcmPlatform = "web" | "ios" | "android";

export interface NotificationItemApi {
  notification_id?: number;
  title?: string | null;
  description?: string | null;
  time_stamp?: string | null;
  seen?: boolean;
  acknowledged?: boolean;
}

export interface NotificationListDataApi {
  items?: NotificationItemApi[] | null;
  pagination?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  } | null;
}

export type NotificationViewModel = {
  id: number;
  title: string;
  description: string;
  createdAt: string;
  seen: boolean;
  acknowledged: boolean;
};

export type NotificationListViewModel = {
  items: NotificationViewModel[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};
