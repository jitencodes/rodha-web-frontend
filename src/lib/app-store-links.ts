/**
 * App Store / Play Store URLs for Buddy (shared) and Rodha app (per vertical).
 * Prefer env; fall back to known production store links when unset.
 */

export type RodhaAppVerticalSlug = "cat" | "ipmat" | "clat" | "ssc";

export type AppStoreUrls = {
  playStoreUrl: string;
  appStoreUrl: string;
};

const BUDDY_FALLBACK: AppStoreUrls = {
  playStoreUrl:
    "https://play.google.com/store/apps/details?id=com.rodha.rodhabuddy",
  appStoreUrl: "https://apps.apple.com/in/app/rodha-buddy/id6764226160",
};

/** MBA/CAT store links used when CAT env is empty. */
const RODHA_APP_FALLBACK_CAT: AppStoreUrls = {
  playStoreUrl:
    "https://play.google.com/store/apps/details?id=com.raviprakash.app",
  appStoreUrl: "https://apps.apple.com/in/app/rodha-cat/id6469145034",
};

function trimEnv(value: string | undefined): string {
  return value?.trim() || "";
}

function resolveRodhaAppVertical(
  categorySlug?: string | null
): RodhaAppVerticalSlug {
  const slug = (categorySlug ?? "").trim().toLowerCase();
  if (slug === "ipmat") return "ipmat";
  if (slug === "clat") return "clat";
  if (slug === "ssc") return "ssc";
  // MBA, skillhouse, home, unknown → CAT/MBA app
  return "cat";
}

function rodhaPlayStoreFromEnv(vertical: RodhaAppVerticalSlug): string {
  switch (vertical) {
    case "ipmat":
      return trimEnv(process.env.NEXT_PUBLIC_RODHA_APP_PLAY_STORE_URL_IPMAT);
    case "clat":
      return trimEnv(process.env.NEXT_PUBLIC_RODHA_APP_PLAY_STORE_URL_CLAT);
    case "ssc":
      return trimEnv(process.env.NEXT_PUBLIC_RODHA_APP_PLAY_STORE_URL_SSC);
    case "cat":
    default:
      return (
        trimEnv(process.env.NEXT_PUBLIC_RODHA_APP_PLAY_STORE_URL_CAT) ||
        trimEnv(process.env.NEXT_PUBLIC_RODHA_APP_PLAY_STORE_URL_MBA)
      );
  }
}

function rodhaAppStoreFromEnv(vertical: RodhaAppVerticalSlug): string {
  switch (vertical) {
    case "ipmat":
      return trimEnv(process.env.NEXT_PUBLIC_RODHA_APP_APP_STORE_URL_IPMAT);
    case "clat":
      return trimEnv(process.env.NEXT_PUBLIC_RODHA_APP_APP_STORE_URL_CLAT);
    case "ssc":
      return trimEnv(process.env.NEXT_PUBLIC_RODHA_APP_APP_STORE_URL_SSC);
    case "cat":
    default:
      return (
        trimEnv(process.env.NEXT_PUBLIC_RODHA_APP_APP_STORE_URL_CAT) ||
        trimEnv(process.env.NEXT_PUBLIC_RODHA_APP_APP_STORE_URL_MBA)
      );
  }
}

/** Rodha Buddy — one pair of store links for all verticals. */
export function getBuddyAppStoreUrls(): AppStoreUrls {
  return {
    playStoreUrl:
      trimEnv(process.env.NEXT_PUBLIC_BUDDY_PLAY_STORE_URL) ||
      BUDDY_FALLBACK.playStoreUrl,
    appStoreUrl:
      trimEnv(process.env.NEXT_PUBLIC_BUDDY_APP_STORE_URL) ||
      BUDDY_FALLBACK.appStoreUrl,
  };
}

/**
 * Rodha learning app — store links per exam vertical (CAT/MBA, IPMAT, CLAT, SSC).
 * CAT falls back to known production links; other verticals stay empty when unset
 * so the UI can hide the missing store button (e.g. CLAT App Store awaited).
 */
export function getRodhaAppStoreUrls(
  categorySlug?: string | null
): AppStoreUrls {
  const vertical = resolveRodhaAppVertical(categorySlug);
  const playStoreUrl = rodhaPlayStoreFromEnv(vertical);
  const appStoreUrl = rodhaAppStoreFromEnv(vertical);
  if (vertical === "cat") {
    return {
      playStoreUrl: playStoreUrl || RODHA_APP_FALLBACK_CAT.playStoreUrl,
      appStoreUrl: appStoreUrl || RODHA_APP_FALLBACK_CAT.appStoreUrl,
    };
  }
  return { playStoreUrl, appStoreUrl };
}
