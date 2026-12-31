import { PackageAddonCard } from "@/components/cards/PackageAddonCard";
import { FacultyIcon } from "@/lib/faculty-icons";
import { SectionHeaderV2 } from "@/components/sections/SectionHeaderV2";
import { CourseCurriculumAccordion } from "@/components/sections/course/CourseCurriculumAccordion";
import { PackageCommunitiesSection } from "@/components/sections/course/PackageCommunitiesSection";
import { Carousel } from "@/components/ui/Carousel";
import { RichTextContent } from "@/components/ui/RichTextContent";
import type { AddonViewModel } from "@/lib/api/modules/addons/types";
import type { PackageCommunityRefViewModel } from "@/lib/api/modules/packages/mapper";
import { cn } from "@/lib/utils";
import type { Course } from "@/lib/types";

interface CourseDetailsCurriculumSectionProps {
  course: Course;
  /** Package add-ons shown above Overview when present. */
  addons?: AddonViewModel[];
  /** Discussion groups linked to the package. */
  groups?: PackageCommunityRefViewModel[];
  /** Broadcast channels linked to the package. */
  channels?: PackageCommunityRefViewModel[];
  className?: string;
}

export function CourseDetailsCurriculumSection({
  course,
  addons = [],
  groups = [],
  channels = [],
  className,
}: CourseDetailsCurriculumSectionProps) {
  const detailRows = [
    { label: "For", value: course.exam, icon: "book" },
    { label: "Duration", value: course.duration, icon: "play" },
    { label: "Mode", value: course.mode, icon: "students" },
    { label: "Level", value: course.level, icon: "star" },
  ].filter((row) => Boolean(row.value));

  const availableCount = addons.filter((addon) => addon.selectable).length;

  return (
    <section className={cn("min-w-0 max-w-full space-y-10 md:space-y-12", className)}>
      {addons.length > 0 ? (
        <div id="package-addons" className="min-w-0 max-w-full scroll-mt-24">
          <SectionHeaderV2
            badge="ADD-ONS"
            title="Available Add-ons"
            subtitle={
              availableCount > 0
                ? `${availableCount} optional ${availableCount === 1 ? "extra" : "extras"} you can add at checkout`
                : "Add-ons linked to this package"
            }
            className="!mb-6"
          />
          <Carousel showArrows>
            {addons.map((addon) => (
              <div
                key={addon.id}
                className="h-full min-w-0 shrink-0 snap-start basis-full sm:basis-[calc((100%-1.25rem)/2)] lg:basis-[calc((100%-2.5rem)/3)]"
              >
                <PackageAddonCard
                  addon={addon}
                  addons={addons}
                  className="h-full"
                />
              </div>
            ))}
          </Carousel>
        </div>
      ) : null}

      {/* Hidden entirely until the API attaches groups/channels. */}
      {groups.length > 0 || channels.length > 0 ? (
        <PackageCommunitiesSection groups={groups} channels={channels} />
      ) : null}

      <div>
        <SectionHeaderV2
          badge="OVERVIEW"
          title="Course Details"
          className="!mb-6"
        />
        <RichTextContent
          html={course.description}
          className="max-w-3xl text-body"
        />
        {detailRows.length > 0 && (
          <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {detailRows.map((row) => (
              <li
                key={row.label}
                className="flex items-start gap-3 rounded-[6px] border border-section-beige bg-white p-4"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-500/10 text-orange-500">
                  <FacultyIcon name={row.icon} size={16} />
                </span>
                <span>
                  <span className="block text-caption uppercase tracking-wider text-neutral-500 font-semibold">
                    {row.label}
                  </span>
                  <span className="mt-0.5 block text-body font-medium text-neutral-900">
                    {row.value}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
        {course.details && course.details.length > 0 && (
          <ul className="mt-4 space-y-2">
            {course.details.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-body-sm text-neutral-600"
              >
                <span className="mt-0.5 text-orange-500">
                  <FacultyIcon name="check" size={12} />
                </span>
                {item}
              </li>
            ))}
          </ul>
        )}
      </div>

      {course.modules && course.modules.length > 0 && (
        <div>
          <SectionHeaderV2
            badge="SYLLABUS"
            title="Curriculum / Modules"
            className="!mb-6"
          />
          <CourseCurriculumAccordion modules={course.modules} />
        </div>
      )}
    </section>
  );
}
