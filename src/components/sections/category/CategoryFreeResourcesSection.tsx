import Link from "next/link";

import { ResourceCard } from "@/components/cards/ResourceCard";
import { Container } from "@/components/layout/Container";
import { SectionHeaderV2 } from "@/components/sections/SectionHeaderV2";
import type { ResourceViewModel } from "@/lib/api/modules/resources/types";
import { cn } from "@/lib/utils";

interface CategoryFreeResourcesSectionProps {
  resources: ResourceViewModel[];
  categoryName: string;
  categorySlug: string;
  className?: string;
}

export function CategoryFreeResourcesSection({
  resources,
  categoryName,
  categorySlug,
  className,
}: CategoryFreeResourcesSectionProps) {
  if (resources.length === 0) return null;

  return (
    <section
      id="free-resources"
      className={cn("home-section-spacing relative scroll-mt-24", className)}
    >
      <Container>
        <SectionHeaderV2
          badge="Free Resources"
          title={`${categoryName} prep tools`}
          subtitle="Free courses, files, and links for this exam — ready when you are."
          align="center"
          className="mx-auto lg:!mb-10"
        />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {resources.map((resource) => (
            <ResourceCard key={resource.id} resource={resource} />
          ))}
        </div>
        <div className="mt-8 flex justify-center md:mt-10">
          <Link
            href={`/resources?category=${encodeURIComponent(categorySlug)}`}
            className="btn-view-all btn-outlined-premium premium-border-glow glow-accent-orange shine-sweep shine-sweep-outline inline-flex"
          >
            View All Resources
          </Link>
        </div>
      </Container>
    </section>
  );
}
