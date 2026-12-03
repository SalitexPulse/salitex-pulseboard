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

export type LoginTheme = "rose" | "emerald";
/** Laptop sign-in panel colour (Huzaifah picks one). `?login=emerald` previews the other. */
export const LOGIN_THEME: LoginTheme = "rose";
/** Phone: keypad on frosted glass over a live background (decided 3 Dec). "current" = plain card, still background. */
export const LOGIN_PHONE_STYLE: "glass-live" | "current" = "glass-live";

const TINTS = [
  "oklch(0.62 0.2 5)", // rose
  "oklch(0.82 0.15 80)", // saffron
  "oklch(0.62 0.12 165)", // emerald
  "oklch(0.5 0.14 320)", // plum
  "oklch(0.86 0.07 10)", // blush
];
const seeded = (seed: number) => {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
};
type Item = {
  kind: "leaf" | "bubble";
  x: number;
  y: number;
  size: number;
  depth: number;
  dur: number;
  delay: number;
  rot: number;
  dx: number;
  dy: number;
  tint: string;
  o: number;
};
/** A fixed, repeatable layout, so the scene looks the same on every visit. Counts stay small: laptop 26, phone 11. */
function layout(bubbles: number, leaves: number, edges = false): Item[] {
  const r = seeded(bubbles * 131 + leaves);
  const spot = () => (edges ? (r() < 0.5 ? r() * 16 : 84 + r() * 16) : r() * 100);
  const out: Item[] = [];
  for (let i = 0; i < bubbles; i++)
    out.push({
      kind: "bubble",
      x: r() * 100,
      y: spot(),
      size: 90 + r() * 230,
      depth: 3 + r() * 3,
      dur: 28 + r() * 32,
      delay: -r() * 40,
      rot: 0,
      dx: (r() - 0.5) * 60,
      dy: (r() - 0.5) * 70,
      tint: TINTS[i % TINTS.length]!,
      o: 0.16 + r() * 0.18,
    });
  for (let i = 0; i < leaves; i++)
    out.push({
      kind: "leaf",
      x: r() * 100,
      y: spot(),
      size: 26 + r() * 84,
      depth: 6 + r() * 8,
      dur: 20 + r() * 26,
      delay: -r() * 30,
      rot: (r() - 0.5) * 80,
      dx: (r() - 0.5) * 50,
      dy: (r() - 0.5) * 60,
      tint: TINTS[(i + 1) % TINTS.length]!,
      o: 0.1 + r() * 0.2,
    });
  return out;
}
const LAPTOP = layout(8, 18);
const PHONE = layout(4, 7, true);

function Scene({ items, className }: { items: Item[]; className: string }) {
  return (
    <div className={className}>
      {items.map((it, i) => (
        <span
          className="ls-item"
          key={i}
          style={
            {
              left: `${it.x}%`,
              top: `${it.y}%`,
              width: it.size,
              height: it.kind === "leaf" ? it.size * 0.72 : it.size,
              "--depth": it.depth,
            } as CSSProperties
          }
        >
          <i
            className={`ls-body ls-${it.kind}`}
            style={
              {
                "--tint": it.tint,
                "--o": it.o,
                "--dur": `${it.dur}s`,
                "--delay": `${it.delay}s`,
                "--rot": `${it.rot}deg`,
                "--dx": `${it.dx}px`,
                "--dy": `${it.dy}px`,
              } as CSSProperties
            }
          >
            {it.kind === "leaf" ? <Leaf /> : null}
          </i>
        </span>
      ))}
    </div>
  );
}

/** Live background: drifting leaves and bubbles. Laptop: 26 items and a gentle mouse parallax. Phone: 11 items, no mouse. */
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

/** The brand side of the card: a bouquet of leaves in our tints. */
export function Bouquet() {
  // every leaf grows from the same base point; the angle is how far it leans (degrees, 0 = pointing right, 90 = up)
  const fan = [
    { up: 168, s: 0.8, c: 2 },
    { up: 146, s: 1.05, c: 0 },
    { up: 124, s: 1.28, c: 1 },
    { up: 102, s: 1.42, c: 3 },
    { up: 80, s: 1.3, c: 0 },
    { up: 58, s: 1.1, c: 2 },
    { up: 36, s: 0.85, c: 4 },
    { up: 112, s: 0.8, c: 4 },
    { up: 70, s: 0.78, c: 1 },
  ];
  return (
    <div className="bouquet" aria-hidden="true">
      <span className="bouquet-blob" />
      {fan.map((l, i) => (
        <Leaf
          key={i}
          className="bouquet-leaf"
          style={
            {
              color: TINTS[l.c],
              // the leaf points 35 degrees below the horizontal by itself (lower right), so subtract that
              "--r": `${-l.up - 35}deg`,
              "--s": l.s,
              "--i": i,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
