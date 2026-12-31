/** Shared CMS banner DTO used across home, category, about, team, and faculty. */
export interface WebsiteBannerStackApi {
  id?: string | number | null;
  count?: string | null;
  value?: string | null;
  stat?: string | null;
  title?: string | null;
  label?: string | null;
  name?: string | null;
  iconUrl?: string | null;
  overline?: string | null;
}

export interface WebsiteBannerListItemApi {
  title?: string | null;
  description?: string | null;
  iconUrl?: string | null;
  count?: string | null;
}

export interface WebsiteBannerCtaApi {
  name?: string | null;
  redirectUrl?: string | null;
}

export interface WebsiteBannerApi {
  id?: number;
  pageKey?: string | null;
  mediaType?: string | null;
  mediaUrl?: string | null;
  videoYoutubeLink?: string | null;
  overline?: string | null;
  /** Alias for `overline` on newer CMS banner reads. */
  eyebrow?: string | null;
  title?: string | null;
  titleHighlights?: unknown;
  /** Alias for `titleHighlights` on newer CMS banner reads. */
  highlight?: unknown;
  description?: string | null;
  /** Optional admin heading for the page packages / courses section. */
  packageHeading?: string | null;
  /** Optional admin sub-heading (badge) for that section. */
  packageSubHeading?: string | null;
  stacks?: WebsiteBannerStackApi[] | unknown | null;
  listItems?: WebsiteBannerListItemApi[] | unknown | null;
  cats?: WebsiteBannerCtaApi[] | unknown | null;
  /** Where a click on the banner image goes (internal path or absolute URL). */
  redirectUrl?: string | null;
  /** Optional telephone / `tel:` deep-link. */
  telUrl?: string | null;
  /** Optional WhatsApp / `wa.me` community URL. */
  whatsappUrl?: string | null;
  /** Optional brochure PDF URL (read-only on public GET). */
  brochureUrl?: string | null;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
  updatedBy?: string;
}

export interface BannerStackViewModel {
  id: string;
  value: string;
  label: string;
  icon?: string;
  prefix?: string;
}

export interface BannerListItemViewModel {
  id: string;
  value: string;
  label: string;
  icon: string;
}

export interface BannerCtaViewModel {
  label: string;
  href: string;
}

export interface WebsiteBannerViewModel {
  overline: string | null;
  title: string;
  titleHighlights: string[];
  description: string | null;
  videoId: string | null;
  /** Direct file when `mediaUrl` is a video and no YouTube id is present. */
  videoUrl: string | null;
  imageUrl: string | null;
  /** Click-through target for the banner image. Null = image is not a link. */
  redirectUrl: string | null;
  telUrl: string | null;
  whatsappUrl: string | null;
  brochureUrl: string | null;
  stacks: BannerStackViewModel[];
  listItems: BannerListItemViewModel[];
  ctas: BannerCtaViewModel[];
}

export interface CourseBannerCategoryApi {
  id: number;
  name?: string | null;
  title?: string | null;
  slug?: string | null;
}

/** `GET api/website/course-banner` data payload. */
export interface CourseBannerPageApi {
  category?: CourseBannerCategoryApi | null;
  banner?: WebsiteBannerApi | null;
}

/** Courses listing hero — only the fields this page renders. */
export interface CourseListingBannerViewModel {
  eyebrow: string | null;
  title: string;
  highlight: string | null;
  description: string | null;
  videoId: string | null;
  imageUrl: string | null;
}
