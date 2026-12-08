"use client";

import React, { useRef, useState, useCallback, useEffect } from "react";
import { cn } from "@/lib/utils";

interface CarouselProps {
  children: React.ReactNode;
  className?: string;
  showArrows?: boolean;
  itemClassName?: string;
  autoPlay?: boolean;
  autoPlayInterval?: number;
  /** Optional. Defaults to current behaviour. */
  itemsPerView?: number;
  /** Enables mouse/pointer dragging in addition to native touch scrolling. */
  draggable?: boolean;
  /**
   * When content fits without overflow, center items in the track
   * (e.g. home category cards on mid-width screens).
   */
  centerWhenNotScrollable?: boolean;
  /**
   * Infinite wrap for autoplay / arrows (best with `itemsPerView={1}`).
   * At the last slide, next continues to the first without rewinding.
   */
  loop?: boolean;
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      "a, button, input, select, textarea, label, [role='button'], [role='link'], [data-carousel-ignore]"
    )
  );
}

export function Carousel({
  children,
  className,
  showArrows = true,
  itemClassName,
  autoPlay = false,
  autoPlayInterval = 5000,
  itemsPerView,
  draggable = true,
  centerWhenNotScrollable = false,
  loop = false,
}: CarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [fitsWithoutScroll, setFitsWithoutScroll] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isDocumentHidden, setIsDocumentHidden] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragRef = useRef({
    active: false,
    dragging: false,
    pointerId: -1,
    startX: 0,
    startScrollLeft: 0,
  });
  const suppressClickRef = useRef(false);
  const childArray = React.Children.toArray(children);
  const childCount = childArray.length;
  const canLoop = loop && childCount > 1;

  const updateArrows = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    // Sub-pixel / gap rounding often leaves 1–2px “overflow” with nothing to scroll.
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const epsilon = 2;
    const fits = maxScroll <= epsilon;
    setFitsWithoutScroll(fits);
    if (canLoop && !fits) {
      setCanScrollLeft(true);
      setCanScrollRight(true);
      return;
    }
    setCanScrollLeft(el.scrollLeft > epsilon);
    setCanScrollRight(maxScroll > epsilon && el.scrollLeft < maxScroll - epsilon);
  }, [canLoop]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    updateArrows();
    const handleScroll = () => {
      updateArrows();
      if (!autoPlay) return;
      setIsPaused(true);
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = setTimeout(() => setIsPaused(false), 1200);
    };
    el.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", updateArrows);
    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => updateArrows())
        : null;
    resizeObserver?.observe(el);
    // Children width changes after fonts / images / reveal settle.
    Array.from(el.children).forEach((child) => {
      if (child instanceof Element) resizeObserver?.observe(child);
    });
    return () => {
      el.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", updateArrows);
      resizeObserver?.disconnect();
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, [autoPlay, childCount, updateArrows]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);
    const timeout = window.setTimeout(updatePreference, 0);
    mediaQuery.addEventListener("change", updatePreference);
    return () => {
      window.clearTimeout(timeout);
      mediaQuery.removeEventListener("change", updatePreference);
    };
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsDocumentHidden(document.hidden);
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  const stepAmount = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return 0;
    const firstChild = el.firstElementChild as HTMLElement | null;
    if (itemsPerView === 1) return el.clientWidth;
    if (firstChild) return firstChild.offsetWidth + 20;
    return el.clientWidth * 0.8;
  }, [itemsPerView]);

  const scroll = useCallback(
    (dir: "left" | "right") => {
      const el = scrollRef.current;
      if (!el) return;
      const amount = stepAmount();
      if (!amount) return;

      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      const epsilon = 2;

      if (canLoop) {
        if (dir === "right" && el.scrollLeft >= maxScroll - epsilon) {
          // Jump without animating backwards, then advance to the next cycle start.
          el.scrollTo({ left: 0, behavior: "auto" });
          return;
        }
        if (dir === "left" && el.scrollLeft <= epsilon) {
          el.scrollTo({ left: maxScroll, behavior: "auto" });
          return;
        }
      }

      el.scrollBy({
        left: dir === "left" ? -amount : amount,
        behavior: "smooth",
      });
    },
    [canLoop, stepAmount]
  );

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const el = scrollRef.current;
      if (
        !draggable ||
        !el ||
        event.pointerType === "touch" ||
        event.button !== 0 ||
        isInteractiveTarget(event.target)
      ) {
        return;
      }

      dragRef.current = {
        active: true,
        dragging: false,
        pointerId: event.pointerId,
        startX: event.clientX,
        startScrollLeft: el.scrollLeft,
      };
      suppressClickRef.current = false;
    },
    [draggable]
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const el = scrollRef.current;
      if (!el || !dragRef.current.active) return;

      const delta = event.clientX - dragRef.current.startX;
      if (!dragRef.current.dragging) {
        if (Math.abs(delta) <= 6) return;
        dragRef.current.dragging = true;
        suppressClickRef.current = true;
        el.setPointerCapture(dragRef.current.pointerId);
        setIsDragging(true);
      }

      el.scrollLeft = dragRef.current.startScrollLeft - delta;
      event.preventDefault();
    },
    []
  );

  const endPointerDrag = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const el = scrollRef.current;
      if (!el || !dragRef.current.active) return;

      const wasDragging = dragRef.current.dragging;
      if (
        wasDragging &&
        el.hasPointerCapture(dragRef.current.pointerId)
      ) {
        el.releasePointerCapture(dragRef.current.pointerId);
      }
      dragRef.current.active = false;
      dragRef.current.dragging = false;
      setIsDragging(false);

      if (wasDragging || suppressClickRef.current) {
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 0);
      }
    },
    []
  );

  useEffect(() => {
    if (!autoPlay || prefersReducedMotion || isPaused || isDocumentHidden) return;
    if (childCount <= 1) return;

    const interval = window.setInterval(() => {
      scroll("right");
    }, autoPlayInterval);

    return () => window.clearInterval(interval);
  }, [
    autoPlay,
    autoPlayInterval,
    childCount,
    isDocumentHidden,
    isPaused,
    prefersReducedMotion,
    scroll,
  ]);

  const showLeft = showArrows && (canLoop ? childCount > 1 : canScrollLeft);
  const showRight = showArrows && (canLoop ? childCount > 1 : canScrollRight);

  return (
    <div
      className={cn("relative group/carousel", className)}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
    >
      {showLeft ? (
        <button
          type="button"
          onClick={() => scroll("left")}
          className={cn(
            "absolute left-0 top-1/2 z-10 hidden h-10 w-10 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white text-brand-orange shadow-sm backdrop-blur-sm transition-all hover:border-orange-500/40 hover:text-orange-400 md:flex"
          )}
          aria-label="Previous"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      ) : null}
      {showRight ? (
        <button
          type="button"
          onClick={() => scroll("right")}
          className={cn(
            "absolute right-0 top-1/2 z-10 hidden h-10 w-10 translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white text-brand-orange shadow-sm backdrop-blur-sm transition-all hover:border-orange-500/40 hover:text-orange-400 md:flex"
          )}
          aria-label="Next"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      ) : null}

      <div
        ref={scrollRef}
        className={cn(
          "flex gap-5 overflow-x-auto scroll-smooth scrollbar-hide py-1.5",
          "snap-x snap-mandatory cursor-grab [touch-action:pan-x_pan-y]",
          isDragging && "cursor-grabbing scroll-auto snap-none select-none",
          centerWhenNotScrollable && fitsWithoutScroll && "justify-center",
          itemClassName
        )}
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endPointerDrag}
        onPointerCancel={endPointerDrag}
        onClickCapture={(event) => {
          if (!suppressClickRef.current) return;
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        {itemsPerView
          ? childArray.map((child, index) => (
              <div
                key={index}
                className="shrink-0 snap-start"
                style={{
                  width: `${100 / itemsPerView}%`,
                  flex: `0 0 ${100 / itemsPerView}%`,
                }}
              >
                {child}
              </div>
            ))
          : children}
      </div>
    </div>
  );
}
