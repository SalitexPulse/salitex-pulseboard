// The slide-in sheet used by every detail panel (Basit's and Ahmed's): scrim, motion, toolbar, focus handling.
// Opening and closing mirror each other, with the same easing as the rest of the app.
import { useEffect, useRef, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { label } from "@/data/queries";
import { useLayers } from "./hooks";
import { EASE } from "./motion";

export function PanelFrame({
  panel,
  row,
  title,
  tone,
  root,
  subtitle,
  source,
  crumb,
  onBack,
  children,
}: {
  panel: string | undefined;
  row: string | undefined;
  title: string;
  tone: string;
  root: string;
  subtitle?: string;
  source?: string;
  crumb?: string;
  onBack: () => void;
  children: ReactNode;
}) {
  const { close } = useLayers();
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!panel) return;
    const previous = document.activeElement;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "Tab") {
        const elements = ref.current?.querySelectorAll<HTMLElement>(
          'button,a,input,[tabindex="0"]',
        );
        const first = elements?.[0];
        const last = elements?.[elements.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = old;
      document.removeEventListener("keydown", key);
      if (previous instanceof HTMLElement) previous.focus();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panel]);
  return (
    <AnimatePresence>
      {panel && (
        <>
          <motion.div
            className="sheet-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: EASE }}
            onClick={close}
          />
          <motion.div
            ref={ref}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`detail-panel ${tone}`}
            initial={reduced ? { opacity: 0 } : { opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0, transition: { duration: 0.32, ease: EASE } }}
            exit={
              reduced
                ? { opacity: 0 }
                : { opacity: 0, x: 24, transition: { duration: 0.2, ease: EASE } }
            }
          >
            <div className="panel-toolbar">
              <div className="flex items-center gap-2">
                {row && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="icon-button"
                    aria-label="Back to summary"
                    onClick={onBack}
                  >
                    <ArrowLeft />
                  </Button>
                )}
                <span className="breadcrumb">
                  {root} › {crumb ?? label(panel)}
                  {row ? ` › ${label(row)}` : ""}
                </span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="icon-button"
                aria-label="Close details"
                onClick={close}
              >
                <X />
              </Button>
            </div>
            {source ? (
              <span className="chip src-chip mb-3">{source}</span>
            ) : (
              <span className="chip sample-chip mb-3">SAMPLE DATA</span>
            )}
            <h2>{title}</h2>
            <p className="panel-subtitle">
              {subtitle ?? `26 November 2026 · ${row ? "Selected records" : "Yesterday’s numbers"}`}
            </p>
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
