import { Container } from "@/components/layout/Container";
import {
  CoursePurchaseCard,
  type CoursePurchaseDiscountProps,
} from "@/components/cards/CoursePurchaseCard";
import { PackageCheckoutProvider } from "@/components/checkout/PackageCheckoutProvider";
import { CourseHeroSection } from "@/components/sections/course/CourseHeroSection";
import { CourseDetailsCurriculumSection } from "@/components/sections/course/CourseDetailsCurriculumSection";
import { CourseFacultySection } from "@/components/sections/course/CourseFacultySection";
import { CourseIncludedScheduleSection } from "@/components/sections/course/CourseIncludedScheduleSection";
import { CourseTestimonialsSection } from "@/components/sections/course/CourseTestimonialsSection";
import { CourseRelatedSection } from "@/components/sections/course/CourseRelatedSection";
import { CourseFaqSection } from "@/components/sections/course/CourseFaqSection";
import { CourseEnquireStickyBar } from "@/components/sections/course/CourseEnquireStickyBar";
import { CheckoutErrorNotice } from "@/components/sections/course/CheckoutErrorNotice";
import {
  getCourseCategoryHref,
  getCourseFaqs,
  getCoursePath,
  getCourseTestimonials,
  getFacultyForCourse,
  getRelatedCourses,
  withCourseDetailDefaults,
} from "@/data/course-details";
import type { AddonViewModel } from "@/lib/api/modules/addons/types";
import type { CheckoutPromocodeOption } from "@/lib/api/modules/student/cart/types";
import type { PackageCommunityRefViewModel } from "@/lib/api/modules/packages/mapper";
import type { PackageCardViewModel } from "@/lib/api/modules/packages/types";
import { packageCardToCourse } from "@/lib/api/modules/packages/mapper";
import { COURSE_IMAGE_FALLBACK } from "@/lib/constants";
import { packageBuyNowHref, packageViewCourseHref } from "@/lib/packages/buy-now";
import {
  breadcrumbJsonLd,
  courseJsonLd,
  faqPageJsonLd,
} from "@/lib/structured-data";
import type {
  CategoryLandingConfig,
  Course,
  Faculty,
  FaqItem,
  Testimonial,
} from "@/lib/types";

interface CourseDetailPageProps {
  course: Course;
  landing: CategoryLandingConfig;
  packageId?: number | null;
  isSelfEnrolled?: boolean;
  isLoggedIn?: boolean;
  /** Request Discount CTA data (API-backed packages only). */
  discount?: CoursePurchaseDiscountProps;
  /** Listed package promocodes for the purchase card. */
  promocodeOffers?: CheckoutPromocodeOption[];
  /** Package add-ons from the detail API (shown on the purchase card). */
  addons?: AddonViewModel[];
  /** Discussion groups from the package detail API. */
  groups?: PackageCommunityRefViewModel[];
  /** Broadcast channels from the package detail API. */
  channels?: PackageCommunityRefViewModel[];
  faqsOverride?: FaqItem[];
  similarPackages?: PackageCardViewModel[];
  facultyOverride?: Faculty[];
  testimonialsOverride?: Testimonial[];
  /** When true, do not invent missing section content (package API path). */
  apiBacked?: boolean;
  checkoutError?: string;
}

export function CourseDetailPageView({
  course: rawCourse,
  landing,
  packageId = null,
  isSelfEnrolled = false,
  isLoggedIn = false,
  discount,
  promocodeOffers = [],
  addons = [],
  groups = [],
  channels = [],
  faqsOverride,
  similarPackages,
  facultyOverride,
  testimonialsOverride,
  apiBacked = false,
  checkoutError,
}: CourseDetailPageProps) {
  const course = withCourseDetailDefaults(rawCourse, {
    fillMissing: !apiBacked,
  });
  const faculty =
    facultyOverride !== undefined
      ? facultyOverride
      : getFacultyForCourse(course);
  const relatedCourses =
    similarPackages !== undefined
      ? similarPackages.map((pkg) => ({
          ...packageCardToCourse(pkg, course.category),
          enrollmentUrl: pkg.isSelfEnrolled
            ? packageViewCourseHref(pkg.packageId)
            : pkg.packageId != null
              ? packageBuyNowHref(pkg.packageId, pkg.slug)
              : "",
        }))
      : getRelatedCourses(course, 8);
  const testimonials =
    testimonialsOverride !== undefined
      ? testimonialsOverride
      : getCourseTestimonials(course, landing);
  const faqs =
    faqsOverride !== undefined
      ? faqsOverride
      : getCourseFaqs(course, landing);
  const categoryHref = getCourseCategoryHref(course.category);
  const categoryLabel = landing.menuLabel || landing.name;
  const coursePath = getCoursePath(course.slug);

  const breadcrumbItems = [
    { label: "Home", href: "/" },
    { label: categoryLabel, href: categoryHref },
    { label: course.title },
  ];

  const content = (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd(breadcrumbItems)),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            courseJsonLd({
              title: course.title,
              description: course.shortDescription || course.description,
              url: coursePath,
              image: course.thumbnail || course.image,
              price: course.price,
            })
          ),
        }}
      />
      {faqs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(faqPageJsonLd(faqs)),
          }}
        />
      )}

      {/* Sticky purchase card scope: hero → testimonials (stops before Related) */}
      <CheckoutErrorNotice message={checkoutError} />
      <div className="relative course-sticky-scope [&_.container-rodha]:lg:pr-[380px]">
        <div className="pointer-events-none absolute inset-y-0 left-0 right-0 z-20 hidden lg:block">
          <div className="container-rodha relative h-full !pr-4 xl:!pr-6">
            <div className="pointer-events-auto absolute top-0 right-4 xl:right-6 h-full w-[340px]">
              <div className="sticky top-24 py-8">
                <CoursePurchaseCard
                  course={course}
                  categoryLabel={landing.name}
                  packageId={packageId}
                  isSelfEnrolled={isSelfEnrolled}
                  isLoggedIn={isLoggedIn}
                  discount={discount}
                  promocodeOffers={promocodeOffers}
                  addons={addons}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="relative py-6 md:py-8 lg:py-10">
          <div
            className="pointer-events-none absolute inset-y-0 inset-x-0 -z-10 bg-bg-primary"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute inset-y-0 inset-x-0 -z-10 opacity-40"
            style={{
              background:
                "radial-gradient(ellipse 50% 60% at 80% 20%, rgba(249,115,22,0.18) 0%, transparent 60%), radial-gradient(ellipse 40% 50% at 10% 80%, rgba(249,115,22,0.08) 0%, transparent 70%)",
            }}
            aria-hidden
          />
          <Container>
            <CourseHeroSection
              course={course}
              categoryLabel={landing.name}
              categoryHref={categoryHref}
              faculty={faculty}
            />
            <div className="mt-8 lg:hidden">
              <CoursePurchaseCard
                course={course}
                categoryLabel={landing.name}
                packageId={packageId}
                isSelfEnrolled={isSelfEnrolled}
                isLoggedIn={isLoggedIn}
                discount={discount}
                promocodeOffers={promocodeOffers}
                addons={addons}
              />
            </div>
          </Container>
        </div>

        <div className="relative home-section-spacing home-on-light">
          <div
            className="pointer-events-none absolute inset-y-0 inset-x-0 -z-10 bg-section-white"
            aria-hidden
          />
          <Container>
            <CourseDetailsCurriculumSection
              course={course}
              addons={addons}
              groups={groups}
              channels={channels}
            />
          </Container>
        </div>

        <CourseFacultySection faculty={faculty} />
        <CourseIncludedScheduleSection course={course} />
        <CourseTestimonialsSection testimonials={testimonials} />
      </div>

      <CourseRelatedSection relatedCourses={relatedCourses} />
      <CourseFaqSection faqs={faqs} />
      <CourseEnquireStickyBar defaultExam={course.category} />
    </>
  );

  if (packageId == null) return content;

  return (
    <PackageCheckoutProvider
      isLoggedIn={isLoggedIn}
      product={{
        packageId,
        slug: course.slug,
        title: course.title,
        thumbnail: course.thumbnail || course.image || COURSE_IMAGE_FALLBACK,
        detailsHref: coursePath,
        price: course.price,
        originalPrice: course.originalPrice ?? null,
      }}
    >
      {content}
    </PackageCheckoutProvider>
  );
}
