"use client";

import { Container } from "@/components/layout/Container";
import { Carousel } from "@/components/ui/Carousel";
import { RevealGroup } from "@/components/ui/RevealGroup";
import { SectionHeaderV2 } from "../SectionHeaderV2";
import { ExamCardV2 } from "@/components/cards/ExamCardV2";
import type { WebsiteCategoryViewModel } from "@/lib/api/modules/categories/types";
import { cn } from "@/lib/utils";

interface HomeCategoriesSectionProps {
  categories?: WebsiteCategoryViewModel[];
}

export function HomeCategoriesSection({
  categories = [],
}: HomeCategoriesSectionProps) {
  if (categories.length === 0) return null;

  const xlCount = Math.min(5, categories.length);

  return (
    <section
      data-home-zone="categories"
      className="home-section-spacing home-section-spacing-lg relative bg-[#FFF3E8]"
    >
      <Container>
        <SectionHeaderV2
          title={
            <p>
              Choose Your Goal, <br />
              Start Your Journey
            </p>
          }
          className="max-w-[472px] mx-auto lg:!mb-10"
          align="center"
          badge="EXPLORE YOUR OPPORTUNITIES"
        />

        <RevealGroup>
          <div className="xl:hidden">
            <Carousel itemClassName="gap-4" centerWhenNotScrollable>
              {categories.map((cat, index) => (
                <div
                  key={cat.id}
                  className={`snap-start shrink-0 w-[200px] sm:w-[270px] reveal-child reveal-delay-${(index % 4) + 1}`}
                >
                  <ExamCardV2 category={cat} className="h-full" />
                </div>
              ))}
            </Carousel>
          </div>

          <div
            className={cn(
              "mx-auto hidden gap-4 xl:grid",
              xlCount >= 5 ? "w-full grid-cols-5" : "justify-center"
            )}
            style={
              xlCount < 5
                ? {
                    gridTemplateColumns: `repeat(${xlCount}, minmax(0, 240px))`,
                  }
                : undefined
            }
          >
            {categories.map((cat, index) => (
              <ExamCardV2
                key={cat.id}
                category={cat}
                className={`reveal-child reveal-delay-${(index % 4) + 1}`}
              />
            ))}
          </div>
        </RevealGroup>
      </Container>
    </section>
  );
}
