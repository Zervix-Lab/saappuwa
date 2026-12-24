"use client";

import { useParams } from "next/navigation";
import { WifiOffIcon } from "@/components/ui/Icons";

const T = {
  en: { title: "This page didn't load", sub: "Please check your connection and try again.", retry: "Try again" },
  si: { title: "මේ පිටුව load වුණේ නැහැ", sub: "කරුණාකර ඔබේ සම්බන්ධතාව පරීක්ෂා කරලා ආයෙත් උත්සාහ කරන්න.", retry: "ආයෙත් උත්සාහ කරන්න" },
};

export default function ShopError({ reset }: { reset: () => void }) {
  const { lang } = useParams<{ lang: string }>();
  const t = lang === "si" ? T.si : T.en;
  return (
    <main role="alert" className="mx-auto max-w-md px-4 py-20 text-center">
      <div className="pop mx-auto grid size-24 place-items-center rounded-[2rem] bg-white text-chili shadow-[var(--shadow-card)] ring-1 ring-ink/5" aria-hidden>
        <WifiOffIcon className="size-10" />
      </div>
      <h1 className="rise mt-6 text-2xl font-extrabold tracking-[-0.03em]">{t.title}</h1>
      <p className="rise mt-2 text-muted">{t.sub}</p>
      <button type="button" onClick={reset} className="press rise mt-7 inline-flex h-12 items-center rounded-full bg-ink px-6 font-semibold text-white">
        {t.retry}
      </button>
    </main>
  );
}
