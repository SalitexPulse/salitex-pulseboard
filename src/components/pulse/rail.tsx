// The right column shell shared by both owners: full on Today, a slim rail (bell + count) on every other screen
// that expands and collapses smoothly. The owner-specific content is passed in.
import type { ReactNode } from "react";
import { Bell, ChevronsLeft, ChevronsRight } from "lucide-react";

export function RailShell({
  count,
  screen,
  railOpen,
  onToggle,
  alerts,
  secondary,
}: {
  count: number;
  screen: string;
  railOpen: boolean;
  onToggle?: (() => void) | undefined;
  alerts: ReactNode;
  secondary?: ReactNode;
}) {
  const isToday = screen === "today";
  const state = isToday || railOpen ? "rail-open" : "rail-closed";
  return (
    <aside className={`attention-rail ${state}`} aria-label="Needs attention">
      {!isToday && (
        <div className="rail-slim">
          <button
            type="button"
            className="rail-icon"
            onClick={onToggle}
            aria-label={railOpen ? "Minimise alerts" : `Show ${count} alerts`}
            aria-expanded={railOpen}
            title={railOpen ? "Minimise" : `${count} need attention`}
          >
            <Bell size={18} />
            {count > 0 && <span className="rail-badge">{count}</span>}
          </button>
          <button
            type="button"
            className="rail-icon rail-chevron"
            onClick={onToggle}
            aria-label={railOpen ? "Minimise" : "Expand"}
            title={railOpen ? "Minimise" : "Expand"}
          >
            {railOpen ? <ChevronsRight size={18} /> : <ChevronsLeft size={18} />}
          </button>
        </div>
      )}
      <div className="rail-body">
        <div>
          <div className="attention-title">
            <h3>Needs attention</h3>
            <small>{count} today</small>
          </div>
          {alerts}
        </div>
        {isToday && secondary && <div className="rail-secondary">{secondary}</div>}
      </div>
    </aside>
  );
}
