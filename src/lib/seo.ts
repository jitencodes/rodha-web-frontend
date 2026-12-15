import type { Metadata } from "next";
import { SITE_NAME, SITE_URL } from "@/lib/constants";

export const DEFAULT_OG_IMAGE = "/assets/og/og-rodha.png";

interface PageMetaInput {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  image?: string;
  type?: "website" | "article";
  /** When true, emit noindex/nofollow (auth, account, and other non-public surfaces). */
  noIndex?: boolean;
  /**
   * When set with `noIndex`, still allow following links (e.g. on-site search
   * result pages that should not enter the index).
   */
  noIndexFollow?: boolean;
}

/** Meta description length Google typically displays (~155–160 chars). */
export function truncateMetaDescription(
  value: string,
  max = 160
): string {
  const text = value.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const atWord = cut.replace(/\s+\S*$/, "");
  return `${(atWord.length > 40 ? atWord : cut).trimEnd()}…`;
}

/** Shared title/description/canonical/OG/Twitter metadata for marketing pages. */
export function buildPageMetadata({
  title,
  description,
  path,
  keywords,
  image = DEFAULT_OG_IMAGE,
  type = "website",
  noIndex = false,
  noIndexFollow = false,
}: PageMetaInput): Metadata {
  const url = `${SITE_URL}${path === "/" ? "" : path}`;
  const imageUrl = image.startsWith("http") ? image : `${SITE_URL}${image}`;
  const metaDescription = truncateMetaDescription(description);

  return {
    title,
    description: metaDescription,
    keywords,
    robots: noIndex
      ? {
          index: false,
          follow: noIndexFollow,
          googleBot: { index: false, follow: noIndexFollow },
        }
      : undefined,
    alternates: {
      canonical: path === "/" ? `${SITE_URL}/` : url,
    },
    openGraph: {
      title,
      description: metaDescription,
      url: path === "/" ? `${SITE_URL}/` : url,
      siteName: SITE_NAME,
      type,
      images: [{ url: imageUrl }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: metaDescription,
      images: [imageUrl],
    },
  };
}
