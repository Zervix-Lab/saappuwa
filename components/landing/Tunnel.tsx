import type { CSSProperties } from "react";

type TunnelProps = {
  className?: string;
  dark?: boolean;
  /** show the big embossed word in the middle */
  word?: string;
};

const RINGS = [0.2, 0.34, 0.5, 0.7, 0.95, 1.3]; // static depths
const TUBES = [-152, -118, -62, -28, 28, 62, 118, 152]; // light tubes, degrees
const PULSES = [-152, -62, 28, 118, -28, 152]; // tubes that carry moving light

/**
 * The glowing light tunnel from the reference render, in pure CSS.
 * Rings + tubes are STATIC (painted once into normal tiles). Motion comes from
 * small light pulses shooting outward along the tubes, which reads as flying
 * forward but costs only a few tiny composited layers. (Animating the big
 * glowing rings cost tens of MB of GPU memory per ring.)
 */
export function Tunnel({ className = "", dark = false, word }: TunnelProps) {
  return (
    <div aria-hidden className={`tunnel ${dark ? "tunnel--dark" : ""} ${className}`}>
      {RINGS.map((rs) => (
        <span key={rs} className="tunnel-ring" style={{ scale: rs } as CSSProperties} />
      ))}
      {TUBES.map((deg) => (
        <span key={deg} className="tunnel-tube" style={{ rotate: `${deg}deg` }} />
      ))}
      {PULSES.map((deg, i) => (
        <span key={`p${deg}`} className="tunnel-pulse" style={{ rotate: `${deg}deg` }}>
          <span className="tunnel-dash" style={{ animationDelay: `${-i * 0.55}s` }} />
        </span>
      ))}
      {word && (
        <span className="ghost-word text-[clamp(64px,19vw,140px)]" style={{ gridArea: "1 / 1" }}>
          {word}
        </span>
      )}
    </div>
  );
}
