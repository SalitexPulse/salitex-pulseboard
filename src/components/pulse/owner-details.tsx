// Ahmed's slide-in panels: the lots, items and stages behind each number, plus a 30-day trend. Uses only HIS data.
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { money } from "@/data/queries";
import { useOwner, useLayers } from "./hooks";
import { PanelFrame } from "./panel-frame";
import {
  FabricBody,
  WarehouseBody,
  CapitalBody,
  LockedBody,
  OwnerAlertsList,
  LATER,
  type LaterKey,
} from "./owner";

const crore = (n: number) => (n / 1e7).toFixed(2);
const TONES: Record<string, string> = {
  fabric: "saffron",
  warehouse: "emerald",
  capital: "indigo",
  alerts: "rose",
};

export function OwnerDetails() {
  const { data } = useOwner();
  const { search, update, close, open } = useLayers();
  const navigate = useNavigate();
  const panel = search.panel;
  const row = search.row;
  const later = LATER.find((l) => l.key === panel);
  const known = [
    "fabric",
    "warehouse",
    "capital",
    "alerts",
    "overview",
    ...LATER.map((l) => l.key),
  ];
  if (panel && !known.includes(panel)) return null;
  const c = data.pulse.cards;
  let title = "";
  let subtitle = "";
  if (panel === "fabric") {
    title = "Fabric age";
    subtitle = c.fabric.connected
      ? `${c.fabric.total} lots in the fabric store · red after ${c.fabric.limit} days`
      : "Not connected yet";
  } else if (panel === "warehouse") {
    title = "Warehouse days";
    subtitle = c.warehouse.connected
      ? `${c.warehouse.count} items · average ${c.warehouse.avgDays} days · limit ${c.warehouse.limit}`
      : "Not connected yet";
  } else if (panel === "capital") {
    title = "Capital blocked";
    subtitle = c.capital.connected
      ? `${money(c.capital.totalRs)} tied up, by stage · Rs ${crore(c.capital.totalRs)} crore`
      : "Not connected yet";
  } else if (panel === "alerts" || panel === "overview") {
    title = "Needs attention";
    subtitle = `${data.alerts.length} open`;
  } else if (later) {
    title = later.title;
    subtitle = `${later.phase === "NEXT" ? "Next" : "Later"} · not connected yet`;
  }
  const tone = later ? later.tone : (TONES[panel ?? ""] ?? "rose");
  return (
    <PanelFrame
      panel={panel}
      row={row}
      title={title}
      tone={tone}
      root="Overview"
      subtitle={subtitle}
      onBack={() => update(panel ? { panel } : {})}
    >
      {panel === "fabric" && <FabricBody />}
      {panel === "warehouse" && <WarehouseBody />}
      {panel === "capital" && <CapitalBody />}
      {(panel === "alerts" || panel === "overview") && (
        <>
          <OwnerAlertsList alerts={data.alerts} onOpen={(card) => open(card)} />
          <Button
            variant="outline"
            size="sm"
            className="pulse-button mt-4"
            onClick={() => {
              close();
              void navigate({ to: "/settings", search: {} });
            }}
          >
            Change what turns red
          </Button>
        </>
      )}
      {later && <LockedBody k={later.key as LaterKey} />}
    </PanelFrame>
  );
}
