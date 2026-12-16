import { Container } from "@/components/layout/Container";
import { Icon } from "@/components/ui/Icon";
import {
  CATEGORY_INCLUDED,
  CATEGORY_INCLUDED_ITEMS,
} from "@/data/category-included";
import { cn } from "@/lib/utils";

interface CategoryIncludedSectionProps {
  className?: string;
  /** Optional exam name, e.g. "CAT" → softens title context without per-page copy. */
  categoryName?: string;
}

export function CategoryIncludedSection({
  className,
  categoryName,
}: CategoryIncludedSectionProps) {
  const subtitle = categoryName
    ? `Everything in your ${categoryName} plan — foundation classes, daily practice, mentorship, mocks, and Rodha Buddy.`
    : CATEGORY_INCLUDED.subtitle;

  return (
    <section
      id="whats-included"
      className={cn(
        "relative scroll-mt-24 overflow-hidden bg-bg-primary home-section-spacing",
        className
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 top-1/4 h-56 w-56 rounded-full bg-orange-500/10 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-20 bottom-1/4 h-64 w-64 rounded-full bg-orange-400/10 blur-3xl"
      />

      <Container className="relative z-10">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center rounded-full border border-orange-500/40 bg-orange-500/15 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-orange-400 sm:text-xs">
            {CATEGORY_INCLUDED.badge}
          </span>
          <h2 className="mt-4 font-montserrat text-[28px] font-bold leading-tight tracking-tight text-white sm:text-[34px] md:text-[40px]">
            {CATEGORY_INCLUDED.titleBefore}{" "}
            <span className="text-orange-500">
              {CATEGORY_INCLUDED.titleAccent}
            </span>
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-white/65 sm:text-base">
            {subtitle}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:mt-10 lg:grid-cols-3">
          {CATEGORY_INCLUDED_ITEMS.map((item, index) => {
            const isLast = index === CATEGORY_INCLUDED_ITEMS.length - 1;
            const centerOnDesktop =
              isLast && CATEGORY_INCLUDED_ITEMS.length % 3 === 1;
            const centerOnTablet =
              isLast && CATEGORY_INCLUDED_ITEMS.length % 2 === 1;

            return (
              <article
                key={item.id}
                className={cn(
                  "rounded-2xl border border-white/10 bg-white/[0.04] p-5 shadow-[0_8px_28px_rgba(0,0,0,0.25)] transition-colors duration-300 hover:border-orange-500/30 hover:bg-white/[0.07] md:p-6",
                  centerOnTablet &&
                    "sm:col-span-2 sm:mx-auto sm:w-full sm:max-w-[calc((100%-1.25rem)/2)]",
                  centerOnDesktop && "lg:col-span-1 lg:col-start-2 lg:max-w-none"
                )}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-500/15">
                  <Icon src={item.icon} size={26} alt="" />
                </span>
                <h3 className="mt-4 font-montserrat text-lg font-semibold text-white md:text-xl">
                  {item.title}
                </h3>
                <p className="mt-2 text-body-sm leading-relaxed text-white/65 md:text-body">
                  {item.description}
                </p>
              </article>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
