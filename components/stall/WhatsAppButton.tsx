"use client";

import type { ReactNode } from "react";
import { logClickAction } from "@/app/actions/click";

/**
 * A plain link to wa.me (works without JS). On tap it also logs a click
 * (fire-and-forget server action) — new tab, so this page stays alive
 * long enough for the request to finish.
 */
export function WhatsAppButton({
  href,
  stallId,
  itemId,
  track = true,
  className,
  children,
}: {
  href: string;
  stallId: string;
  itemId?: string;
  track?: boolean;
  className: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => {
        if (track) void logClickAction(stallId, itemId ?? null).catch(() => {});
      }}
      className={className}
    >
      {children}
    </a>
  );
}
