// Odometer number (ported from Ahmed's dashboard, in the spirit of NumberFlow): every digit is its own wheel, only
// the digits that change move, edges fade softly, motion is a calm zero-bounce ease, and the width eases when a
// digit is added or removed. Going up, wheels roll up; going down, they roll down. Styles: `.odo*` in styles.css.
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";

const STRIP = Array.from({ length: 30 }, (_, i) => i % 10); // 0–9 three times; rest position is the middle band

function Wheel({ digit, dir }: { digit: number; dir: number }) {
  const [idx, setIdx] = useState(digit + 10);
  const [animate, setAnimate] = useState(true);
  const idxRef = useRef(digit + 10);
  const go = (to: number, anim: boolean) => {
    idxRef.current = to;
    setAnimate(anim);
    setIdx(to);
  };
  useLayoutEffect(() => {
    const now = idxRef.current;
    if (now % 10 === digit) return;
    let to = now - (now % 10) + digit;
    if (dir > 0 && to <= now) to += 10;
    if (dir < 0 && to >= now) to -= 10;
    if (to < 0 || to > 29) {
      go(digit + 10, false); // many fast taps: jump, never spin the wrong way
      return;
    }
    go(to, true);
  }, [digit, dir]);
  // after the roll, quietly move back to the middle band so the next roll has room either way
  const settle = () => {
    const now = idxRef.current;
    if (now >= 10 && now <= 19) return;
    go((now % 10) + 10, false);
    requestAnimationFrame(() => requestAnimationFrame(() => setAnimate(true)));
  };
  return (
    <span className="odo-wheel" aria-hidden="true">
      <span
        className={`odo-strip ${animate ? "odo-anim" : ""}`}
        style={{ "--i": idx } as CSSProperties}
        onTransitionEnd={settle}
      >
        {STRIP.map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </span>
    </span>
  );
}

export function Odometer({
  value,
  places = 3,
  className = "",
}: {
  value: number;
  places?: number;
  className?: string;
}) {
  const prev = useRef(value);
  const dir = useRef(1);
  if (value !== prev.current) {
    dir.current = value > prev.current ? 1 : -1;
    prev.current = value;
  }
  const cols = Array.from({ length: places }, (_, k) => places - 1 - k); // high place first
  return (
    <span className={`odo ${className}`} role="img" aria-label={String(value)}>
      {cols.map((p) => {
        const shown = p === 0 || value >= 10 ** p;
        return (
          <span key={p} className={`odo-place ${shown ? "on" : ""}`}>
            <Wheel digit={Math.floor(value / 10 ** p) % 10} dir={dir.current} />
          </span>
        );
      })}
    </span>
  );
}
