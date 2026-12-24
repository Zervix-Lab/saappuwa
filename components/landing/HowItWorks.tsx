import { Check, FacebookIcon, InstagramIcon, WhatsAppIcon } from "@/components/ui/Icons";
import { fill, type Dict } from "@/lib/i18n";
import { PhoneFrame, StatusBar } from "./PhoneFrame";

/**
 * Scroll-scrubbed story, like a product video you control with your thumb:
 * the section pins and the phone screen moves Register → Add items → Share.
 *
 * Pure CSS scroll-driven animations (view-timeline on the section, see the
 * .how-* rules in globals.css): server component, zero JS, compositor-driven.
 * Browsers without scroll timelines get a static version (step 1 on the
 * phone, all steps listed).
 */
export function HowItWorks({ t }: { t: Dict }) {
  const h = t.how;
  return (
    <section id="how" className="how cv-auto relative bg-white">
      <div className="how-pin flex flex-col justify-center overflow-hidden pt-16 sm:pt-20">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-5 px-5 lg:grid-cols-[1fr_auto] lg:gap-16">
          <div className="text-center lg:text-left">
            <p className="text-sm font-semibold text-muted">{h.eyebrow}</p>
            <h2 className="mt-2 text-[clamp(1.9rem,6.5vw,3.6rem)] font-extrabold leading-[1.02] tracking-[-0.045em]">
              {h.h2a} <span className="text-muted">{h.h2b}</span>
            </h2>

            {/* desktop: all steps, active one lit */}
            <ol className="mt-10 hidden space-y-7 lg:block">
              {h.steps.map((s, i) => (
                <li key={s.title} className={`how-l${i + 1} flex gap-5`}>
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-sm font-bold text-white">
                    {i + 1}
                  </span>
                  <span>
                    <span className="block text-2xl font-bold tracking-[-0.03em]">{s.title}</span>
                    <span className="mt-1 block max-w-md text-[15px] leading-relaxed text-ink/80">{s.body}</span>
                  </span>
                </li>
              ))}
            </ol>
            <div className="how-bar-wrap mt-10 hidden h-1 w-full max-w-md overflow-hidden rounded-full bg-line lg:block">
              <div className="how-bar h-full origin-left rounded-full bg-ink" />
            </div>
          </div>

          {/* phone */}
          <div className="how-phone relative mx-auto">
            <div className="absolute inset-0">
              <PhoneFrame>
                {[<RegisterScreen key="r" t={t} />, <AddScreen key="a" t={t} />, <ShareScreen key="s" t={t} />].map((el, i) => (
                  <div key={i} className={`how-s${i + 1} absolute inset-0`}>
                    {el}
                  </div>
                ))}
              </PhoneFrame>
            </div>
          </div>

          {/* mobile: one step at a time under the phone */}
          <div className="how-steps-m relative mx-auto w-full max-w-sm text-center lg:hidden">
            {h.steps.map((s, i) => (
              <div key={s.title} className={`how-step how-t${i + 1}`}>
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-muted">{fill(h.stepOf, { n: i + 1 })}</span>
                <span className="mt-1 block text-xl font-bold tracking-[-0.03em]">{s.title}</span>
                <span className="mt-1 block text-[14px] leading-relaxed text-muted">{s.body}</span>
              </div>
            ))}
            <div className="how-bar-wrap absolute inset-x-10 bottom-0 h-1 overflow-hidden rounded-full bg-line">
              <div className="how-bar h-full origin-left rounded-full bg-ink" />
            </div>
          </div>
        </div>
      </div>
      {/* screen-reader / no-JS friendly list */}
      <ol className="sr-only">
        {h.steps.map((s, i) => (
          <li key={s.title}>
            {fill(h.stepOf, { n: i + 1 })}: {s.title}. {s.body}
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ---------- Screens (em-based flow layouts; 1em ≈ 1/21 of phone width) ---------- */

function Field({ label, value, ok = false }: { label: string; value: string; ok?: boolean }) {
  return (
    <div className="mt-[1em]">
      <p className="text-[0.85em] font-medium text-muted">{label}</p>
      <div className="mt-[0.35em] flex h-[3.4em] items-center justify-between rounded-[1em] bg-[#F4F6F9] px-[1em] text-[1.05em] font-semibold">
        <span className="truncate">{value}</span>
        {ok && (
          <span className="grid size-[1.6em] place-items-center rounded-full bg-wa text-white">
            <Check className="size-[1em]" />
          </span>
        )}
      </div>
    </div>
  );
}

function BottomButton({ children, className = "bg-ink text-white" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`absolute inset-x-[1.4em] bottom-[2em] flex h-[4em] items-center justify-center gap-[0.5em] rounded-full text-[1.05em] font-bold ${className}`}>
      {children}
    </div>
  );
}

type S = { t: Dict };

function RegisterScreen({ t }: S) {
  const r = t.how.reg;
  return (
    <div className="absolute inset-0 bg-white px-[1.6em] pt-[4.4em]">
      <StatusBar />
      <p className="wordmark text-[1.3em] font-extrabold tracking-[-0.04em]">
        Saappuwa<span className="text-turmeric">.</span>
      </p>
      <p className="mt-[1.2em] text-[1.9em] font-extrabold leading-[1.05] tracking-[-0.04em]">{r.title}</p>
      <p className="mt-[0.4em] text-[0.95em] text-muted">{r.sub}</p>
      <Field label={r.phone} value="+94 77 123 4567" ok />
      <Field label={r.shopName} value={t.phone.shop} />
      <p className="mt-[1em] inline-flex rounded-full bg-wa/10 px-[0.9em] py-[0.35em] text-[0.85em] font-semibold text-wa-dark">
        saappuwa.com/kamala-cakes
      </p>
      <BottomButton>{r.cta}</BottomButton>
    </div>
  );
}

function AddScreen({ t }: S) {
  const a = t.how.add;
  return (
    <div className="absolute inset-0 bg-white px-[1.6em] pt-[4.4em]">
      <StatusBar />
      <p className="text-[1.6em] font-extrabold tracking-[-0.04em]">{a.title}</p>
      <div className="relative mt-[1em] grid aspect-[4/3] place-items-center rounded-[1.4em] bg-gradient-to-br from-chili/10 via-turmeric/15 to-leaf/10">
        <span className="text-[5.5em] leading-none">🧁</span>
        <span className="absolute bottom-[0.8em] right-[0.8em] rounded-full bg-white/90 px-[0.8em] py-[0.3em] text-[0.8em] font-semibold shadow">
          {a.changePhoto}
        </span>
      </div>
      <Field label={a.itemName} value={t.phone.products[0]} />
      <Field label={a.price} value={`${t.phone.rs} 3,500`} />
      <BottomButton>{a.cta}</BottomButton>
    </div>
  );
}

function ShareScreen({ t }: S) {
  const sh = t.how.share;
  return (
    <div className="absolute inset-0 bg-white px-[1.6em] pt-[5em] text-center">
      <StatusBar />
      <span className="text-[3.6em] leading-none">🎉</span>
      <p className="mt-[0.5em] text-[1.7em] font-extrabold tracking-[-0.04em]">{sh.title}</p>
      <p className="mt-[0.3em] text-[0.95em] text-muted">{sh.sub}</p>
      <div className="mt-[1.4em] flex items-center justify-between rounded-[1em] bg-[#F4F6F9] py-[0.6em] pl-[1em] pr-[0.6em]">
        <span className="truncate text-[1em] font-semibold">saappuwa.com/kamala-cakes</span>
        <span className="rounded-full bg-ink px-[0.9em] py-[0.4em] text-[0.85em] font-semibold text-white">{sh.copy}</span>
      </div>
      <p className="mt-[1.6em] text-left text-[0.85em] font-medium text-muted">{sh.shareOn}</p>
      <div className="mt-[0.6em] grid grid-cols-3 gap-[0.7em]">
        {[
          { name: "WhatsApp", cls: "bg-wa text-ink", Icon: WhatsAppIcon },
          { name: "Facebook", cls: "bg-[#1877F2] text-white", Icon: FacebookIcon },
          { name: "Instagram", cls: "bg-gradient-to-br from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white", Icon: InstagramIcon },
        ].map(({ name, cls, Icon }) => (
          <span key={name} className={`flex flex-col items-center gap-[0.4em] rounded-[1.1em] py-[0.9em] text-[0.8em] font-semibold ${cls}`}>
            <Icon className="size-[1.8em]" />
            {name}
          </span>
        ))}
      </div>
    </div>
  );
}
