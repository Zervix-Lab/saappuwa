"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavItem = { href: string; label: string; badge?: number };

/** Horizontal, scrollable on phones. Super-admin links are only passed in for super admins. */
export function AdminNav({ items }: { items: NavItem[] }) {
  const path = usePathname().replace(/^\/si(?=\/|$)/, "");
  return (
    <nav aria-label="Admin" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
      <ul className="flex w-max gap-1 whitespace-nowrap rounded-full bg-white p-1 shadow-[0_10px_30px_-22px_rgb(15_23_42/0.5)] ring-1 ring-ink/5">
        {items.map((it) => {
          const active = it.href === "/admin" ? path === "/admin" : path.startsWith(it.href);
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={`press inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors ${active ? "bg-ink text-white" : "text-ink/65 hover:bg-bg hover:text-ink"}`}
              >
                {it.label}
                {!!it.badge && <span className={`rounded-full px-1.5 text-xs ${active ? "bg-white/20" : "bg-turmeric text-ink"}`}>{it.badge}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
