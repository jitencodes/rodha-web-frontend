import { isSoftBlockBody, SOFT_BLOCK_STATUS } from "@/lib/api/soft-block";
import { ApiError } from "@/lib/api/types";
import { requestStudentGateCheck } from "@/lib/student-gate";

export const SESSION_EXPIRED_QUERY = "session_expired";

export function isUnauthorizedStatus(status: number): boolean {
  return status === 401 || status === 403;
}

/**
 * Dual-role / RBAC deny while the JWT is still valid (login + `auth/me` work).
 * Must not clear the session — that is a permission gap, not an expired login.
 */
export function isPermissionDeniedBody(body: unknown): boolean {
  if (!body || typeof body !== "object") return false;
  if (isSoftBlockBody(body)) return false;
  const message = (body as { message?: unknown; error?: unknown }).message;
  const error =
    typeof message === "string" && message.trim()
      ? message
      : typeof (body as { error?: unknown }).error === "string"
        ? (body as { error: string }).error
        : "";
  return /do not have access to this resource/i.test(error);
}

export function isUnauthorizedError(error: unknown): boolean {
  if (!(error instanceof ApiError) || !isUnauthorizedStatus(error.status)) {
    return false;
  }
  // Soft-block bodies can still arrive as HTTP 403 from older BFFs — never
  // clear the session for registration / verification gates.
  if (isSoftBlockBody(error.body)) return false;
  // Staff+student dual-role users may get RBAC 403 on student routes while
  // the website JWT remains valid — do not treat that as session expiry.
  if (isPermissionDeniedBody(error.body)) return false;
  return true;
}

/** Client-side: clear cookies then send user to login with toast reason. */
export async function expireSessionClient(returnPath?: string): Promise<void> {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams();
  if (returnPath?.startsWith("/") && !returnPath.startsWith("//")) {
    params.set("next", returnPath);
  }
  const qs = params.toString();
  window.location.href = qs
    ? `/api/auth/session-expired?${qs}`
    : "/api/auth/session-expired";
}

/** Wrap client fetch to BFF; expire session on 401/403, open the gate on a soft-block. */
export async function fetchAuthed(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const res = await fetch(input, init);
  if (res.status === SOFT_BLOCK_STATUS) {
    requestStudentGateCheck(true);
    return res;
  }
  if (isUnauthorizedStatus(res.status)) {
    // Clone before reading — callers may still consume the body.
    let body: unknown = null;
    try {
      body = await res.clone().json();
    } catch {
      body = null;
    }
    if (isSoftBlockBody(body)) {
      requestStudentGateCheck(true);
      return res;
    }
    // Valid session, missing student-route permission (dual-role gap).
    if (isPermissionDeniedBody(body)) {
      return res;
    }
    await expireSessionClient();
  }
  return res;
}

/** Login redirect path for RSC `redirect()`. */
export function sessionExpiredLoginPath(returnPath?: string): string {
  const params = new URLSearchParams({ reason: SESSION_EXPIRED_QUERY });
  if (returnPath?.startsWith("/") && !returnPath.startsWith("//")) {
    params.set("next", returnPath);
  }
  return `/login?${params.toString()}`;
}
