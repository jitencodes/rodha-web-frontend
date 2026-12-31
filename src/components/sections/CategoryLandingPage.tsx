import Link from "next/link";
import { Suspense } from "react";
import { Container } from "@/components/layout/Container";
import { ResultsStatsPanel } from "@/components/sections/ResultsStatsPanel";
import { SectionHeader } from "@/components/sections/SectionHeader";
import { SectionHeaderV2 } from "@/components/sections/SectionHeaderV2";
import { CTABandV2Decorative } from "@/components/sections/CTABandV2Decorative";
import {
  CategoryCoursesSlider,
  type CategoryCourseCard,
} from "@/components/sections/CategoryCoursesSlider";
import { FacultyCardV2 } from "@/components/cards/FacultyCardV2";
import { TopperCardV2 } from "@/components/cards/TopperCardV2";
import { TestSeriesCardV2 } from "@/components/cards/TestSeriesCardV2";
import { RevealGroup } from "@/components/ui/RevealGroup";
import { InfiniteMarquee } from "@/components/ui/infiniteMarquee";
import { AccordionV2 } from "@/components/ui/AccordionV2";
import { CategoryHeroSectionV2 } from "@/components/sections/home/HeroSections/CategoryHeroSectionV2";
import Typewritter from "@/components/Typewriter";
import TestimonialColumn from "@/components/sections/home/Testimonials/TestimonialColumn";
import { StoriesModal } from "@/components/layout/VideoModal";
import { SuccessStoriesSection } from "@/components/sections/SuccessStoriesSection";
import { TestimonialCardV2 } from "@/components/sections/home/Testimonials/TestimonialCardV2";
import { HomeAppPromotionSection } from "@/components/sections/home/HomeAppPromotionSection";
import { CategoryFreeResourcesSection } from "@/components/sections/category/CategoryFreeResourcesSection";
import { CategoryIncludedSection } from "@/components/sections/category/CategoryIncludedSection";
import type { ResourceViewModel } from "@/lib/api/modules/resources/types";
import { getCategoryHeroAccentWords } from "@/data/category-landing-defaults";
import type { PackageFilterOption } from "@/lib/api/modules/packages/types";
import { categoryBreadcrumbJsonLd, faqPageJsonLd } from "@/lib/structured-data";
import type { CategoryLandingConfig } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Carousel } from "../ui/Carousel";

interface CategoryLandingPageProps {
  category: CategoryLandingConfig;
  /** Packages mapped to course cards (overrides category.courses when provided). */
  packageCourses?: CategoryCourseCard[];
  /** subCategory1 options for course-type filter chips. */
  courseTypeOptions?: PackageFilterOption[];
  activeCourseType?: string;
  /** Courses listing link preserving CMS categoryId */
  viewAllCoursesHref?: string;
  isLoggedIn?: boolean;
  /** Category-scoped free resources shown after success stories. */
  freeResources?: ResourceViewModel[];
}

/** Second results row only when both marquees can fill enough cards to scroll. */
const RESULTS_SECOND_ROW_THRESHOLD = 15;
/** 3 desktop columns × 2 cards each — below this, use a single horizontal row. */
const TESTIMONIAL_VERTICAL_MIN_PER_COLUMN = 2;
const TESTIMONIAL_LG_COLUMNS = 3;
const TESTIMONIAL_MULTI_COLUMN_THRESHOLD =
  TESTIMONIAL_LG_COLUMNS * TESTIMONIAL_VERTICAL_MIN_PER_COLUMN;

function sectionSurface(theme: string | undefined) {
  switch (theme) {
    case "beige":
      return "bg-section-beige home-on-light";
    case "white":
      return "bg-section-white home-on-light";
    default:
      return "";
  }
}

export function CategoryLandingPage({
  category,
  packageCourses,
  courseTypeOptions = [],
  activeCourseType = "all",
  viewAllCoursesHref,
  isLoggedIn = false,
  freeResources = [],
}: CategoryLandingPageProps) {
  const facultyMembers = category.facultyMembers ?? [];
  const courses = packageCourses ?? [];
  const results = category.results;
  const testimonials = category.testimonials;
  const showResults = results.length > 0;
  const showCourses =
    courses.length > 0 ||
    (packageCourses !== undefined && courseTypeOptions.length > 0);
  const showTestSeries = category.testSeries.length > 0;
  const showFaculty = facultyMembers.length > 0;
  const showTestimonials = testimonials.length > 0;
  const showFaqs = category.faqs.length > 0;
  const showSecondResultsRow = results.length >= RESULTS_SECOND_ROW_THRESHOLD;
  const resultsMidpoint = showSecondResultsRow
    ? Math.ceil(results.length / 2)
    : results.length;
  const resultsRow1 = results.slice(0, resultsMidpoint);
  const resultsRow2 = results.slice(resultsMidpoint);
  const useTestimonialColumns =
    testimonials.length >= TESTIMONIAL_MULTI_COLUMN_THRESHOLD;
  const showHero = Boolean(category.hero);
  const accentWords = showHero
    ? getCategoryHeroAccentWords(category.hero?.accent)
    : [];
  const showResultStats = category.resultStats.length > 0;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(categoryBreadcrumbJsonLd(category.slug)),
        }}
      />
      {showFaqs ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(faqPageJsonLd(category.faqs)),
          }}
        />
      ) : null}

      {category.hero ? (
        <CategoryHeroSectionV2
          categoryName={category.name}
          eyebrow={category.hero.eyebrow || undefined}
          headline={
            <>
              {category.hero.title}
              {accentWords.length > 0 ? (
                <span className="text-orange-500 glow-text-orange">
                  {" "}
                  <br />
                  <Typewritter words={accentWords} />
                </span>
              ) : null}
            </>
          }
          subtitle={category.hero.subtitle}
          quickStats={category.quickStats}
          primaryCta={category.hero.primaryCta ?? null}
          enrollCoursesHref={viewAllCoursesHref}
          isLoggedIn={isLoggedIn}
          videoId={category.hero.videoId}
          imageUrl={category.hero.imageUrl}
          imageRedirectUrl={category.hero.redirectUrl}
          whatsappUrl={category.hero.whatsappUrl}
          brochureUrl={category.hero.brochureUrl}
          telUrl={category.hero.telUrl}
        />
      ) : null}

      {showResults && <section
        id="results"
        className={cn(
          "home-section-spacing relative overflow-hidden",
          sectionSurface(category.sectionThemes.results)
        )}
      >
        <Container>
          <SectionHeaderV2
            title="Results That Inspire"
            badge="Real students. Real success."
            align="center"
            className="mx-auto lg:!mb-10"
          />
          <RevealGroup>
            <div className="flex flex-col items-stretch gap-4 lg:flex-row lg:gap-5">
              {showResultStats ? (
                <ResultsStatsPanel
                  stats={category.resultStats}
                  variant="light"
                  className="reveal-child reveal-delay-1"
                />
              ) : null}
              <div className="min-w-0 flex-1 overflow-hidden">
                <InfiniteMarquee speed={32} direction="right" gap={20}>
                  {resultsRow1.map((topper, index) => (
                    <div
                      key={`row1-${topper.id}`}
                      className={`reveal-child reveal-delay-${(index % 4) + 1}`}
                    >
                      <TopperCardV2 topper={topper} />
                    </div>
                  ))}
                </InfiniteMarquee>
              </div>
            </div>
          </RevealGroup>

          {resultsRow2.length > 0 && (
            <div className="mt-5 overflow-hidden">
              <InfiniteMarquee speed={32} direction="left" gap={20}>
                {resultsRow2.map((topper) => (
                  <TopperCardV2 key={`row2-${topper.id}`} topper={topper} />
                ))}
              </InfiniteMarquee>
            </div>
          )}
          <div className="mt-8 flex justify-center md:mt-10">
            <Link
              href={`/results?category=${category.slug}`}
              className="btn-view-all btn-outlined-premium premium-border-glow glow-accent-orange shine-sweep shine-sweep-outline inline-flex"
            >
              View All Results
            </Link>
          </div>
        </Container>
      </section>}

      {showCourses && (
      <section
        id="courses"
        data-home-zone="courses"
        className={cn(
          "home-section-spacing relative",
          sectionSurface(category.sectionThemes.courses)
        )}
      >
        <Container>
          <SectionHeaderV2
            badge={category.sectionCopy.coursesBadge}
            title={category.sectionCopy.coursesTitle}
            subtitle={category.sectionCopy.coursesSubtitle}
            align="center"
            className="mx-auto lg:!mb-10"
          />
          <Suspense fallback={null}>
            <CategoryCoursesSlider
              courses={courses}
              courseTypeOptions={courseTypeOptions}
              activeType={activeCourseType}
              viewAllHref={viewAllCoursesHref}
            />
          </Suspense>
        </Container>
      </section>
      )}

      {false && showTestSeries && <section
        id="test-series"
        data-home-zone="test-series"
        className={cn(
          "home-section-spacing relative",
          sectionSurface(category.sectionThemes["test-series"])
        )}
      >
        <Container>
          <SectionHeaderV2
            badge={category.sectionCopy.testSeriesBadge}
            title={
              <>
                {category.sectionCopy.testSeriesTitle.includes("real exam") ? (
                  <>
                    Practice like it&apos;s{" "}
                    <span className="text-orange-500">the real exam.</span>
                  </>
                ) : (
                  category.sectionCopy.testSeriesTitle
                )}
              </>
            }
            subtitle={category.sectionCopy.testSeriesSubtitle}
            align="center"
            className="mx-auto lg:!mb-10"
          />
          <Carousel showArrows>
            {category.testSeries.map((item, index) => (
              <div
                key={item.id}
                className={`h-full min-w-0 shrink-0 snap-start basis-full sm:basis-[calc((100%-1.25rem)/2)] lg:basis-[calc((100%-3.75rem)/4)] reveal-child reveal-delay-${(index % 4) + 1}`}
              >
                <TestSeriesCardV2
                  key={item.id}
                  item={item}
                  className={`reveal-child reveal-delay-${(index % 4) + 1}`}
                />
              </div>
            ))}
          </Carousel>
        </Container>
      </section>}

      {showFaculty && <section
        id="faculty"
        className={cn(
          "home-section-spacing relative",
          sectionSurface(category.sectionThemes.faculty)
        )}
      >
        <Container>
          <SectionHeaderV2
            badge={category.sectionCopy.facultyBadge}
            title={category.sectionCopy.facultyTitle}
            subtitle={category.sectionCopy.facultySubtitle}
            align="center"
            className="mx-auto lg:!mb-10"
          />
        </Container>
        <RevealGroup>
          <InfiniteMarquee speed={35} direction="left" gap={20} align="center">
            {facultyMembers.map((member, index) => (
              <div
                key={member.id}
                className={`reveal-child reveal-delay-${(index % 4) + 1}`}
              >
                <FacultyCardV2 faculty={member} />
              </div>
            ))}
          </InfiniteMarquee>
        </RevealGroup>
        <Container>
          <div className="mt-8 flex justify-center md:mt-10">
            <Link
              href="/faculty"
              className="btn-view-all btn-outlined-premium premium-border-glow glow-accent-orange shine-sweep shine-sweep-outline inline-flex"
            >
              View All Faculty
            </Link>
          </div>
        </Container>
      </section>}

      {showTestimonials && (
      <section id="testimonials" className="home-section-spacing relative">
        <Container>
          <SectionHeader
            title="What Our Students Say"
            subtitle={category.sectionCopy.testimonialSubtitle}
            align="center"
            className="mx-auto lg:!mb-10"
          />

          <RevealGroup>
            <div
              className={cn(
                "testimonial-marquee relative mt-4 overflow-hidden",
                useTestimonialColumns && "lg:h-[580px]"
              )}
            >
              {useTestimonialColumns ? (
                <>
                  <div className="hidden h-full gap-6 lg:grid lg:grid-cols-3">
                    <TestimonialColumn
                      testimonials={testimonials.filter((_, i) => i % 3 === 0)}
                      direction="down"
                      fadeFrom="#0A0A0A"
                    />
                    <TestimonialColumn
                      testimonials={testimonials.filter((_, i) => i % 3 === 1)}
                      direction="up"
                      fadeFrom="#0A0A0A"
                    />
                    <TestimonialColumn
                      testimonials={testimonials.filter((_, i) => i % 3 === 2)}
                      direction="down"
                      fadeFrom="#0A0A0A"
                    />
                  </div>
                  <div className="hidden h-[580px] gap-6 md:grid md:grid-cols-2 lg:hidden">
                    <TestimonialColumn
                      testimonials={testimonials.filter((_, i) => i % 2 === 0)}
                      direction="down"
                      fadeFrom="#0A0A0A"
                    />
                    <TestimonialColumn
                      testimonials={testimonials.filter((_, i) => i % 2 === 1)}
                      direction="up"
                      fadeFrom="#0A0A0A"
                    />
                  </div>
                  <div className="md:hidden">
                    <InfiniteMarquee speed={35}>
                      {testimonials.map((testimonial, index) => (
                        <div
                          key={testimonial.id}
                          className={`snap-start shrink-0 reveal-child reveal-delay-${(index % 4) + 1}`}
                        >
                          <TestimonialCardV2 testimonial={testimonial} />
                        </div>
                      ))}
                    </InfiniteMarquee>
                  </div>
                </>
              ) : (
                <InfiniteMarquee speed={35}>
                  {testimonials.map((testimonial, index) => (
                    <div
                      key={testimonial.id}
                      className={`snap-start shrink-0 reveal-child reveal-delay-${(index % 4) + 1}`}
                    >
                      <TestimonialCardV2 testimonial={testimonial} />
                    </div>
                  ))}
                </InfiniteMarquee>
              )}
            </div>
          </RevealGroup>
          <div className="mt-8 flex justify-center md:mt-10">
            <Link
              href={`/testimonials?category=${category.slug}`}
              className="btn-view-all btn-outlined-premium premium-border-glow glow-accent-orange shine-sweep shine-sweep-outline inline-flex"
            >
              View All Testimonials
            </Link>
          </div>
        </Container>
      </section>
      )}

      <CTABandV2Decorative
        title={category.cta.title}
        subtitle={category.cta.subtitle}
        backgroundImage="/assets/images/background/cta background image.JPG"
        decorativeImage="/assets/images/about us/award-to-girl.png"
        primaryAction={category.cta.primaryAction}
        secondaryAction={category.cta.secondaryAction}
      />

      <SuccessStoriesSection
        stories={category.stories}
        subtitle={category.sectionCopy.storiesSubtitle}
        className={sectionSurface(category.sectionThemes.stories)}
        viewAllHref={`/success-stories?category=${category.slug}`}
      />

      <CategoryFreeResourcesSection
        resources={freeResources}
        categoryName={category.name}
        categorySlug={category.slug}
        className="bg-section-beige home-on-light"
      />

      {category.slug === "ipmat" || category.id === "ipmat" ? (
        <CategoryIncludedSection categoryName={category.name} />
      ) : null}

      <HomeAppPromotionSection categorySlug={category.slug} />

      {showFaqs && (
      <section
        id="faqs"
        className={cn(
          "home-section-spacing relative overflow-hidden",
          sectionSurface(category.sectionThemes.faqs)
        )}
      >
        <Container>
          <SectionHeaderV2
            title="Frequently Asked Questions"
            className="mx-auto lg:!mb-10"
            align="center"
            badge="GOOD TO KNOW"
          />
          <AccordionV2
            items={category.faqs.map(({ id, question, answer }) => ({
              id,
              question,
              answer,
            }))}
            iconVariant="plus"
            className="mx-auto max-w-4xl"
          />
          <div className="mt-8 flex justify-center">
            <Link
              href="/faq"
              className="btn-view-all btn-outlined-premium premium-border-glow glow-accent-orange shine-sweep shine-sweep-outline inline-flex"
            >
              View All FAQs
            </Link>
          </div>
        </Container>
      </section>
      )}

      <StoriesModal />
    </>
  );
}
