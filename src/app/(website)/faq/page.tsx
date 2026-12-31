import { Container } from "@/components/layout/Container";
import { CTABandV2Decorative } from "@/components/sections/CTABandV2Decorative";
import { SectionHeaderV2 } from "@/components/sections/SectionHeaderV2";
import { EXTERNAL_URLS } from "@/lib/constants";
import { faqPageJsonLd } from "@/lib/structured-data";
import { FAQ_DATA } from "@/data/faq";
import { FAQClient } from "./FAQClient";
import { buildPageMetadata } from "@/lib/seo";
import { getFaqs } from "@/lib/api/modules/faqs/service";
import { resolvePublicListingCategorySlug } from "@/lib/api/website-category-preference.server";

export const metadata = buildPageMetadata({
  title: "FAQ — Rodha",
  description:
    "Frequently asked questions about Rodha's CAT, IPMAT, SSC, CLAT, and Skill House programs, plus general coaching guidance.",
  path: "/faq",
});

interface FAQPageProps {
  searchParams: Promise<{
    page?: string;
    search?: string;
    category?: string;
  }>;
}
export default async function FAQPage({
  searchParams,
}: FAQPageProps) {
  const params = await searchParams;

  const page = Math.max(
    1,
    Number.parseInt(params.page ?? "1", 10) || 1
  );

  const search = params.search?.trim() ?? "";
  const category = await resolvePublicListingCategorySlug(params.category);

  const faqs = await getFaqs({
    page,
    limit: 10,
    search,
    category,
  });
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqPageJsonLd(FAQ_DATA)) }}
      />
      <section className="home-section-spacing-lg bg-section-white home-on-light pt-8 md:pt-10">
        <Container>
          <SectionHeaderV2
            badge="GOOD TO KNOW"
            title="Frequently Asked Questions"
            subtitle="Find answers about Rodha's CAT, IPMAT, SSC, CLAT, and Skill House programs, plus general coaching questions."
            align="center"
            className="mx-auto max-w-3xl"
          />

          <div className="mt-8 md:mt-10">
          <FAQClient
            data={faqs}
            search={search}
            category={category}
            page={page}
          />
          </div>
        </Container>
      </section>

      <CTABandV2Decorative
        title="Still Have Questions?"
        subtitle="Our team is here to help you find the right program for your goals."
        backgroundImage="/assets/images/background/cta background image.JPG"
        decorativeImage="/assets/images/about us/award-to-girl.png"
        primaryAction={{ label: "Contact Us", href: "/contact" }}
        secondaryAction={{ label: "Ask Rodha Buddy", href: EXTERNAL_URLS.rodhaBuddy }}
      />
    </>
  );
}
