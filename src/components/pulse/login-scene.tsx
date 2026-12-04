import { useEffect, useRef, type CSSProperties } from "react";

/** The Salitex leaf: the mark above the "I" in the wordmark (path 8 of public/salitex-logo.svg). */
export const LEAF_PATH = "M136.66,3.05h9.17s7.14,1.73,6.37,10.8Z";
export function Leaf({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg
      className={className}
      style={style}
      viewBox="135.6 2.2 17.6 12.6"
      aria-hidden="true"
      focusable="false"
    >
      <path d={LEAF_PATH} fill="currentColor" />
    </svg>
  );
}

/** Glass variant for the sign-in card (Huzaifah picked "frame" on 4 Dec): "thick" = bright rim and inner glow, "frame" = hairline edge. `?glass=frame` previews B. */
export type LoginGlass = "thick" | "frame";
export const LOGIN_GLASS: LoginGlass = "frame";

type Sphere = {
  kind: "sphere";
  tone: "blush" | "peach" | "mint";
  size: number;
  left: string;
  top: string;
  depth: number;
  dur: number;
  delay: number;
  dx: number;
  dy: number;
};
type Leafy = {
  kind: "leaf";
  size: number;
  left: string;
  top: string;
  depth: number;
  dur: number;
  delay: number;
  rot: number;
  dx: number;
  dy: number;
  tint: string;
  o: number;
};
type Item = Sphere | Leafy;

const ROSE = "oklch(0.62 0.2 5)";
const SAFFRON = "oklch(0.8 0.15 80)";
const MINT = "oklch(0.7 0.11 165)";
const PLUM = "oklch(0.5 0.14 320)";

/** Laptop: 4 spheres + 8 leaves. One big sphere half behind the card's top-right corner, one peeking out bottom-left. */
const LAPTOP: Item[] = [
  {
    kind: "sphere",
    tone: "blush",
    size: 380,
    left: "calc(50% + 110px)",
    top: "calc(50% - 400px)",
    depth: 5,
    dur: 34,
    delay: -6,
    dx: -14,
    dy: 12,
  },
  {
    kind: "sphere",
    tone: "mint",
    size: 300,
    left: "calc(50% - 560px)",
    top: "calc(50% + 190px)",
    depth: 4,
    dur: 40,
    delay: -14,
    dx: 16,
    dy: -10,
  },
  {
    kind: "sphere",
    tone: "peach",
    size: 190,
    left: "calc(50% + 330px)",
    top: "calc(50% + 150px)",
    depth: 6,
    dur: 28,
    delay: -3,
    dx: -10,
    dy: 14,
  },
  {
    kind: "sphere",
    tone: "blush",
    size: 130,
    left: "calc(50% - 470px)",
    top: "calc(50% - 330px)",
    depth: 7,
    dur: 24,
    delay: -9,
    dx: 12,
    dy: 10,
  },
  {
    kind: "leaf",
    size: 74,
    left: "calc(50% - 330px)",
    top: "calc(50% - 300px)",
    depth: 12,
    dur: 26,
    delay: -4,
    rot: -24,
    dx: 12,
    dy: 16,
    tint: ROSE,
    o: 0.5,
  },
  {
    kind: "leaf",
    size: 52,
    left: "calc(50% + 300px)",
    top: "calc(50% - 150px)",
    depth: 10,
    dur: 22,
    delay: -11,
    rot: 28,
    dx: -14,
    dy: 10,
    tint: SAFFRON,
    o: 0.6,
  },
  {
    kind: "leaf",
    size: 90,
    left: "calc(50% + 250px)",
    top: "calc(50% + 300px)",
    depth: 12,
    dur: 30,
    delay: -7,
    rot: -10,
    dx: 10,
    dy: -14,
    tint: MINT,
    o: 0.5,
  },
  {
    kind: "leaf",
    size: 44,
    left: "calc(50% - 430px)",
    top: "calc(50% + 20px)",
    depth: 9,
    dur: 20,
    delay: -2,
    rot: 14,
    dx: 14,
    dy: 12,
    tint: PLUM,
    o: 0.4,
  },
  {
    kind: "leaf",
    size: 60,
    left: "calc(50% - 250px)",
    top: "calc(50% + 360px)",
    depth: 11,
    dur: 27,
    delay: -13,
    rot: 32,
    dx: -12,
    dy: -12,
    tint: ROSE,
    o: 0.45,
  },
  {
    kind: "leaf",
    size: 36,
    left: "calc(50% + 120px)",
    top: "calc(50% - 340px)",
    depth: 8,
    dur: 18,
    delay: -5,
    rot: -30,
    dx: 10,
    dy: 14,
    tint: MINT,
    o: 0.55,
  },
  {
    kind: "leaf",
    size: 48,
    left: "calc(50% + 440px)",
    top: "calc(50% - 20px)",
    depth: 10,
    dur: 25,
    delay: -9,
    rot: 8,
    dx: -10,
    dy: 12,
    tint: SAFFRON,
    o: 0.45,
  },
  {
    kind: "leaf",
    size: 40,
    left: "calc(50% - 60px)",
    top: "calc(50% + 400px)",
    depth: 9,
    dur: 23,
    delay: -1,
    rot: -18,
    dx: 12,
    dy: -10,
    tint: PLUM,
    o: 0.35,
  },
];
/** Phone: 3 spheres + 4 leaves, at the edges of the screen (battery friendly, no mouse). */
const PHONE: Item[] = [
  {
    kind: "sphere",
    tone: "blush",
    size: 190,
    left: "calc(50% + 50px)",
    top: "-70px",
    depth: 0,
    dur: 36,
    delay: -6,
    dx: -10,
    dy: 8,
  },
  {
    kind: "sphere",
    tone: "mint",
    size: 170,
    left: "-60px",
    top: "calc(100% - 120px)",
    depth: 0,
    dur: 42,
    delay: -14,
    dx: 10,
    dy: -8,
  },
  {
    kind: "sphere",
    tone: "peach",
    size: 110,
    left: "calc(100% - 70px)",
    top: "calc(100% - 200px)",
    depth: 0,
    dur: 32,
    delay: -3,
    dx: -8,
    dy: 10,
  },
  {
    kind: "leaf",
    size: 70,
    left: "-14px",
    top: "70px",
    depth: 0,
    dur: 28,
    delay: -4,
    rot: -24,
    dx: 8,
    dy: 12,
    tint: ROSE,
    o: 0.55,
  },
  {
    kind: "leaf",
    size: 56,
    left: "calc(100% - 46px)",
    top: "26%",
    depth: 0,
    dur: 24,
    delay: -11,
    rot: 28,
    dx: -8,
    dy: 10,
    tint: SAFFRON,
    o: 0.65,
  },
  {
    kind: "leaf",
    size: 80,
    left: "calc(100% - 90px)",
    top: "calc(100% - 70px)",
    depth: 0,
    dur: 30,
    delay: -7,
    rot: -10,
    dx: 8,
    dy: -10,
    tint: MINT,
    o: 0.55,
  },
  {
    kind: "leaf",
    size: 46,
    left: "6px",
    top: "62%",
    depth: 0,
    dur: 22,
    delay: -2,
    rot: 14,
    dx: 10,
    dy: 8,
    tint: PLUM,
    o: 0.4,
  },
];

function Scene({ items, className }: { items: Item[]; className: string }) {
  return (
    <div className={className}>
      {items.map((it, i) => (
        <span
          className="ls-item"
          key={i}
          style={
            {
              left: it.left,
              top: it.top,
              width: it.size,
              height: it.kind === "leaf" ? it.size * 0.72 : it.size,
              "--depth": it.depth,
            } as CSSProperties
          }
        >
          <i
            className={`ls-body ${it.kind === "sphere" ? `ls-sphere sph-${it.tone}` : "ls-leaf"}`}
            style={
              {
                "--dur": `${it.dur}s`,
                "--delay": `${it.delay}s`,
                "--dx": `${it.dx}px`,
                "--dy": `${it.dy}px`,
                ...(it.kind === "leaf"
                  ? { "--tint": it.tint, "--o": it.o, "--rot": `${it.rot}deg` }
                  : { "--rot": "0deg" }),
              } as unknown as CSSProperties
            }
          >
            {it.kind === "leaf" ? <Leaf /> : null}
          </i>
        </span>
      ))}
    </div>
  );
}

/** Live background: floating spheres and leaves. Laptop gets a gentle mouse parallax; phone only floats. */
export function LoginBackdrop() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const paused = () => el.toggleAttribute("data-paused", document.hidden);
    document.addEventListener("visibilitychange", paused);
    paused();
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mouse = matchMedia("(pointer: fine)").matches;
    let off = () => {};
    if (!calm && mouse) {
      let tx = 0;
      let ty = 0;
      let cx = 0;
      let cy = 0;
      let raf = 0;
      const step = () => {
        cx += (tx - cx) * 0.08;
        cy += (ty - cy) * 0.08;
        el.style.setProperty("--px", cx.toFixed(3));
        el.style.setProperty("--py", cy.toFixed(3));
        raf =
          Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002 ? requestAnimationFrame(step) : 0;
      };
      const move = (e: PointerEvent) => {
        tx = -((e.clientX / innerWidth) * 2 - 1);
        ty = -((e.clientY / innerHeight) * 2 - 1);
        if (!raf) raf = requestAnimationFrame(step);
      };
      window.addEventListener("pointermove", move, { passive: true });
      off = () => {
        window.removeEventListener("pointermove", move);
        cancelAnimationFrame(raf);
      };
    }
    return () => {
      document.removeEventListener("visibilitychange", paused);
      off();
    };
  }, []);
  return (
    <div className="login-backdrop" ref={ref} aria-hidden="true">
      <Scene items={LAPTOP} className="ls-scene ls-laptop" />
      <Scene items={PHONE} className="ls-scene ls-phone" />
    </div>
  );
}

/** Chromium can bend what is behind the glass (SVG displacement inside backdrop-filter). Other browsers get plain blur. */
export function refractionSupported() {
  if (typeof CSS === "undefined" || !CSS.supports) return false;
  const chromium = (
    navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } }
  ).userAgentData?.brands?.some((b) => /Chromium/i.test(b.brand));
  return Boolean(chromium) && CSS.supports("backdrop-filter", "url(#lg-refract)");
}
/** The hidden SVG filter the glass card refers to. */
export function RefractDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      <filter
        id="lg-refract"
        x="-5%"
        y="-5%"
        width="110%"
        height="110%"
        colorInterpolationFilters="sRGB"
      >
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.006 0.009"
          numOctaves="1"
          seed="7"
          result="noise"
        />
        <feGaussianBlur in="noise" stdDeviation="2" result="soft" />
        <feDisplacementMap
          in="SourceGraphic"
          in2="soft"
          scale="16"
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>
    </svg>
  );
}
