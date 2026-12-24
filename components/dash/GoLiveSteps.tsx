/**
 * "Choose → pay → live" progress, shown while a shop isn't live yet.
 * `current` is the step the seller is on (0-based); earlier steps show a tick.
 */
export function GoLiveSteps({ steps, current, label }: { steps: readonly string[]; current: number; label: string }) {
  return (
    <ol aria-label={label} data-testid="golive-steps" className="grid grid-cols-3 gap-2">
      {steps.map((s, i) => {
        const done = i < current;
        const now = i === current;
        return (
          <li key={s} aria-current={now ? "step" : undefined} className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${
                  done ? "bg-wa-dark text-white" : now ? "bg-ink text-white ring-4 ring-turmeric/40" : "bg-white text-ink/45 ring-1 ring-ink/10"
                }`}
                aria-hidden
              >
                {done ? (
                  <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m5 12 4.5 4.5L19 7" />
                  </svg>
                ) : (
                  i + 1
                )}
              </span>
              <span className={`h-0.5 flex-1 rounded-full ${i === steps.length - 1 ? "hidden" : done ? "bg-wa-dark" : "bg-ink/10"}`} aria-hidden />
            </div>
            <p className={`mt-1.5 pr-1 text-xs font-semibold leading-snug ${now ? "text-ink" : done ? "text-ink/70" : "text-ink/45"}`}>{s}</p>
          </li>
        );
      })}
    </ol>
  );
}
