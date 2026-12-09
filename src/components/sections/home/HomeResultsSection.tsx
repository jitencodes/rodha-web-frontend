"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Container } from "@/components/layout/Container";
import { TopperCardV2 } from "@/components/cards/TopperCardV2";
import { Carousel } from "@/components/ui/Carousel";
import { ClampTooltip } from "@/components/ui/ClampTooltip";
import { InfiniteMarquee } from "@/components/ui/infiniteMarquee";
import { RevealGroup } from "@/components/ui/RevealGroup";
import { SectionHeaderV2 } from "../SectionHeaderV2";
import type { HomeResultBannerViewModel } from "@/lib/api/modules/home/types";

interface HomeResultsSectionProps {
  resultBanners?: HomeResultBannerViewModel[];
}

export function HomeResultsSection({
  resultBanners = [],
}: HomeResultsSectionProps) {
  if (resultBanners.length === 0) return null;

  return (
    <section
      id="results"
      data-home-zone="results"
      className="home-section-spacing relative overflow-hidden bg-white"
    >
      <Container>
        <SectionHeaderV2
          title={"Results that speak for themselves."}
          className="mx-auto lg:!mb-10"
          align="center"
          badge="Real students. Real success."
        />

        <RevealGroup>
          <Carousel
            itemsPerView={1}
            className="mt-12"
            itemClassName="w-full shrink-0 snap-center"
            autoPlay
            autoPlayInterval={3000}
            loop
          >
            {resultBanners.map((banner) => (
              <div key={banner.id} className="w-full reveal-child">
                <div
                  className={`
                    relative
                    overflow-hidden
                    rounded-2xl md:rounded-[32px]
                    border
                    border-[#FFEAD6]
                    px-4 md:px-8
                    py-4 md:py-8
                    lg:px-12
                    lg:py-10
                    bg-[#FFF3E8]
                  `}
                >
                  <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute -top-32 right-0 h-[500px] w-[500px] rounded-full bg-orange-500/10 blur-[120px]" />
                    <div className="absolute bottom-0 left-0 h-[300px] w-[300px] rounded-full bg-orange-600/5 blur-[100px]" />
                  </div>

                  <div className="relative z-10 grid gap-10 lg:flex items-center h-full">
                    <div
                      className="max-w-[330px]"
                      onPointerDown={(event) => event.stopPropagation()}
                    >
                      <span
                        className={`
                          inline-flex
                          rounded-full
                          bg-[#F06B23]
                          border
                          px-4
                          py-2
                          text-[10px] md:text-xs
                          font-semibold
                          uppercase
                          tracking-[0.18em]
                          text-white/90
                          btn-outlined-premium premium-border-glow glow-accent-orange
                        `}
                      >
                        {banner.badge}
                      </span>

                      <h3 className="mt-4 sm:mt-8 text-black font-montserrat leading-[0.95] flex md:items-center md:gap-3 sm:flex-col sm:flex-row lg:items-start gap-1 lg:gap-1.5 lg:flex-col font-medium">
                        <span className="text-3xl md:text-5xl">
                          {banner.title}
                        </span>
                        {banner.highlight ? (
                          <span className="text-3xl md:text-5xl">
                            {banner.highlight}
                          </span>
                        ) : null}
                      </h3>

                      {banner.subtitle ? (
                        <p className="mt-1 sm:mt-4 text-xl font-semibold text-black">
                          {banner.subtitle}
                        </p>
                      ) : null}

                      {banner.description ? (
                        <div className="mt-4">
                          <ClampTooltip
                            text={banner.description}
                            lines={2}
                            className="text-base leading-7 text-[#727272]"
                          />
                        </div>
                      ) : null}

                      <Link
                        href={banner.href}
                        className="btn-primary-premium premium-border-glow glow-accent-orange mt-8 inline-flex h-10 items-center justify-center gap-2 rounded-md bg-orange-500 px-5 text-body font-semibold text-white transition-all duration-200 hover:-translate-y-px hover:bg-orange-600 hover:shadow-orange active:translate-y-0 active:bg-orange-700"
                      >
                        {banner.cta}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>

                    <div
                      className="min-w-0 flex-1 overflow-hidden"
                      onPointerDown={(event) => event.stopPropagation()}
                    >
                      <InfiniteMarquee
                        speed={32}
                        direction="left"
                        gap={20}
                        pauseOnHover={false}
                      >
                        {banner.toppers.map((topper) => (
                          <TopperCardV2 key={topper.id} topper={topper} />
                        ))}
                      </InfiniteMarquee>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </Carousel>
        </RevealGroup>
      </Container>
    </section>
  );
}
