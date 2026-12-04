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
}: CarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isDocumentHidden, setIsDocumentHidden] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(true);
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
  const childCount = React.Children.count(children);

  const updateArrows = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    // Sub-pixel / gap rounding often leaves 1–2px “overflow” with nothing to scroll.
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const epsilon = 2;
    setCanScrollLeft(el.scrollLeft > epsilon);
    setCanScrollRight(maxScroll > epsilon && el.scrollLeft < maxScroll - epsilon);
  }, []);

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

  const scroll = useCallback(
    (dir: "left" | "right") => {
      const el = scrollRef.current;
      if (!el) return;
      const firstChild = el.firstElementChild as HTMLElement | null;

      const amount =
        itemsPerView === 1
          ? el.clientWidth
          : firstChild
            ? firstChild.offsetWidth + 20
            : el.clientWidth * 0.8;
      el.scrollBy({
        left: dir === "left" ? -amount : amount,
        behavior: "smooth",
      });
    },
    [itemsPerView]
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

    const interval = window.setInterval(() => {
      const el = scrollRef.current;
      if (!el) return;

      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      const isAtEnd = maxScroll <= 2 || el.scrollLeft >= maxScroll - 2;
      if (isAtEnd) {
        el.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        scroll("right");
      }
    }, autoPlayInterval);

    return () => window.clearInterval(interval);
  }, [
    autoPlay,
    autoPlayInterval,
    isDocumentHidden,
    isPaused,
    prefersReducedMotion,
    scroll,
  ]);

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
      {showArrows && canScrollLeft ? (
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
      {showArrows && canScrollRight ? (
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
          ? Array.from(React.Children.toArray(children)).map((child, index) => (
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
