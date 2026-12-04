import { ChevronRight, PackagePlus } from "lucide-react";
import { cn } from "@/lib/utils";

/** Matches `id="package-addons"` above Overview on the course detail page. */
const PACKAGE_ADDONS_HREF = "#package-addons";

type PackageAddonsCtaProps = {
  /** Sellable add-ons remaining for this package. */
  availableCount: number;
  /** Total linked add-ons (including owned). */
  totalCount: number;
  className?: string;
};

/**
 * Compact purchase-card teaser that scrolls to the add-ons section.
 * Hidden when the package has no add-ons.
 */
export function PackageAddonsCta({
  availableCount,
  totalCount,
  className,
}: PackageAddonsCtaProps) {
  if (totalCount <= 0) return null;

  const countLabel =
    availableCount > 0
      ? `${availableCount} add-on${availableCount === 1 ? "" : "s"} available`
      : `${totalCount} add-on${totalCount === 1 ? "" : "s"} linked`;

  const line =
    availableCount > 0
      ? "Optional extras you can add at checkout."
      : "See what is linked to this package.";

  return (
    <a
      href={PACKAGE_ADDONS_HREF}
      className={cn(
        "group flex w-full items-center gap-3 rounded-md border border-dashed border-orange-400 bg-orange-50/60 px-3 py-2.5 text-left transition-colors hover:bg-orange-50",
        className
      )}
    >
      <span
        aria-hidden
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-orange-500/10 text-orange-600"
      >
        <PackagePlus className="size-4" strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-body-sm font-semibold text-orange-600">
          {countLabel}
        </span>
        <span className="mt-0.5 block text-caption text-neutral-600">{line}</span>
      </span>
      <span className="inline-flex shrink-0 items-center gap-0.5 text-caption font-semibold text-orange-600">
        View
        <ChevronRight
          className="size-3.5 transition-transform group-hover:translate-x-0.5"
          aria-hidden
        />
      </span>
    </a>
  );
}
