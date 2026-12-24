import Link from "next/link";
import { ArrowRight, SearchIcon } from "@/components/ui/Icons";

// not-found.tsx gets no params, so both languages are shown (server-rendered, no JS).
export default function ShopNotFound() {
  return (
    <main className="mx-auto max-w-md px-4 py-20 text-center">
      <div className="pop mx-auto grid size-24 place-items-center rounded-[2rem] bg-white text-ink/70 shadow-[var(--shadow-card)] ring-1 ring-ink/5" aria-hidden>
        <SearchIcon className="size-10" />
      </div>
      <h1 className="rise mt-6 text-2xl font-extrabold tracking-[-0.03em]">We couldn&apos;t find that shop</h1>
      <p className="rise mt-2 text-muted">The link may be mistyped, or the shop changed its link.</p>
      <p lang="si" className="rise mt-4 text-muted">
        ඒ සාප්පුව හමු වුණේ නැහැ. ලින්ක් එක වැරදියට ටයිප් වෙලා ඇති.
      </p>
      <div className="rise mt-7 flex flex-wrap justify-center gap-3">
        <Link href="/explore" prefetch={false} className="press inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 font-semibold text-white">
          Explore shops <ArrowRight className="size-4" />
        </Link>
        <Link href="/si/explore" prefetch={false} lang="si" className="press inline-flex h-12 items-center rounded-full bg-white px-6 font-semibold ring-1 ring-ink/12">
          සාප්පු බලන්න
        </Link>
      </div>
    </main>
  );
}
