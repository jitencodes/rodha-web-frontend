/** Sort presets for GET api/website/packages (sortBy + sortOrder). */
export interface CourseSortPreset {
  value: string;
  label: string;
  /** Omitted for the default admin `sortOrder` sequence. */
  sortBy?: "createdAt" | "price" | "title" | "rating";
  sortOrder?: "asc" | "desc";
}

export const COURSE_SORT_PRESETS: CourseSortPreset[] = [
  {
    value: "recommended",
    label: "Recommended",
  },
  {
    value: "newest",
    label: "Newest",
    sortBy: "createdAt",
    sortOrder: "desc",
  },
  {
    value: "price-asc",
    label: "Price: Low to High",
    sortBy: "price",
    sortOrder: "asc",
  },
  {
    value: "price-desc",
    label: "Price: High to Low",
    sortBy: "price",
    sortOrder: "desc",
  },
  {
    value: "title-asc",
    label: "Title A–Z",
    sortBy: "title",
    sortOrder: "asc",
  },
  {
    value: "rating-desc",
    label: "Highest Rated",
    sortBy: "rating",
    sortOrder: "desc",
  },
];

/** Keep the API display/`sortOrder` sequence unless the visitor picks a sort. */
export const DEFAULT_COURSE_SORT = "recommended";

export function resolveCourseSort(value: string | undefined): CourseSortPreset {
  const match = COURSE_SORT_PRESETS.find((preset) => preset.value === value);
  return match ?? COURSE_SORT_PRESETS[0];
}
