import type { ComponentType, CSSProperties } from "react";
import { preload } from "react-dom";
import { CakeIcon, ChocolateIcon, CupcakeIcon, NoteIcon, ScooterIcon } from "@/components/ui/FoodIcons";
import { Check, Ticks, WhatsAppIcon } from "@/components/ui/Icons";
import type { Dict } from "@/lib/i18n";
import { StatusBar } from "./PhoneFrame";

/**
 * Hero "product video": our 10s order story — shop → add to cart → check out
 * (delivery toggle, total updates) → send on WhatsApp → chat → order sent —
 * playing on a CSS phone (mobile) or on a real photo of two hands holding a
 * phone (tablet/desktop; AI generated in Figma, 12–36KB WebP).
 *
 * The stage is 370 design px wide (1em = 10 design px, --u = 1 design px),
 * sized from the viewport (.stage-size), so the scene scales as one piece.
 * Screen = pure CSS keyframes (transform/opacity only), server-rendered.
 */

// Photo: 960×1280. Measured screen rect in the photo: x 290–668, y 94–909.
const PHOTO = { w: 960, h: 1280, sx: 290, sy: 94, sw: 379, sh: 816, radius: 34 } as const;
const STAGE_W = 370; // design px
const k = STAGE_W / PHOTO.w; // photo px → design px
const SCREEN = { w: 192, h: 412 }; // our screen layout, design px
const SCREEN_AT = {
  x: PHOTO.sx * k,
  y: PHOTO.sy * k,
  scaleX: (PHOTO.sw * k) / SCREEN.w,
  scaleY: (PHOTO.sh * k) / SCREEN.h,
  radius: (PHOTO.radius / PHOTO.sw) * SCREEN.w,
};

/**
 * design px → length. Uses --u (1 design px, set on the stage from the
 * container width) instead of em, so positions never scale with an element's
 * own font-size.
 */
const e = (n: number) => `calc(var(--u) * ${n})`;
const box = (x: number, y: number, w?: number, h?: number): CSSProperties => ({
  position: "absolute",
  left: e(x),
  top: e(y),
  ...(w !== undefined && { width: e(w) }),
  ...(h !== undefined && { height: e(h) }),
});

// Tap targets (screen-space centres, design px). Used by layout AND keyframes.
const TAP = { plus: [162, 153], checkout: [140, 364], toggle: [157, 171], send: [96, 372] } as const;
const CUR = 26; // cursor diameter
const at = ([x, y]: readonly [number, number]) => `${(x - CUR / 2) / 10}em ${(y - CUR / 2) / 10}em`;

const KEYFRAMES = `
.lp-s2,.lp-s3,.lp-s4,.lp-qty,.lp-cart,.lp-cursor,.lp-ripple,.lp-chip,.lp-on,.lp-b1,.lp-b2,.lp-ticks,.lp-typing{opacity:0}
.lp-s1{animation-name:lp-s1}.lp-s2{animation-name:lp-s2}.lp-s3{animation-name:lp-s3}.lp-s4{animation-name:lp-s4}
.lp-press1{animation-name:lp-press1}.lp-plus{animation-name:lp-plus}.lp-qty{animation-name:lp-qty}.lp-cart{animation-name:lp-cart}
.lp-press-cart{animation-name:lp-press-cart}.lp-on{animation-name:lp-on}.lp-old{animation-name:lp-old}.lp-knob{animation-name:lp-knob}
.lp-press-send{animation-name:lp-press-send}.lp-b1{animation-name:lp-b1}.lp-b2{animation-name:lp-b2}.lp-ticks{animation-name:lp-ticks}
.lp-online{animation-name:lp-online}.lp-typing{animation-name:lp-typing}.lp-check{animation-name:lp-check}
.lp-cursor{animation-name:lp-cursor}.lp-tap{animation-name:lp-tap}.lp-ripple{animation-name:lp-ripple}.lp-chip{animation-name:lp-chip}
@keyframes lp-s1{0%,27%{opacity:1;translate:0 0;scale:1}31%{opacity:0;translate:-30% 0}31.1%,91%{opacity:0;translate:0 0;scale:.96}96%,100%{opacity:1;translate:0 0;scale:1}}
@keyframes lp-press1{0%,10.6%{scale:1}11.6%{scale:.96}13%,100%{scale:1}}
@keyframes lp-plus{0%,11%{opacity:1;scale:1}12.5%,31%{opacity:0;scale:.4}31.5%,100%{opacity:1;scale:1}}
@keyframes lp-qty{0%,11%{opacity:0;scale:.4}13.5%{opacity:1;scale:1.2}15%,31%{opacity:1;scale:1}31.5%,100%{opacity:0;scale:.4}}
@keyframes lp-cart{0%,13%{opacity:0;translate:0 1.4em}16%,31%{opacity:1;translate:0 0}31.5%,100%{opacity:0;translate:0 1.4em}}
@keyframes lp-press-cart{0%,25.4%{scale:1}26.4%{scale:.95}28%,100%{scale:1}}
@keyframes lp-s2{0%,28%{opacity:0;translate:0 100%}32%,53%{opacity:1;translate:0 0}57%{opacity:0;translate:-30% 0}57.1%,100%{opacity:0;translate:0 100%}}
@keyframes lp-on{0%,37.5%{opacity:0}39.5%,100%{opacity:1}}
@keyframes lp-old{0%,37.5%{opacity:1}39.5%,100%{opacity:0}}
@keyframes lp-knob{0%,37.5%{translate:0 0}39.5%,100%{translate:1.2em 0}}
@keyframes lp-press-send{0%,49.4%{scale:1}50.4%{scale:.95}52%,100%{scale:1}}
@keyframes lp-s3{0%,53%{opacity:0;translate:100% 0}57%,82%{opacity:1;translate:0 0}86%,100%{opacity:0;translate:0 0}}
@keyframes lp-b1{0%,58%{opacity:0;scale:.75}61%,100%{opacity:1;scale:1}}
@keyframes lp-ticks{0%,65%{opacity:0}67%,100%{opacity:1}}
@keyframes lp-online{0%,64%{opacity:1}65%,69%{opacity:0}70%,100%{opacity:1}}
@keyframes lp-typing{0%,64%{opacity:0}65%,69%{opacity:1}70%,100%{opacity:0}}
@keyframes lp-b2{0%,69%{opacity:0;scale:.75}72%,100%{opacity:1;scale:1}}
@keyframes lp-s4{0%,83%{opacity:0;scale:.92}87%,92%{opacity:1;scale:1}96%,100%{opacity:0;scale:1}}
@keyframes lp-check{0%,84%{scale:0}88%{scale:1.15}90%,100%{scale:1}}
@keyframes lp-cursor{0%,6%{translate:16em 44em;opacity:0}10%,15%{translate:${at(TAP.plus)};opacity:1}22%,28%{translate:${at(TAP.checkout)};opacity:1}30%{translate:${at(TAP.checkout)};opacity:0}33%{translate:${at(TAP.toggle)};opacity:0}35%,41%{translate:${at(TAP.toggle)};opacity:1}46%,52%{translate:${at(TAP.send)};opacity:1}55%,100%{translate:${at(TAP.send)};opacity:0}}
@keyframes lp-tap{0%,11%{scale:1}11.8%{scale:.75}13%,25.6%{scale:1}26.4%{scale:.75}27.6%,37.6%{scale:1}38.4%{scale:.75}39.6%,49.6%{scale:1}50.4%{scale:.75}51.6%,100%{scale:1}}
@keyframes lp-ripple{0%,11.4%{opacity:0;scale:.5}12.4%{opacity:.85;scale:1.1}15%{opacity:0;scale:2.3}15.1%,25.9%{opacity:0;scale:.5}26.9%{opacity:.85;scale:1.1}29.5%{opacity:0;scale:2.3}29.6%,37.9%{opacity:0;scale:.5}38.9%{opacity:.85;scale:1.1}41.5%{opacity:0;scale:2.3}41.6%,49.9%{opacity:0;scale:.5}50.9%{opacity:.85;scale:1.1}53.5%{opacity:0;scale:2.3}53.6%,100%{opacity:0;scale:.5}}
@keyframes lp-chip{0%,59%{opacity:0;scale:.6}62%,86%{opacity:1;scale:1}89%,100%{opacity:0;scale:.8}}
`.replace(/\n/g, "");

/*
 * Two presentations, ONE animated screen (no duplicate DOM/animations):
 *  - phones (< 768px): a plain CSS titanium phone. Lighter: the photo is never
 *    downloaded (the <picture> serves a 1×1 placeholder), so the h1 stays the
 *    LCP element and nothing competes with the page's JS on slow 4G.
 *  - tablet/desktop (≥ 768px): the real-hands photo with the screen fitted on.
 * The screen's position/scale/radius and the chip positions are CSS variables
 * that switch at the breakpoint.
 */
const MD = "(min-width: 768px)";
const SRCSET = "/hero/hands-600m.webp 600w, /hero/hands-720m.webp 720w, /hero/hands-960.webp 960w";
const SIZES = "(min-width: 1024px) min(50vw, 620px), min(125vw, 560px)";
const PIXEL = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

// CSS phone (mobile): screen at 1:1, centred in the 370-wide stage.
const CSS_PHONE = { x: (STAGE_W - SCREEN.w) / 2, y: 30, radius: 30, bezel: 8.5, rim: 3.5, stageH: 476 };

const LAYOUT_VARS = `
.hs{--sx:${CSS_PHONE.x};--sy:${CSS_PHONE.y};--ssx:1;--ssy:1;--sr:${CSS_PHONE.radius};--sh:${CSS_PHONE.stageH};--c1x:4;--c1y:126;--c2x:4;--c2y:262}
@media ${MD}{.hs{--sx:${SCREEN_AT.x.toFixed(2)};--sy:${SCREEN_AT.y.toFixed(2)};--ssx:${SCREEN_AT.scaleX.toFixed(4)};--ssy:${SCREEN_AT.scaleY.toFixed(4)};--sr:${SCREEN_AT.radius.toFixed(2)};--sh:${((STAGE_W * PHOTO.h) / PHOTO.w).toFixed(2)};--c1x:46;--c1y:372;--c2x:46;--c2y:300}}
`.replace(/\n/g, "");

const v = (name: string) => `calc(var(--u) * var(${name}))`;

export function HeroStage({ t }: { t: Dict }) {
  const p = t.phone;
  // Only tablet/desktop use the photo, so only they preload it.
  preload("/hero/hands-720m.webp", { as: "image", imageSrcSet: SRCSET, imageSizes: SIZES, fetchPriority: "high", media: MD });
  const f = CSS_PHONE.bezel + CSS_PHONE.rim; // frame thickness around the screen
  return (
    <div className="stage-size hs relative mx-auto" aria-hidden>
      <style dangerouslySetInnerHTML={{ __html: KEYFRAMES + LAYOUT_VARS }} />
      <div className="relative w-full overflow-hidden" style={{ height: v("--sh") }}>
        {/* Real hands (≥768px only). multiply → the white studio background
            melts into the silver page (keep ancestors free of transform/opacity
            so the blend sees the page behind). */}
        <picture className="absolute inset-0 hidden md:block">
          <source media={MD} srcSet={SRCSET} sizes={SIZES} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={PIXEL}
            width={PHOTO.w}
            height={PHOTO.h}
            alt=""
            decoding="sync"
            fetchPriority="high"
            className="photo-feather h-full w-full select-none mix-blend-multiply"
            draggable={false}
          />
        </picture>

        {/* Plain CSS phone (< 768px only): titanium rim + black bezel */}
        <div
          className="absolute p-[calc(var(--u)*3.5)] md:hidden"
          style={{
            left: e(CSS_PHONE.x - f),
            top: e(CSS_PHONE.y - f),
            width: e(SCREEN.w + f * 2),
            height: e(SCREEN.h + f * 2),
            borderRadius: e(CSS_PHONE.radius + f),
            background: "linear-gradient(150deg,#f3f5f8 0%,#aab1bc 22%,#eef1f4 48%,#9aa2ad 74%,#e6e9ee 100%)",
            boxShadow: "0 2.4em 4em -1.2em rgb(15 23 42 / .45), 0 .8em 1.6em -.6em rgb(15 23 42 / .25)",
          }}
        >
          <span className="absolute -left-[0.2em] top-[9em] h-[2.6em] w-[0.24em] rounded-l bg-[#9aa2ad]" />
          <span className="absolute -left-[0.2em] top-[12.8em] h-[4.4em] w-[0.24em] rounded-l bg-[#9aa2ad]" />
          <span className="absolute -right-[0.2em] top-[11em] h-[6em] w-[0.24em] rounded-r bg-[#9aa2ad]" />
          <div className="h-full w-full bg-ink" style={{ borderRadius: e(CSS_PHONE.radius + CSS_PHONE.bezel) }} />
        </div>

        {/* the app "video": on the CSS phone (mobile) or fitted onto the photo */}
        <div
          className="absolute overflow-hidden bg-white"
          style={{
            left: v("--sx"),
            top: v("--sy"),
            width: e(SCREEN.w),
            height: e(SCREEN.h),
            borderRadius: v("--sr"),
            transformOrigin: "0 0",
            scale: "var(--ssx) var(--ssy)",
          }}
        >
          <StallScreen p={p} />
          <CheckoutScreen p={p} />
          <ChatScreen p={p} />
          <SuccessScreen p={p} />
          <Cursor />
          <span className="absolute left-1/2 z-30 -translate-x-1/2 rounded-full bg-ink" style={{ top: e(7), width: e(58), height: e(15) }} />
          <span className="pointer-events-none absolute inset-0 z-30 bg-[linear-gradient(115deg,rgb(255_255_255/0.18)_0%,rgb(255_255_255/0)_38%)]" />
        </div>

        {/* floating glass chips */}
        <div className="absolute" style={{ left: v("--c1x"), top: v("--c1y") }}>
          <span className="glass drift-a flex items-center gap-[0.4em] rounded-full px-[0.9em] py-[0.55em] text-[1.25em] font-semibold">
            <CupcakeIcon className="size-[1.25em]" /> {p.rs} 3,500
          </span>
        </div>
        <div className="absolute" style={{ right: v("--c2x"), top: v("--c2y") }}>
          <span className="lp lp-chip block">
            <span className="glass drift-b flex items-center gap-[0.4em] rounded-full px-[0.9em] py-[0.55em] text-[1.25em] font-semibold">
              <span className="size-[0.55em] rounded-full bg-wa" />
              {p.newOrder}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Screens (screen box: 192 × 412 design px) ---------------- */

type P = { p: Dict["phone"] };

function StallScreen({ p }: P) {
  return (
    <div className="lp lp-s1 absolute inset-0 bg-white">
      <StatusBar />
      <div className="awning absolute inset-x-0 [--s:1.2em]" style={{ top: e(34), height: e(12) }} />
      <span className="grid place-items-center rounded-[1.2em] bg-turmeric/20" style={box(14, 56, 36, 36)}>
        <CakeIcon className="size-[2.3em]" />
      </span>
      <p className="truncate text-[1.4em] font-bold leading-[1.15] tracking-[-0.02em]" style={box(58, 57, 122)}>
        {p.shop}
      </p>
      <p className="truncate text-[0.9em] text-muted" style={box(58, 78, 122)}>
        {p.shopMeta} · <Star /> 4.9
      </p>
      <div className="flex gap-[0.5em] text-[0.9em] font-semibold" style={box(14, 104)}>
        <span className="rounded-full bg-ink px-[0.9em] py-[0.35em] text-white">{p.tabs[0]}</span>
        <span className="rounded-full bg-[#F1F3F6] px-[0.9em] py-[0.35em] text-muted">{p.tabs[1]}</span>
        <span className="rounded-full bg-[#F1F3F6] px-[0.9em] py-[0.35em] text-muted">{p.tabs[2]}</span>
      </div>
      <Product y={130} Icon={CupcakeIcon} name={p.products[0]} price={`${p.rs} 3,500`} tint="bg-chili/10" tapped />
      <Product y={182} Icon={CakeIcon} name={p.products[1]} price={`${p.rs} 2,800`} tint="bg-turmeric/15" />
      <Product y={234} Icon={ChocolateIcon} name={p.products[2]} price={`${p.rs} 1,500`} tint="bg-leaf/10" />

      <div className="lp lp-cart" style={box(12, 344, 168, 40)}>
        <div className="lp lp-press-cart flex h-full items-center justify-between rounded-full bg-ink pl-[0.6em] pr-[1.2em] text-white">
          <span className="flex items-center gap-[0.6em]">
            <span className="grid size-[2.6em] place-items-center rounded-full bg-white/15 text-[1em] font-bold">1</span>
            <span className="text-[1em] font-semibold">{p.rs} 3,500</span>
          </span>
          <span className="text-[1em] font-semibold">{p.checkout}</span>
        </div>
      </div>
    </div>
  );
}

type IconC = ComponentType<{ className?: string }>;

function Star() {
  return (
    <svg viewBox="0 0 24 24" className="inline size-[0.95em] -translate-y-[0.08em] fill-turmeric" aria-hidden>
      <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
    </svg>
  );
}

function Product({ y, Icon, name, price, tint, tapped = false }: { y: number; Icon: IconC; name: string; price: string; tint: string; tapped?: boolean }) {
  return (
    <div className={tapped ? "lp lp-press1" : undefined} style={box(12, y, 168, 46)}>
      <div className="relative h-full rounded-[1.4em] bg-[#F6F7F9]">
        <span className={`grid place-items-center rounded-[1em] ${tint}`} style={box(6, 6, 34, 34)}>
          <Icon className="size-[2.2em]" />
        </span>
        <span className="truncate text-[1em] font-semibold" style={box(48, 9, 84)}>
          {name}
        </span>
        <span className="text-[1em] font-bold" style={box(48, 25)}>
          {price}
        </span>
        <span style={box(138, 11, 24, 24)}>
          <span className={`${tapped ? "lp lp-plus" : ""} absolute inset-0 grid place-items-center rounded-full bg-ink text-[1.3em] font-semibold leading-none text-white`}>
            +
          </span>
          {tapped && (
            <span className="lp lp-qty absolute inset-0 grid place-items-center rounded-full bg-turmeric text-[1.1em] font-bold">1</span>
          )}
        </span>
      </div>
    </div>
  );
}

function CheckoutScreen({ p }: P) {
  return (
    <div className="lp lp-s2 absolute inset-0 bg-[#F6F7F9]">
      <StatusBar />
      <span className="text-[1.6em] leading-none text-ink" style={box(14, 40)}>
        ‹
      </span>
      <p className="w-full text-center text-[1.3em] font-bold" style={box(0, 43)}>
        {p.checkoutTitle}
      </p>

      {/* item */}
      <div className="rounded-[1.4em] bg-white shadow-[0_0.1em_0.4em_rgb(15_23_42/0.06)]" style={box(12, 68, 168, 52)}>
        <span className="grid place-items-center rounded-[1em] bg-chili/10" style={box(7, 7, 38, 38)}>
          <CupcakeIcon className="size-[2.4em]" />
        </span>
        <span className="truncate text-[1.05em] font-semibold" style={box(53, 11, 108)}>
          {p.products[0]}
        </span>
        <span className="truncate text-[0.85em] text-muted" style={box(53, 29, 108)}>
          {p.qty}
        </span>
      </div>

      <Label y={134} text={p.delivery} />
      <div className="rounded-[1.4em] bg-white shadow-[0_0.1em_0.4em_rgb(15_23_42/0.06)]" style={box(12, 152, 168, 76)}>
        <span style={box(9, 8, 20, 20)}>
          <ScooterIcon className="size-full" />
        </span>
        <span className="truncate text-[1em] font-semibold" style={box(36, 8, 90)}>
          {p.homeDelivery}
        </span>
        <span className="truncate text-[0.85em] text-muted" style={box(36, 24, 90)}>
          {p.deliveryMeta} · {p.rs} 350
        </span>
        {/* toggle (track crossfade + knob slide = compositor only) */}
        <span className="overflow-hidden rounded-full" style={box(130, 10, 30, 18)}>
          <span className="absolute inset-0 bg-[#D9DEE6]" />
          <span className="lp lp-on absolute inset-0 bg-wa" />
          <span className="lp lp-knob absolute rounded-full bg-white shadow" style={box(2, 2, 14, 14)} />
        </span>
        <span className="absolute inset-x-[1em] h-px bg-line" style={{ top: e(38) }} />
        <span style={box(9, 46, 19, 19)}>
          <NoteIcon className="size-full" />
        </span>
        <span className="truncate text-[0.95em] text-muted" style={box(36, 49, 96)}>
          {p.note}
        </span>
        <span className="rounded-full border border-ink/25 px-[0.7em] py-[0.15em] text-[0.8em] font-semibold" style={box(136, 48)}>
          {p.add}
        </span>
      </div>

      <Label y={242} text={p.summary} />
      <div className="rounded-[1.4em] bg-white text-[0.95em] shadow-[0_0.1em_0.4em_rgb(15_23_42/0.06)]" style={box(12, 260, 168, 52)}>
        <span className="truncate text-muted" style={box(11, 9, 100)}>
          {p.products[0]}
        </span>
        <span className="font-semibold" style={box(118, 9)}>
          3,500
        </span>
        <span className="truncate text-muted" style={box(11, 29, 100)}>
          {p.delivery}
        </span>
        <span className="lp lp-old font-semibold" style={box(140, 29)}>
          0
        </span>
        <span className="lp lp-on font-semibold" style={box(130, 29)}>
          350
        </span>
      </div>

      <span className="text-[0.9em] text-muted" style={box(14, 326)}>
        {p.total}
      </span>
      <span className="lp lp-old text-[1.35em] font-bold" style={box(112, 322)}>
        {p.rs} 3,500
      </span>
      <span className="lp lp-on text-[1.35em] font-bold" style={box(112, 322)}>
        {p.rs} 3,850
      </span>

      <div className="lp lp-press-send" style={box(12, 352, 168, 40)}>
        <span className="flex h-full items-center justify-center gap-[0.5em] rounded-full bg-wa text-[1.05em] font-bold text-ink">
          <WhatsAppIcon className="size-[1.4em] shrink-0" />
          {p.send}
        </span>
      </div>
    </div>
  );
}

function Label({ y, text }: { y: number; text: string }) {
  return (
    <span className="flex items-center gap-[0.5em] text-[1.1em] font-bold" style={box(14, y)}>
      <span className="h-[1em] w-[0.28em] rounded-full bg-turmeric" />
      {text}
    </span>
  );
}

function ChatScreen({ p }: P) {
  return (
    <div className="lp lp-s3 absolute inset-0 bg-[#EFEAE2]">
      <div className="absolute inset-x-0 top-0 bg-wa-dark" style={{ height: e(70) }}>
        <StatusBar dark />
        <span className="text-[1.6em] leading-none text-white" style={box(12, 38)}>
          ‹
        </span>
        <span className="grid place-items-center rounded-full bg-turmeric" style={box(28, 36, 26, 26)}>
          <CakeIcon className="size-[1.7em]" />
        </span>
        <span className="truncate text-[1.1em] font-bold text-white" style={box(62, 37, 120)}>
          {p.shop}
        </span>
        <span className="lp lp-online text-[0.85em] text-white/75" style={box(62, 53)}>
          {p.online}
        </span>
        <span className="lp lp-typing text-[0.85em] text-white/90" style={box(62, 53)}>
          {p.typing}
        </span>
      </div>
      <span className="rounded-md bg-white/80 px-[0.7em] py-[0.15em] text-[0.75em] font-semibold text-muted" style={box(80, 80)}>
        {p.today}
      </span>
      <div className="lp lp-b1 origin-top-right rounded-[1.2em] rounded-tr-[0.3em] bg-[#D9FDD3] p-[0.9em] text-[0.95em] leading-snug shadow-sm" style={box(32, 100, 150)}>
        <p className="font-semibold">{p.msgHello}</p>
        <p className="mt-[0.3em]">1 × {p.products[0]}</p>
        <p>{p.msgDelivery}</p>
        <p className="font-bold">
          {p.total}: {p.rs} 3,850
        </p>
        <p className="mt-[0.3em] text-[0.85em] font-semibold text-wa-dark">saappuwa.com/kamala-cakes</p>
        <p className="mt-[0.2em] flex items-center justify-end gap-[0.3em] text-[0.75em] text-muted">
          9:42
          <span className="relative inline-block h-[0.8em] w-[1.2em]">
            <Ticks className="absolute inset-0 h-full w-full" />
            <span className="lp lp-ticks absolute inset-0 text-[#34B7F1]">
              <Ticks className="h-full w-full" />
            </span>
          </span>
        </p>
      </div>
      <div className="lp lp-b2 origin-top-left rounded-[1.2em] rounded-tl-[0.3em] bg-white p-[0.9em] text-[0.95em] leading-snug shadow-sm" style={box(10, 226, 136)}>
        {p.reply}
        <p className="mt-[0.2em] text-right text-[0.75em] text-muted">9:43</p>
      </div>
      <div className="flex items-center gap-[0.6em]" style={box(10, 368, 172, 32)}>
        <span className="flex h-full flex-1 items-center rounded-full bg-white px-[1em] text-[0.95em] text-muted">{p.message}</span>
        <span className="grid size-[3.2em] place-items-center rounded-full bg-wa-dark text-white">
          <WhatsAppIcon className="size-[1.5em]" />
        </span>
      </div>
    </div>
  );
}

function SuccessScreen({ p }: P) {
  return (
    <div className="lp lp-s4 absolute inset-0 flex flex-col items-center bg-white pt-[11em] text-center">
      <StatusBar />
      <span className="lp lp-check grid size-[7.2em] place-items-center rounded-full bg-wa text-white shadow-[0_1em_2.4em_-0.6em_rgb(37_211_102/0.7)]">
        <Check className="size-[3.6em]" />
      </span>
      <p className="mt-[1.6em] text-[1.6em] font-bold tracking-[-0.02em]">{p.sentTitle}</p>
      <p className="mt-[0.4em] px-[2em] text-[1em] text-muted">{p.sentSub}</p>
      <div className="mt-[2em] w-[16.8em] rounded-[1.4em] bg-[#F6F7F9] p-[1.1em] text-left text-[0.95em]">
        <p className="flex justify-between">
          <span className="truncate pr-[0.5em] text-muted">{p.products[0]}</span>
          <span className="shrink-0 font-semibold">× 1</span>
        </p>
        <p className="mt-[0.4em] flex justify-between">
          <span className="text-muted">{p.total}</span>
          <span className="font-bold">
            {p.rs} 3,850
          </span>
        </p>
      </div>
    </div>
  );
}

/** Touch indicator, like a screen recording. */
function Cursor() {
  return (
    <span className="lp lp-cursor absolute left-0 top-0 z-20" style={{ width: e(CUR), height: e(CUR) }}>
      <span className="lp lp-tap absolute inset-0 rounded-full border-[0.2em] border-white bg-ink/25 shadow-[0_0.2em_0.8em_rgb(0_0_0/0.25)]" />
      <span className="lp lp-ripple absolute inset-0 rounded-full border-[0.2em] border-ink/40" />
    </span>
  );
}
