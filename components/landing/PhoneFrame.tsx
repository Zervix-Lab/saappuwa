/**
 * Titanium phone, sized in em (21em × 43em) so it scales with its container's
 * font-size. The screen is 19.2em × 41.2em; children are positioned in that box.
 */
export function PhoneFrame({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`relative h-[43em] w-[21em] rounded-[3.6em] p-[0.35em] ${className}`}
      style={{
        background: "linear-gradient(150deg,#f3f5f8 0%,#aab1bc 22%,#eef1f4 48%,#9aa2ad 74%,#e6e9ee 100%)",
        boxShadow: "0 2.6em 4em -1.4em rgb(15 23 42 / .45), 0 .8em 1.6em -.6em rgb(15 23 42 / .25)",
      }}
    >
      {/* side buttons */}
      <span className="absolute -left-[0.18em] top-[9em] h-[2.6em] w-[0.22em] rounded-l bg-[#9aa2ad]" />
      <span className="absolute -left-[0.18em] top-[12.6em] h-[4.2em] w-[0.22em] rounded-l bg-[#9aa2ad]" />
      <span className="absolute -right-[0.18em] top-[11em] h-[6em] w-[0.22em] rounded-r bg-[#9aa2ad]" />
      <div className="h-full w-full rounded-[3.25em] bg-ink p-[0.55em]">
        <div className="relative h-full w-full overflow-hidden rounded-[2.75em] bg-white text-ink">
          {children}
          {/* dynamic island */}
          <span className="absolute left-1/2 top-[0.8em] z-30 h-[1.75em] w-[6.2em] -translate-x-1/2 rounded-full bg-ink" />
          {/* glass glare */}
          <span className="pointer-events-none absolute inset-0 z-30 bg-[linear-gradient(115deg,rgb(255_255_255/0.22)_0%,rgb(255_255_255/0)_38%)]" />
        </div>
      </div>
    </div>
  );
}

/** iOS-style status bar for the screen (em units). */
export function StatusBar({ dark = false }: { dark?: boolean }) {
  return (
    <div className={`absolute inset-x-0 top-0 z-20 flex h-[3.3em] items-center justify-between px-[2em] pt-[0.3em] text-[1.05em] font-semibold ${dark ? "text-white" : "text-ink"}`}>
      <span>9:41</span>
      <span className="flex items-center gap-[0.3em]">
        <span className="flex items-end gap-[0.12em]">
          {[0.35, 0.5, 0.65, 0.8].map((h) => (
            <span key={h} className="w-[0.22em] rounded-sm bg-current" style={{ height: `${h}em` }} />
          ))}
        </span>
        <span className="h-[0.75em] w-[1.5em] rounded-[0.22em] border border-current p-[0.08em]">
          <span className="block h-full w-3/4 rounded-[0.1em] bg-current" />
        </span>
      </span>
    </div>
  );
}
