"use client";

import { useState } from "react";

/** Copies `text` (account numbers, links). Falls back silently if the clipboard is blocked. */
export function CopyButton({ text, label, done }: { text: string; label: string; done: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setOk(true);
          setTimeout(() => setOk(false), 1500);
        } catch {
          /* clipboard unavailable (old browser / insecure context) */
        }
      }}
      className="shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-ink/12 hover:bg-bg"
    >
      {ok ? `✓ ${done}` : label}
    </button>
  );
}
