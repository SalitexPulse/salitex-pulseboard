import { useState } from "react";
import logo from "@/lib/pulse/logo";

/** The one "Salitex + Pulse" lockup used on sign-in, offline page, sidebar and phone header. */
export function BrandMark({ size }: { size: "lg" | "md" | "inline" }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className={`brand-mark brand-mark--${size}`}>
      {broken ? (
        <span className="brand-word">SALITEX</span>
      ) : (
        <img src={logo.url} alt="Salitex" onError={() => setBroken(true)} />
      )}
      <span className="brand-pulse">Pulse</span>
    </span>
  );
}
