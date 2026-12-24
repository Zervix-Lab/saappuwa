type RevealProps = {
  children: React.ReactNode;
  className?: string;
  /** stagger step (0, 1, 2…): starts the reveal slightly later in the scroll */
  delay?: number;
  as?: "div" | "li";
};

/**
 * Scroll-triggered fade/slide in pure CSS (scroll-driven animation on a
 * view() timeline, see .reveal in globals.css). Server component, zero JS,
 * runs on the compositor. Browsers without scroll timelines show the content
 * immediately.
 */
export function Reveal({ children, className = "", delay = 0, as = "div" }: RevealProps) {
  const Tag = as;
  return (
    <Tag className={`reveal ${className}`} style={delay ? ({ "--rd": delay * 10 } as React.CSSProperties) : undefined}>
      {children}
    </Tag>
  );
}
