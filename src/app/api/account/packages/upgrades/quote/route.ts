import { NextResponse } from "next/server";
import { readUpgradePromoSelection } from "@/lib/api/modules/student/package-upgrades/mapper";
import { getUpgradeQuote } from "@/lib/api/modules/student/package-upgrades/service";
import { getAccessToken } from "@/lib/auth/server-session";
import { bffErrorResponse, bffUnauthorized } from "@/lib/http/bff-response";

export const runtime = "nodejs";

function readPositiveInt(value: string | null): number | null {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * Re-quote an upgrade with another promo:
 * `?sourceEnrollmentId&targetPackageId` plus `promocodeId=<id|null>` or `code=<typed>`.
 * Invalid / ineligible codes keep the API status (400) and message.
 */
export async function GET(request: Request) {
  const accessToken = await getAccessToken();
  if (!accessToken) return bffUnauthorized();

  const params = new URL(request.url).searchParams;
  const sourceEnrollmentId = readPositiveInt(params.get("sourceEnrollmentId"));
  const targetPackageId = readPositiveInt(params.get("targetPackageId"));
  if (sourceEnrollmentId == null || targetPackageId == null) {
    return NextResponse.json(
      { ok: false, error: "sourceEnrollmentId and targetPackageId are required." },
      { status: 400 }
    );
  }

  const promo = readUpgradePromoSelection({
    promocodeId: params.has("promocodeId") ? params.get("promocodeId") : undefined,
    code: params.get("code") ?? undefined,
  });

  try {
    const quote = await getUpgradeQuote(accessToken, {
      sourceEnrollmentId,
      targetPackageId,
      promo,
    });
    if (!quote) {
      return NextResponse.json(
        { ok: false, error: "Unable to load this upgrade right now." },
        { status: 502 }
      );
    }
    return NextResponse.json({ ok: true, quote });
  } catch (error) {
    return bffErrorResponse(error, "Unable to apply this coupon");
  }
}
