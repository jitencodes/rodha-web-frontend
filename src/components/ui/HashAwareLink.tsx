"use client";

import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";

import { scrollToSamePageHash } from "@/lib/hash-scroll";

interface HashAwareLinkProps {
  href: string;
  className?: string;
  children: ReactNode;
}

/** Internal link that re-scrolls when the URL hash is already the target. */
export function HashAwareLink({ href, className, children }: HashAwareLinkProps) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (scrollToSamePageHash(href)) {
      event.preventDefault();
    }
  }

  return (
    <Link href={href} className={className} onClick={handleClick}>
      {children}
    </Link>
  );
}
