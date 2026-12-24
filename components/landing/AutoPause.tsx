"use client";

import { useEffect, useRef } from "react";

/**
 * Pauses the CSS animations inside (phone video loop, tunnel) while the block
 * is off-screen, so nothing composites when nobody is looking.
 * Writes a data attribute directly: no React state, no re-render.
 */
export function AutoPause({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) el.removeAttribute("data-paused");
      else el.setAttribute("data-paused", "");
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
