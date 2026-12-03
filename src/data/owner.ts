// Ahmed's view (Round 2 · T16): the same answers as the STL server's /api/pulse, /api/alerts, /api/settings and
// /api/trend. In the demo they come from sample.json and Ahmed's limits are kept on this device.
// Later only this file changes (to fetch /api/*); the field names stay.
import sample from "./sample.json";

export type OwnerPulse = (typeof sample)["ahmed-pulse"];
export type OwnerSettings = (typeof sample)["ahmed-settings"]["settings"];
export type OwnerAlert = {
  id: string;
  rule: "fabric_over" | "warehouse_over";
  ref: string;
  severity: "red" | "amber";
  card: "fabric" | "warehouse";
  title: string;
  body: string;
  openedAt: string;
};
export const OWNER_LIMITS = [
  "fabricDays",
  "warehouseDays",
  "finishedDays",
  "outletStockDays",
] as const;
export type OwnerLimit = (typeof OWNER_LIMITS)[number];
export const TREND_KEYS = [
  "fabric_red",
  "fabric_red_value",
  "warehouse_oldest_days",
  "warehouse_avg_days",
  "capital_total",
] as const;
export type TrendKey = (typeof TREND_KEYS)[number];
export type TrendPoint = { day: string; value: number };

const KEY = "pulse-owner-settings";
function stored(): Partial<OwnerSettings> {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}") as Partial<OwnerSettings>;
  } catch {
    return {};
  }
}
export const ownerSettings = (): OwnerSettings => ({
  ...sample["ahmed-settings"].settings,
  ...stored(),
});
const sumOf = <T>(rows: T[], f: (r: T) => number) => rows.reduce((s, r) => s + f(r), 0);
const rupees = (n: number) =>
  n >= 1e7
    ? `Rs ${(n / 1e7).toFixed(2)} Cr`
    : n >= 1e5
      ? `Rs ${(n / 1e5).toFixed(1)} lakh`
      : `Rs ${Math.round(n).toLocaleString("en-US")}`;

/** Same rules as the server (server/settings.js): limits are whole days 1–365, times look like 08:00. */
export function cleanOwnerSettings(
  input: Partial<OwnerSettings>,
  current: OwnerSettings,
): { value: OwnerSettings } | { error: string } {
  const out = { ...current };
  for (const k of OWNER_LIMITS) {
    if (input[k] === undefined) continue;
    const n = Number(input[k]);
    if (!Number.isInteger(n) || n < 1 || n > 365)
      return { error: "Limits must be whole days from 1 to 365" };
    out[k] = n;
  }
  for (const k of ["quietStart", "quietEnd", "morningBrief"] as const) {
    if (input[k] === undefined) continue;
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(input[k])))
      return { error: "Times must look like 08:00" };
    out[k] = String(input[k]);
  }
  if (input.whatsappTo !== undefined) {
    const t = String(input.whatsappTo).trim().replace(/[\s-]/g, "");
    if (t && !/^\+?\d{10,15}$/.test(t))
      return { error: "WhatsApp number should be like +92 300 1234567" };
    out.whatsappTo = t;
  }
  if (input.whatsappOn !== undefined) out.whatsappOn = Boolean(input.whatsappOn);
  if (out.whatsappOn && !out.whatsappTo) return { error: "Add a WhatsApp number first" };
  return { value: out };
}

/** A limit changed: every lot and item is re-judged at once (red = MORE days than the limit). */
export function applyOwnerLimits(pulse: OwnerPulse, s: OwnerSettings): OwnerPulse {
  const f = pulse.cards.fabric;
  const lots = f.lots.map((l) => ({ ...l, red: l.days > s.fabricDays }));
  const red = lots.filter((l) => l.red);
  const w = pulse.cards.warehouse;
  const items = w.items.map((x) => ({ ...x, over: x.days > s.warehouseDays }));
  return {
    ...pulse,
    settings: s,
    cards: {
      ...pulse.cards,
      fabric: {
        ...f,
        limit: s.fabricDays,
        lots,
        red: red.length,
        redMetres: sumOf(red, (l) => l.metres),
        redValueRs: sumOf(red, (l) => l.valueRs),
        oldest: lots[0] ?? f.oldest,
      },
      warehouse: {
        ...w,
        limit: s.warehouseDays,
        items,
        over: items.filter((x) => x.over).length,
        oldest: items[0] ?? w.oldest,
      },
    },
  };
}

/** One alert per red lot, plus one for the warehouse: the same words the STL server sends (server/alerts.js). */
export function ownerAlertsFor(pulse: OwnerPulse): OwnerAlert[] {
  const out: OwnerAlert[] = [];
  const at = pulse.takenAt;
  const f = pulse.cards.fabric;
  for (const l of f.lots.filter((x) => x.red))
    out.push({
      id: `fabric_over:${l.id}`,
      rule: "fabric_over",
      ref: l.id,
      severity: "red",
      card: "fabric",
      title: `Fabric lot ${l.id} past ${f.limit} days`,
      body: `${l.fabric} · ${Math.round(l.metres).toLocaleString("en-US")} m · ${l.days} days in store · ${rupees(l.valueRs)}`,
      openedAt: at,
    });
  const w = pulse.cards.warehouse;
  if (w.oldest && w.oldestDays > w.limit)
    out.push({
      id: `warehouse_over:${w.oldest.id}`,
      rule: "warehouse_over",
      ref: w.oldest.id,
      severity: "amber",
      card: "warehouse",
      title: `Warehouse stock ${w.oldestDays} days old`,
      body: `${w.oldest.name} · ${w.over} items past ${w.limit} days · oldest ${rupees(w.oldest.valueRs)}`,
      openedAt: at,
    });
  return out;
}

export const getTrend = async (key: TrendKey): Promise<TrendPoint[]> =>
  (sample[`ahmed-trend-${key}`] as { points: TrendPoint[] }).points;

/** Ahmed's numbers. In the demo the reading is always "2 minutes ago", so the freshness chip shows live. */
export const getPulse = async (now = Date.now()): Promise<OwnerPulse> => {
  const taken = new Date(now - 2 * 60000).toISOString();
  return applyOwnerLimits(
    { ...sample["ahmed-pulse"], takenAt: taken, receivedAt: taken },
    ownerSettings(),
  );
};
export const getOwnerAlerts = async (now = Date.now()): Promise<OwnerAlert[]> =>
  ownerAlertsFor(await getPulse(now));
export const getOwnerSettings = async () => ({ settings: ownerSettings(), whatsappReady: false });
export async function saveOwnerSettings(input: Partial<OwnerSettings>) {
  const cleaned = cleanOwnerSettings(input, ownerSettings());
  if ("error" in cleaned) throw new Error(cleaned.error);
  localStorage.setItem(KEY, JSON.stringify(cleaned.value));
  return { settings: cleaned.value };
}
