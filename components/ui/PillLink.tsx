import Link from "next/link";

type Variant = "dark" | "light" | "ghost-dark";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  // Black pill (like the Apple Pay button in the reference)
  dark: "bg-ink text-white shadow-[0_12px_30px_-12px_rgb(11_13_18/0.6),inset_0_1px_0_rgb(255_255_255/0.14)] hover:bg-ink-2",
  light: "bg-white text-ink ring-1 ring-ink/10 shadow-[0_10px_30px_-14px_rgb(15_23_42/0.35)] hover:ring-ink/20",
  "ghost-dark": "bg-white/10 text-white ring-1 ring-white/25 hover:bg-white/15",
};

const sizes: Record<Size, string> = {
  sm: "h-10 px-4 text-sm",
  md: "h-12 px-6 text-[15px]",
  lg: "min-h-14 px-7 py-2.5 text-base sm:text-[17px]",
};

type PillLinkProps = {
  href: string;
  children: React.ReactNode;
  sub?: string;
  variant?: Variant;
  size?: Size;
  className?: string;
};

/** Pill CTA. Hover/press use transform only. */
export function PillLink({ href, children, sub, variant = "dark", size = "md", className = "" }: PillLinkProps) {
  return (
    <Link
      href={href}
      prefetch={false}
      className={`inline-flex select-none flex-col items-center justify-center rounded-full font-semibold tracking-[-0.01em] outline-none transition-[transform,background-color] duration-200 ease-out hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] focus-visible:ring-4 focus-visible:ring-turmeric/60 ${variants[variant]} ${sizes[size]} ${className}`}
    >
      <span className="inline-flex items-center gap-2 leading-tight">{children}</span>
      {sub && <span className="text-xs font-medium leading-tight opacity-60">{sub}</span>}
    </Link>
  );
}
