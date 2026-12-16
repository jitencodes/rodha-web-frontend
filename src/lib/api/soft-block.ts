/**
 * Student soft-block: the API may answer HTTP 403 (or 201 + `success: false`)
 * with one of these `errors.code` values. `apiGet` & co. remap that body to
 * `ApiError` with `SOFT_BLOCK_STATUS` so account pages open the gate instead of
 * treating it as session expiry. True auth failures stay 401/403 without these codes.
 */
export const SOFT_BLOCK_STATUS = 423;

const SOFT_BLOCK_CODES: readonly unknown[] = [
  "EMAIL_VERIFICATION_REQUIRED",
  "MOBILE_VERIFICATION_REQUIRED",
  "REGISTRATION_REQUIRED",
];

export function isSoftBlockBody(body: unknown): boolean {
  if (!body || typeof body !== "object") return false;
  const errors = (body as { errors?: unknown }).errors;
  if (!errors || typeof errors !== "object") return false;
  return SOFT_BLOCK_CODES.includes((errors as { code?: unknown }).code);
}
