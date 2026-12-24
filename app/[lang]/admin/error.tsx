"use client";

import { useEffect } from "react";
import { btnPrimary, cardCls } from "@/components/dash/ui";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <section role="alert" className={`${cardCls} py-12 text-center`}>
      <h1 className="text-lg font-bold">Something went wrong</h1>
      <p className="mt-1 text-sm text-muted">{error.digest ? `Error id: ${error.digest}` : "Please try again."}</p>
      <button type="button" onClick={reset} className={`${btnPrimary} mt-5`}>
        Try again
      </button>
    </section>
  );
}
