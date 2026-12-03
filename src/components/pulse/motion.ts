// Shared motion helpers (Round 2 · T7). One easing everywhere: cubic-bezier(0.2, 0.7, 0.2, 1).
// Charts and tiles animate ONCE when they appear, never again on a data refresh.
import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";

export const EASE = [0.2, 0.7, 0.2, 1] as const;

/** true only during the first `ms` after mount (and never with reduced motion): pass to Recharts isAnimationActive. */
export function useAnimateOnce(ms = 1000) {
  const reduced = useReducedMotion();
  const [on, setOn] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setOn(false), ms);
    return () => clearTimeout(t);
  }, [ms]);
  return on && !reduced;
}

const SEEN = "pulse-seen";
/** true for ~1.3 s when `value` differs from what this device saw last time (live data changed); not on the very first visit. */
export function useChanged(key: string, value: string | number | null) {
  const [flash, setFlash] = useState(false);
  useEffect(() => {
    let seen: Record<string, string | number | null> = {};
    try {
      seen = JSON.parse(localStorage.getItem(SEEN) || "{}");
    } catch {
      /* ignore a corrupted value */
    }
    const changed = key in seen && seen[key] !== value;
    seen[key] = value;
    try {
      localStorage.setItem(SEEN, JSON.stringify(seen));
    } catch {
      /* private storage */
    }
    if (!changed) return undefined;
    setFlash(true);
    const t = setTimeout(() => setFlash(false), 1300);
    return () => clearTimeout(t);
  }, [key, value]);
  return flash;
}
