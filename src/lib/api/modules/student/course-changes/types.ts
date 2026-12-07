/**
 * Student course changes: `Rodha_Course_Changes_FE` Postman plus the listing
 * additions in `docs/API_CHANGES_COURSE_CHANGE_LISTING.md` (marked "requested").
 */

import type { ContinueWatchingItem } from "@/lib/account/types";

export type CourseChangeStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED"
  | "FAILED";

/**
 * Why the student can't submit right now. Reaching the direct-change limit no
 * longer blocks: it switches `mode` to REQUEST (`MAX_REACHED` was removed and
 * `PENDING_EXISTS` became `ACTIVE_REQUEST_EXISTS`).
 */
export type CourseChangeBlockedReason =
  | "DISABLED"
  | "ACTIVE_REQUEST_EXISTS"
  | "COOLDOWN";

/** DIRECT: submitting swaps the course now. REQUEST: it goes to the admin. */
export type CourseChangeMode = "DIRECT" | "REQUEST";

export interface CourseChangePackageApi {
  id?: number;
  title?: string | null;
}

export interface CourseChangeCourseApi {
  id?: number;
  title?: string | null;
  slug?: string | null;
  graphyProductId?: string | null;
  bannerImageUrl?: string | null;
  isActive?: boolean;
  /** Requested. */
  language?: string | null;
}

export interface CourseChangePaginationApi {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
}

/** Requested: paginated options of one course (`fromCourseId`). */
export interface CourseChangeOptionsApi {
  package?: CourseChangePackageApi | null;
  course?: CourseChangeCourseApi | null;
  items?: CourseChangeCourseApi[];
  pagination?: CourseChangePaginationApi | null;
  filters?: {
    packages?: CourseChangePackageApi[] | null;
    languages?: string[] | null;
  } | null;
}

export interface CourseChangeEligibilityApi {
  enabled?: boolean;
  canRequest?: boolean;
  mode?: CourseChangeMode | string | null;
  blockedReason?: CourseChangeBlockedReason | string | null;
  blockedMessage?: string | null;
  nextAllowedAt?: string | null;
  used?: number;
  max?: number;
  remaining?: number;
  cooldownDays?: number;
  pendingRequestId?: number | null;
  packages?: Array<{
    package?: CourseChangePackageApi | null;
    courses?: Array<{
      course?: CourseChangeCourseApi | null;
      options?: CourseChangeCourseApi[] | null;
    }> | null;
  }> | null;
  /** Requested. */
  options?: CourseChangeOptionsApi | null;
}

export interface CourseChangeRequestApi {
  id?: number;
  status?: CourseChangeStatus | string;
  reason?: string | null;
  adminRemark?: string | null;
  package?: CourseChangePackageApi | null;
  fromCourse?: CourseChangeCourseApi | null;
  toCourse?: CourseChangeCourseApi | null;
  reviewedAt?: string | null;
  cancelledAt?: string | null;
  createdAt?: string | null;
  /** true: the student changed it directly; false: admin-reviewed request. */
  isAutoApproved?: boolean | null;
}

export interface CourseChangeRequestsApi {
  items?: CourseChangeRequestApi[];
  /** Requested. */
  pagination?: CourseChangePaginationApi | null;
}

export interface CourseChangeSubmitBody {
  packageId: number;
  fromCourseId: number;
  toCourseId: number;
  reason?: string;
}

export interface CourseChangeOptionsQuery {
  courseId: number;
  packageId?: number | null;
  search?: string;
  language?: string;
  /** Empty = the order set by the admin. */
  sort?: "" | "title_asc" | "title_desc";
  page?: number;
  limit?: number;
}

export interface CourseChangeRequestsQuery {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface CourseChangeSummary {
  enabled: boolean;
  canRequest: boolean;
  mode: CourseChangeMode;
  /** Changes made so far. */
  used: number;
  blockedReason: CourseChangeBlockedReason | null;
  blockedMessage: string;
  /** "20 Dec 2026" while in cooldown. */
  nextAllowedLabel: string;
  /** Direct changes allowed (0 = every change needs approval). */
  max: number;
  /** Direct changes left. */
  remaining: number;
  pendingRequestId: number | null;
}

/**
 * Submit outcome:
 * - changed:    APPROVED + isAutoApproved, the course is already swapped
 * - processing: PENDING + isAutoApproved, direct change failed on Graphy, admin follows up
 * - requested:  PENDING, sent to the admin for review
 */
export type CourseChangeSubmitOutcome = "changed" | "processing" | "requested";

export interface CourseChangeFilterOption {
  value: string;
  label: string;
}

export interface CourseChangeOptionsViewModel {
  summary: CourseChangeSummary;
  /** The open request is for this course (not another course of the student). */
  pendingForCourse: boolean;
  /** The course has at least one option in some package. */
  changeable: boolean;
  /** Package the request is for. */
  packageId: number | null;
  packageTitle: string;
  packageOptions: CourseChangeFilterOption[];
  languageOptions: CourseChangeFilterOption[];
  items: ContinueWatchingItem[];
  page: number;
  total: number;
  totalPages: number;
}

export interface CourseChangeRequestViewModel {
  id: number;
  status: Exclude<CourseChangeStatus, "FAILED">;
  statusLabel: string;
  reason: string;
  adminRemark: string;
  packageTitle: string;
  fromTitle: string;
  fromImageUrl: string;
  fromCourseId: number | null;
  toTitle: string;
  toImageUrl: string;
  requestedLabel: string;
  /** Review / cancellation date, when there is one. */
  closedLabel: string;
  canCancel: boolean;
  /** Changed directly by the student (no admin review). */
  isAutoApproved: boolean;
}
