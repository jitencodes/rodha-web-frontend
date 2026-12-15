import { redirect } from "next/navigation";

import { HomePage } from "@/components/pages/HomePage";
import { faqPageJsonLd } from "@/lib/structured-data";
import { buildPageMetadata } from "@/lib/seo";
import { getActiveCategories } from "@/lib/api/modules/categories/service";
import { getHome } from "@/lib/api/modules/home/service";
import { getPreferredWebsiteCategoryIdIfSet } from "@/lib/api/website-category-preference.server";

export const metadata = buildPageMetadata({
  title: "Rodha — Expert Mentorship. Proven Strategies. Real Results.",
  description:
    "India's trusted platform for MBA (CAT + GDPI), Integrated Programs, Law, Banking & Government Exams, and Skill House. Expert mentorship, proven strategies, and real results.",
  path: "/",
});

export default async function Page() {
  const preferredCategoryId = await getPreferredWebsiteCategoryIdIfSet();
  if (preferredCategoryId != null) {
    const categories = await getActiveCategories();
    const match = categories.find(
      (cat) => Number(cat.id) === preferredCategoryId
    );
    if (match?.slug) {
      redirect(`/category/${match.slug}`);
    }
  }

  const home = await getHome();
  const faqs = home?.faqs ?? [];

  return (
    <>
      {faqs.length > 0 ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(faqPageJsonLd(faqs)),
          }}
        />
      ) : null}
      <HomePage home={home} />
    </>
  );
}
