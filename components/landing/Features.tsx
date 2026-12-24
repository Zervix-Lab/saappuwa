import type { ReactNode } from "react";
import { FacebookIcon, InstagramIcon, Ticks, WhatsAppIcon } from "@/components/ui/Icons";
import type { Dict } from "@/lib/i18n";
import { Reveal } from "./Reveal";

/** QR-ish pattern (decorative): 1 = dark module. Three finder squares + noise. */
const QR = [
  "1111011111",
  "1000110001",
  "1011010101",
  "1011001101",
  "1000101001",
  "1111010101",
  "0000101110",
  "1101001001",
  "0110111010",
  "1001010111",
];
const BARS = [32, 54, 41, 76, 62, 100, 84]; // % heights
// One <path> (a square per dark module) instead of 100 <span>s.
const QR_PATH = QR.flatMap((row, y) => [...row].flatMap((c, x) => (c === "1" ? [`M${x} ${y}h1v1h-1z`] : []))).join("");

function Tile({ children, tone }: { children: ReactNode; tone: string }) {
  return (
    <span className={`grid size-12 place-items-center rounded-2xl text-ink shadow-[inset_0_1px_0_#fff] ${tone}`} aria-hidden>
      {children}
    </span>
  );
}

const svg = "size-6 fill-none stroke-current stroke-[1.7] [stroke-linecap:round] [stroke-linejoin:round]";

function Card({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <li className={`lift flex flex-col overflow-hidden rounded-[1.75rem] bg-bg p-6 ring-1 ring-ink/5 sm:p-7 ${className}`}>{children}</li>
  );
}

function Copy({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <h3 className="text-xl font-bold tracking-[-0.03em]">{title}</h3>
      <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{body}</p>
    </div>
  );
}

/** "What you get": a bento grid. Server component, no JS; the visuals are plain CSS. */
export function Features({ t }: { t: Dict }) {
  const f = t.feat;
  const p = t.phone;
  return (
    <section className="cv-auto bg-white py-24 [--cv-h:1100px] md:py-32">
      <div className="mx-auto max-w-6xl px-5">
        <Reveal className="text-center md:text-left">
          <p className="text-sm font-semibold text-muted">{f.eyebrow}</p>
          <h2 className="mx-auto mt-2 max-w-3xl text-[clamp(1.9rem,6.5vw,3.6rem)] font-extrabold leading-[1.02] tracking-[-0.045em] md:mx-0">
            {f.h2a} <span className="text-muted">{f.h2b}</span>
          </h2>
        </Reveal>

        <Reveal className="mt-12">
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {/* your link */}
          <Card className="lg:col-span-2">
            <div className="grid flex-1 content-center gap-3 rounded-[1.25rem] bg-white p-4 shadow-[0_18px_40px_-26px_rgb(15_23_42/0.45)] ring-1 ring-ink/5">
              <div className="flex h-12 items-center gap-2 rounded-xl bg-bg px-4 text-[15px] font-bold tracking-[-0.01em] sm:text-lg">
                <span className="size-2.5 shrink-0 rounded-full bg-wa" aria-hidden />
                <span className="truncate">
                  <span className="text-muted">saappuwa.com/</span>kamala-cakes
                </span>
              </div>
              <div className="flex items-center gap-2 px-1 text-xs font-semibold text-muted" aria-hidden>
                <FacebookIcon className="size-5 text-[#1877F2]" />
                <InstagramIcon className="size-5 text-[#DD2A7B]" />
                <WhatsAppIcon className="size-5 text-wa-dark" />
                <span className="ml-1">bio · status · page</span>
              </div>
            </div>
            <div className="mt-6">
              <Copy {...f.link} />
            </div>
          </Card>

          {/* orders on WhatsApp */}
          <Card className="lg:col-span-2">
            <div className="flex flex-1 items-center rounded-[1.25rem] bg-[#EFEAE2] p-4" aria-hidden>
              <div className="ml-auto max-w-[17.5rem] rounded-2xl rounded-tr-md bg-[#D9FDD3] p-3.5 text-[13px] leading-snug shadow-sm">
                <p className="font-semibold">{p.msgHello}</p>
                <p className="mt-1">1 × {p.products[0]}</p>
                <p>{p.msgDelivery}</p>
                <p className="font-bold">
                  {p.total}: {p.rs} 3,850
                </p>
                <p className="mt-1 flex items-center justify-between gap-3 text-[11px] text-muted">
                  <span className="truncate font-semibold text-wa-dark">saappuwa.com/kamala-cakes</span>
                  <span className="flex shrink-0 items-center gap-1">
                    9:42 <Ticks className="h-2 w-3 text-[#34B7F1]" />
                  </span>
                </p>
              </div>
            </div>
            <div className="mt-6">
              <Copy {...f.order} />
            </div>
          </Card>

          {/* manage */}
          <Card>
            <Tile tone="bg-gradient-to-br from-[#FFE7D6] to-[#FFF6EE]">
              <svg viewBox="0 0 24 24" className={svg}>
                <rect x="7" y="2.5" width="10" height="19" rx="2.6" />
                <path d="M10.5 18.5h3" />
              </svg>
            </Tile>
            <div className="mt-8">
              <Copy {...f.manage} />
            </div>
          </Card>

          {/* share + QR */}
          <Card>
            <svg viewBox="0 0 10 10" shapeRendering="crispEdges" className="size-12 rounded-xl bg-white fill-ink p-1 shadow-[inset_0_0_0_1px_rgb(15_23_42/0.08)]" aria-hidden>
              <path d={QR_PATH} />
            </svg>
            <div className="mt-8">
              <Copy {...f.share} />
            </div>
          </Card>

          {/* stats */}
          <Card>
            <div className="flex h-12 items-end gap-1" aria-hidden>
              {BARS.map((h, i) => (
                <span key={i} className="w-full rounded-t-[3px] bg-chart" style={{ height: `${h}%`, opacity: 0.35 + (h / 100) * 0.65 }} />
              ))}
            </div>
            <div className="mt-8">
              <Copy {...f.stats} />
            </div>
          </Card>

          {/* language */}
          <Card>
            <Tile tone="bg-gradient-to-br from-[#E3E6FF] to-[#F5F6FF]">
              <span className="text-sm font-extrabold leading-none tracking-tight">
                <span lang="si" className="font-sinhala">
                  සි
                </span>
                <span className="text-muted">/</span>A
              </span>
            </Tile>
            <div className="mt-8">
              <Copy {...f.lang} />
            </div>
          </Card>
        </ul>
        </Reveal>
      </div>
    </section>
  );
}
