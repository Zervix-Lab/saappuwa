import Link from "next/link";
import { FacebookIcon, InstagramIcon, TikTokIcon, WhatsAppIcon } from "@/components/ui/Icons";
import { LanguageLinks } from "@/components/ui/LanguageSwitcher";
import { fill, localePath, type Dict, type Locale } from "@/lib/i18n";
import { Wordmark } from "./Wordmark";

const LINKS = [
  { href: "/about", key: "about" },
  { href: "/contact", key: "contact" },
  { href: "/terms", key: "terms" },
  { href: "/privacy", key: "privacy" },
] as const;

// TODO: replace "#" with the real Saappuwa social profiles once they exist.
const SOCIALS = [
  { href: "#", network: "Facebook", Icon: FacebookIcon },
  { href: "#", network: "Instagram", Icon: InstagramIcon },
  { href: "#", network: "TikTok", Icon: TikTokIcon },
  { href: "#", network: "WhatsApp", Icon: WhatsAppIcon },
] as const;

export function Footer({ t, lang }: { t: Dict; lang: Locale }) {
  const f = t.footer;
  return (
    <footer className="cv-auto bg-white [--cv-h:420px] md:[--cv-h:240px]">
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-5 py-14 md:flex-row md:items-start md:justify-between">
        <div>
          <Link href={localePath(lang)} prefetch={false} aria-label={t.nav.home} className="inline-flex min-h-11 items-center">
            <Wordmark className="text-3xl" />
          </Link>
          <p className="mt-3 text-sm text-muted">
            <span lang="si" className="font-sinhala font-bold text-ink">
              සාප්පුව
            </span>{" "}
            · {f.madeIn}
          </p>
        </div>
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:gap-16">
          <nav aria-label={f.nav}>
            <ul className="grid grid-cols-2 gap-x-10 gap-y-3 text-[15px] font-medium sm:grid-cols-1">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={localePath(lang, l.href)} prefetch={false} className="inline-block py-2 text-muted underline-offset-4 hover:text-ink hover:underline">
                    {f[l.key]}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <ul className="flex gap-2.5" aria-label={f.social}>
            {SOCIALS.map(({ href, network, Icon }) => (
              <li key={network}>
                <a
                  href={href}
                  aria-label={fill(f.on, { network })}
                  className="press grid size-11 place-items-center rounded-full bg-bg text-ink/80 transition-[transform,background-color,color] hover:-translate-y-0.5 hover:bg-ink hover:text-white focus-visible:ring-4 focus-visible:ring-turmeric/60 outline-none"
                >
                  <Icon className="size-5" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-5 pb-8">
        <LanguageLinks lang={lang} label={t.nav.language} />
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-6xl px-5 py-5 text-xs text-muted">
          © {new Date().getFullYear()} Saappuwa · saappuwa.com · {f.product}
        </p>
      </div>
    </footer>
  );
}
