"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

interface HoverTooltipProps {
  label: string;
  children: ReactNode;
  className?: string;
  tooltipClassName?: string;
}

const GAP = 8;
const ESTIMATED_TIP_HEIGHT = 36;

type Placement = "above" | "below";

/**
 * Custom hover/focus tooltip for controls (replaces native `title`).
 * Portaled so parent overflow cannot clip it.
 */
export function HoverTooltip({
  label,
  children,
  className,
  tooltipClassName,
}: HoverTooltipProps) {
  const tipId = useId();
  const triggerRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    placement: Placement;
  } | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const updateCoords = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const tipWidth = tipRef.current?.offsetWidth ?? 160;
    let left = rect.left + rect.width / 2 - tipWidth / 2;
    left = Math.min(
      Math.max(8, left),
      window.innerWidth - tipWidth - 8
    );

    const tipHeight =
      tipRef.current?.offsetHeight && tipRef.current.offsetHeight > 0
        ? tipRef.current.offsetHeight
        : ESTIMATED_TIP_HEIGHT;
    const spaceAbove = rect.top;
    const spaceBelow = window.innerHeight - rect.bottom;
    const need = tipHeight + GAP;
    const placement: Placement =
      spaceAbove >= need || spaceAbove >= spaceBelow ? "above" : "below";

    setCoords({
      top:
        placement === "above" ? rect.top - GAP : rect.bottom + GAP,
      left,
      placement,
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updateCoords();
  }, [open, label, updateCoords]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onReposition = () => updateCoords();
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onReposition, true);
    window.addEventListener("resize", onReposition);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onReposition, true);
      window.removeEventListener("resize", onReposition);
    };
  }, [open, updateCoords]);

  if (!label.trim()) {
    return <>{children}</>;
  }

  const tooltip =
    mounted && open && coords
      ? createPortal(
          <span
            ref={tipRef}
            id={tipId}
            role="tooltip"
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              transform:
                coords.placement === "above"
                  ? "translateY(-100%)"
                  : undefined,
            }}
            className={cn(
              "z-80 whitespace-nowrap rounded-lg border border-white/15 bg-[#1a0f08] px-2.5 py-1.5 text-[12px] font-medium leading-none text-[#f5ebe3] shadow-lg",
              tooltipClassName
            )}
          >
            {label}
          </span>,
          document.body
        )
      : null;

  return (
    <span
      ref={triggerRef}
      className={cn("relative inline-flex", className)}
      onMouseEnter={() => {
        updateCoords();
        setOpen(true);
      }}
      onMouseLeave={() => setOpen(false)}
      onFocusCapture={() => {
        updateCoords();
        setOpen(true);
      }}
      onBlurCapture={() => setOpen(false)}
    >
      <span aria-describedby={open ? tipId : undefined} className="inline-flex">
        {children}
      </span>
      {tooltip}
    </span>
  );
}
