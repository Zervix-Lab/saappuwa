"use client";

/**
 * 6-digit code as six boxes. It is ONE real input stretched invisibly over the
 * boxes, so paste, phone autofill (one-time-code) and screen readers just work.
 */
export function CodeInput({ id, value, onChange, label, invalid }: { id: string; value: string; onChange: (v: string) => void; label: string; invalid?: boolean }) {
  const digits = value.padEnd(6, " ").slice(0, 6).split("");
  return (
    <div className="group relative">
      <div aria-hidden className="grid grid-cols-6 gap-2">
        {digits.map((d, i) => {
          const active = i === Math.min(value.length, 5);
          return (
            <span
              key={i}
              className={`grid aspect-[4/5] place-items-center rounded-2xl bg-white text-2xl font-extrabold ring-1 transition-[box-shadow,transform] duration-200 ${
                invalid ? "ring-2 ring-chili/60" : "ring-ink/12"
              } ${active ? "group-has-[:focus]:scale-105 group-has-[:focus]:ring-2 group-has-[:focus]:ring-turmeric" : ""}`}
            >
              {d.trim() || <span className="size-1.5 rounded-full bg-ink/15" />}
            </span>
          );
        })}
      </div>
      <input
        id={id}
        aria-label={label}
        className="absolute inset-0 h-full w-full cursor-text opacity-0"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        maxLength={6}
        aria-invalid={invalid || undefined}
        required
      />
    </div>
  );
}
