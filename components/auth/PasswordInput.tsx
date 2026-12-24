"use client";

import { useState } from "react";
import { inputCls } from "@/components/dash/ui";

/** Password field with a Show/Hide toggle (easier than a "confirm password" box on phones). */
export function PasswordInput({
  id,
  value,
  onChange,
  autoComplete,
  show,
  hide,
  invalid,
  describedBy,
  withIcon,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete: "current-password" | "new-password";
  show: string;
  hide: string;
  invalid?: boolean;
  describedBy?: string;
  /** Leave room for a leading icon (register form). */
  withIcon?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        className={`${inputCls} pr-24 ${withIcon ? "py-3.5 pl-12" : ""}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        maxLength={128}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        required
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-controls={id}
        aria-pressed={visible}
        className="absolute inset-y-1.5 right-1.5 rounded-xl px-3 text-sm font-semibold text-ink/65 hover:bg-bg hover:text-ink"
      >
        {visible ? hide : show}
      </button>
    </div>
  );
}
