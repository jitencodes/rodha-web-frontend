import Image from "next/image";
import { Container } from "@/components/layout/Container";
import { HeroVideoEmbed } from "@/components/sections/home/HeroVideoEmbed";
import { Breadcrumb, type BreadcrumbItem } from "@/components/ui/Breadcrumb";
import { cn } from "@/lib/utils";

interface ListingHeroSectionProps {
  breadcrumb: BreadcrumbItem[];
  eyebrow?: string | null;
  title: string;
  accent?: string | null;
  subtitle?: string | null;
  imageSrc?: string | null;
  imageAlt?: string;
  videoId?: string | null;
  imageClassName?: string;
  /** `section` matches the category hero: image sits in the container grid. */
  imageLayout?: "overlay" | "section";
  className?: string;
}

export function ListingHeroSection({
  breadcrumb,
  eyebrow,
  title,
  accent,
  subtitle,
  imageSrc,
  imageAlt,
  videoId,
  imageClassName,
  imageLayout = "overlay",
  className,
}: ListingHeroSectionProps) {
  const eyebrowText = eyebrow?.trim() || "";
  const accentText = accent?.trim() || "";
  const subtitleText = subtitle?.trim() || "";
  const hasYoutube = Boolean(videoId?.trim());
  const hasImage = Boolean(imageSrc?.trim()) && !hasYoutube;
  const hasMedia = hasYoutube || hasImage;
  const mediaAlt = imageAlt?.trim() || title;

  const copy = (
    <>
      <Breadcrumb className="py-0 pb-4 md:pb-5" items={breadcrumb} />
      <div className="max-w-xl lg:max-w-none">
        {eyebrowText ? (
          <p className="text-body-sm uppercase tracking-wider text-orange-400 font-semibold mb-2">
            {eyebrowText}
          </p>
        ) : null}
        <h1 className="text-[26px] sm:text-[38px] md:text-[42px] font-montserrat font-bold leading-[1.15] tracking-tight text-text-primary">
          {title}
          {accentText ? (
            <>
              {" "}
              <span className="text-orange-500">{accentText}</span>
            </>
          ) : null}
        </h1>
        {subtitleText ? (
          <p className="mt-4 max-w-md text-body-lg text-text-secondary leading-relaxed">
            {subtitleText}
          </p>
        ) : null}
      </div>
    </>
  );

  let sectionMedia = null;
  if (hasYoutube && videoId) {
    sectionMedia = <HeroVideoEmbed videoId={videoId} />;
  } else if (hasImage && imageSrc) {
    sectionMedia = (
      <div className="relative aspect-video w-full overflow-hidden rounded-[6px] border border-white/10 bg-bg-tertiary shadow-lg">
        <Image
          src={imageSrc}
          alt={mediaAlt}
          fill
          className={cn("object-cover", imageClassName)}
          sizes="(max-width: 1024px) 100vw, 50vw"
          fetchPriority="high"
        />
      </div>
    );
  }

  if (imageLayout === "section") {
    return (
      <section
        className={cn("relative overflow-hidden bg-bg-primary", className)}
      >
        <div
          className="pointer-events-none absolute -right-24 top-0 h-72 w-72 rounded-full bg-orange-500/15 blur-3xl"
          aria-hidden
        />
        <Container className="relative z-10 py-6 md:py-8 lg:pt-10 lg:pb-28">
          <div
            className={cn(
              "grid min-h-[380px] grid-cols-1 items-center gap-6 lg:min-h-[426px] lg:gap-8 xl:gap-10",
              hasMedia ? "lg:grid-cols-12" : "lg:grid-cols-1"
            )}
          >
            <div className={hasMedia ? "lg:col-span-6" : undefined}>{copy}</div>
            {hasMedia ? (
              <div className="lg:col-span-6">{sectionMedia}</div>
            ) : null}
          </div>
        </Container>
      </section>
    );
  }

  return (
    <section
      className={cn(
        "relative overflow-hidden bg-bg-primary min-h-[380px] md:min-h-[530px]",
        className
      )}
    >
      <div
        className="pointer-events-none absolute -right-24 top-0 h-72 w-72 rounded-full bg-orange-500/15 blur-3xl"
        aria-hidden
      />

      {hasImage && imageSrc ? (
        <div className="pointer-events-none absolute bottom-0 right-0 hidden h-[62%] w-[28%] lg:block xl:h-[66%] xl:w-[30%]">
          <Image
            src={imageSrc}
            alt={mediaAlt}
            fill
            className={cn(
              "object-contain object-right-bottom",
              imageClassName
            )}
            sizes="42vw"
            fetchPriority="high"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to right, var(--bg-primary) 0%, rgba(10,10,10,0.7) 20%, transparent 50%)",
            }}
          />
        </div>
      ) : null}

      <Container className="relative z-10 py-6 md:py-8 lg:py-10 lg:min-h-[460px] flex flex-col justify-center">
        <Breadcrumb className="py-0 pb-4 md:pb-5" items={breadcrumb} />

        <div className="max-w-xl lg:max-w-lg">
          {eyebrowText ? (
            <p className="text-body-sm uppercase tracking-wider text-orange-400 font-semibold mb-2">
              {eyebrowText}
            </p>
          ) : null}
          <h1 className="text-[26px] sm:text-[38px] md:text-[42px] font-montserrat font-bold leading-[1.15] tracking-tight text-text-primary">
            {title}
            {accentText ? (
              <>
                {" "}
                <span className="text-orange-500">{accentText}</span>
              </>
            ) : null}
          </h1>
          {subtitleText ? (
            <p className="mt-4 max-w-md text-body-lg text-text-secondary leading-relaxed">
              {subtitleText}
            </p>
          ) : null}
        </div>
      </Container>
    </section>
  );
}
