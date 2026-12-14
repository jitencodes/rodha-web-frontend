import type { Course } from "@/lib/types";

/** Static MBA listing cards (not from packages API). */
export type StaticGdpiCourseCard = {
  course: Course;
  href: string;
  ctaHref: string;
  ctaLabel: string;
};

const GDPI_PLUS_HREF = "https://gdpi.rodha.co.in/?enrol=plus";
const GDPI_PRO_HREF = "https://gdpi.rodha.co.in/?enrol=pro";

/**
 * Shown at the start of `/courses` when the MBA vertical is selected.
 * Order: Plus (left), Pro (right).
 */
export const MBA_STATIC_GDPI_COURSES: StaticGdpiCourseCard[] = [
  {
    course: {
      id: "static-gdpi-plus",
      title: "GDPI Plus Program",
      slug: "gdpi-plus-program",
      category: "cat",
      language: "Hinglish",
      description:
        "10 1:1 Mock PI Slots, 10 Mock GDs, WAT/AWT, SOP & Form Filling",
      shortDescription:
        "10 1:1 Mock PI Slots, 10 Mock GDs, WAT/AWT, SOP & Form Filling",
      price: 8999,
      originalPrice: 9999,
      discountPercent: 10,
      duration: "",
      features: [],
      highlights: [],
      enrollmentUrl: GDPI_PLUS_HREF,
      externalLink: GDPI_PLUS_HREF,
      thumbnail: "/assets/images/courses/gdpi/gdpi-plus-program.jpg",
      image: "/assets/images/courses/gdpi/gdpi-plus-program.jpg",
      detailsLabel: "Buy Now",
    },
    href: GDPI_PLUS_HREF,
    ctaHref: GDPI_PLUS_HREF,
    ctaLabel: "Buy Now",
  },
  {
    course: {
      id: "static-gdpi-pro",
      title: "GDPI Pro Program",
      slug: "gdpi-pro-program",
      category: "cat",
      language: "Hinglish",
      description:
        "15 1:1 Mock PI Slots, 15 Mock GDs, WAT/AWT, SOP & Form Filling",
      shortDescription:
        "15 1:1 Mock PI Slots, 15 Mock GDs, WAT/AWT, SOP & Form Filling",
      price: 13499,
      originalPrice: 14999,
      discountPercent: 10,
      duration: "",
      features: [],
      highlights: [],
      enrollmentUrl: GDPI_PRO_HREF,
      externalLink: GDPI_PRO_HREF,
      thumbnail: "/assets/images/courses/gdpi/gdpi-pro-program.jpg",
      image: "/assets/images/courses/gdpi/gdpi-pro-program.jpg",
      detailsLabel: "Buy Now",
    },
    href: GDPI_PRO_HREF,
    ctaHref: GDPI_PRO_HREF,
    ctaLabel: "Buy Now",
  },
];
