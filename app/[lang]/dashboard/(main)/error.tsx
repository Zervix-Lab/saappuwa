"use client";

import { useParams } from "next/navigation";
import { useEffect } from "react";
import { btnPrimary, cardCls } from "@/components/dash/ui";

// Inline strings: pulling the dictionaries into this client chunk would cost more than these 4 lines.
const T = {
  en: { title: "Something went wrong", sub: "Please try again. If it keeps happening, contact us.", retry: "Try again" },
  si: { title: "මොකක්හරි වැරැද්දක් වුණා", sub: "කරුණාකර ආයෙත් උත්සාහ කරන්න. දිගටම මෙහෙම වුණොත් අපිව අමතන්න.", retry: "ආයෙත් උත්සාහ කරන්න" },
};

export default function DashError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { lang } = useParams<{ lang: string }>();
  const t = lang === "si" ? T.si : T.en;
  useEffect(() => console.error(error), [error]);
  return (
    <section role="alert" className={`${cardCls} py-12 text-center`}>
      <p className="text-4xl" aria-hidden>😕</p>
      <h1 className="mt-3 text-lg font-bold">{t.title}</h1>
      <p className="mx-auto mt-1 max-w-xs text-sm text-muted">{t.sub}</p>
      <button type="button" onClick={reset} className={`${btnPrimary} mt-5`}>
        {t.retry}
      </button>
    </section>
  );
}
