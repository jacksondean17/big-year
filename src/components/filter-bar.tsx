"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Toolbar that sticks under the site header on md+. Its backdrop only paints
 * while actually stuck (data-stuck), so at rest it blends into the page
 * background instead of showing as a tinted band with a stray border.
 */
export function FilterBar({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const headerH =
      parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 60;
    // The sentinel sits just above the bar; once it scrolls under the header,
    // the bar has reached its sticky position.
    const io = new IntersectionObserver(
      ([entry]) =>
        setStuck(!entry.isIntersecting && entry.boundingClientRect.top < headerH + 1),
      { rootMargin: `-${headerH + 1}px 0px 0px 0px`, threshold: 0 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <>
      <div ref={sentinelRef} aria-hidden="true" className="h-px -mb-px" />
      <div className={cn("filter-bar", className)} data-stuck={stuck || undefined}>
        {children}
      </div>
    </>
  );
}
