import type { ReactNode } from "react";
import Link from "next/link";
import { Megaphone, MessagesSquare } from "lucide-react";
import { SectionHeaderV2 } from "@/components/sections/SectionHeaderV2";
import type { PackageCommunityRefViewModel } from "@/lib/api/modules/packages/mapper";
import { forumSpacePath } from "@/lib/forum/paths";
import { cn } from "@/lib/utils";

type PackageCommunitiesSectionProps = {
  groups?: PackageCommunityRefViewModel[];
  channels?: PackageCommunityRefViewModel[];
  className?: string;
};

function CommunityList({
  title,
  items,
  kind,
  icon,
}: {
  title: string;
  items: PackageCommunityRefViewModel[];
  kind: "study-group" | "channel";
  icon: ReactNode;
}) {
  if (items.length === 0) return null;
  return (
    <div>
      <p className="mb-3 flex items-center gap-2 text-caption font-semibold uppercase tracking-wider text-neutral-500">
        <span className="inline-flex size-7 items-center justify-center rounded-full bg-orange-500/10 text-orange-500">
          {icon}
        </span>
        {title}
      </p>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {items.map((item) => (
          <li key={`${kind}-${item.id}`}>
            <Link
              href={forumSpacePath(kind, item.id)}
              className="flex items-center gap-3 rounded-[6px] border border-section-beige bg-white px-4 py-3 text-body font-medium text-neutral-800 transition-colors hover:border-orange-500/40 hover:text-orange-600"
            >
              {item.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Package detail: linked discussion groups + channels (`{ id, name }`). */
export function PackageCommunitiesSection({
  groups = [],
  channels = [],
  className,
}: PackageCommunitiesSectionProps) {
  if (groups.length === 0 && channels.length === 0) return null;

  const total = groups.length + channels.length;

  return (
    <div
      id="package-communities"
      className={cn("scroll-mt-24", className)}
    >
      <SectionHeaderV2
        badge="COMMUNITY"
        title="Groups & Channels"
        subtitle={
          total === 1
            ? "Included with this package"
            : `${total} spaces included with this package`
        }
        className="!mb-6"
      />
      <div className="space-y-6">
        <CommunityList
          title="Discussion groups"
          items={groups}
          kind="study-group"
          icon={<MessagesSquare size={14} aria-hidden />}
        />
        <CommunityList
          title="Channels"
          items={channels}
          kind="channel"
          icon={<Megaphone size={14} aria-hidden />}
        />
      </div>
    </div>
  );
}
