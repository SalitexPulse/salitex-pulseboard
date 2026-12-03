// Rasheed's E-Commerce Sale Report, as the portal reads it. Every screen goes through this file.
// The numbers come from the STL server after sign-in (GET /api/ecom/daily-report) and are never part of the
// downloaded code: nothing is loaded, nothing is shown (the screens say "waiting for data").
import { queryOptions } from "@tanstack/react-query";
import { ApiError, apiGet } from "./api";
import type { ReportData, OnlineDay, Collection, Design } from "./report/types";

export type { ReportData, OnlineDay, Collection, Design };
/** What the server sends: the report plus when it was loaded and which days it holds. */
export type LoadedReport = ReportData & { loadedAt?: string; days?: string[] };
export const getReport = (date?: string) =>
  apiGet<LoadedReport>(`/api/ecom/daily-report${date ? `?date=${encodeURIComponent(date)}` : ""}`);
export const reportQuery = queryOptions({
  queryKey: ["report", "latest"],
  staleTime: 300_000,
  gcTime: 86_400_000,
  networkMode: "always",
  retry: (count, error) =>
    !(error instanceof ApiError && [401, 403, 404].includes(error.status)) && count < 2,
  queryFn: () => getReport(),
});
/** True when the server simply has no report yet (not an error to retry). */
export const reportMissing = (e: unknown) => e instanceof ApiError && e.status === 404;

const sum = <T>(rows: T[], pick: (r: T) => number | null) =>
  rows.reduce((s, r) => s + (pick(r) ?? 0), 0);
const pct = (a: number, b: number) => (b ? (a / b) * 100 : null);
export const day = (date: string) => Number(date.slice(8, 10));
export const dayLabel = (date: string) =>
  `${new Date(`${date}T12:00:00`).toLocaleDateString("en", { weekday: "short" })} ${Number(date.slice(8, 10))}`;
export const longDay = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("en", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

/** the numbers behind the target ring (all but `requiredVsAvg` are Rasheed's own cells) */
export function targetPace(r: ReportData) {
  const t = r.target;
  return {
    ...t,
    achievedPct: Math.round((t.achieved / t.monthly) * 100),
    forecastPct: Math.round((t.forecast / t.monthly) * 100),
    forecastGap: t.forecast - t.monthly,
    requiredVsAvg: t.remainingPerDay / t.avgPerDay,
  };
}

/** Yesterday (the last report day) against the average of the 7 days before it. */
export function yesterday(r: ReportData) {
  const d = r.daily;
  const last = d[d.length - 1]!;
  const prev = d.slice(-8, -1);
  const prevAvg = sum(prev, (x) => x.value) / prev.length;
  const unstitched = r.mixYesterday["Unstitched"] ?? 0;
  return {
    date: last.date,
    suits: last.suits,
    value: last.value,
    vsWeekPct: Math.round((last.value / prevAvg - 1) * 100),
    unstitchedPct: Math.round((unstitched / last.suits) * 100),
    onSalePct: Math.round((r.mixSplit.yesterday.onSale / last.suits) * 100),
  };
}

/** the daily table in the order of the report, with Rasheed's ratios recomputed from his base columns */
export function onlineDay(o: OnlineDay, suits: number) {
  const finalNet = o.net - o.marketplaces;
  return {
    ...o,
    suits,
    finalNet,
    finalGross: o.gross - o.marketplaces,
    aov: Math.round(finalNet / o.orders),
    cpo: Math.round(o.spend / o.orders),
    crPct: o.traffic ? (o.orders / o.traffic) * 100 : null,
    costPct: finalNet ? (o.spend / finalNet) * 100 : null,
    roi: o.spend ? finalNet / o.spend : null,
    upt: o.orders ? suits / o.orders : null,
    asp: suits ? Math.round(finalNet / suits) : null,
    returnPct: o.gtechSale ? ((o.gtechReturn ?? 0) / o.gtechSale) * 100 : null,
    gtechNet:
      o.gtechSale === null && o.gtechReturn === null
        ? null
        : (o.gtechSale ?? 0) - (o.gtechReturn ?? 0),
  };
}
export type OnlineRow = ReturnType<typeof onlineDay>;
export const onlineRows = (r: ReportData): OnlineRow[] =>
  r.online.map((o, i) => onlineDay(o, r.daily[i]?.suits ?? 0));

export function adsMonth(r: ReportData) {
  const rows = onlineRows(r);
  const spend = sum(rows, (x) => x.spend);
  const net = sum(rows, (x) => x.finalNet);
  const orders = sum(rows, (x) => x.orders);
  const traffic = sum(rows, (x) => x.traffic);
  const suits = sum(rows, (x) => x.suits);
  const gSale = sum(rows, (x) => x.gtechSale);
  const gReturn = sum(rows, (x) => x.gtechReturn);
  return {
    rows,
    spend,
    net,
    orders,
    traffic,
    costPct: pct(spend, net) ?? 0,
    cpo: Math.round(spend / orders),
    crPct: pct(orders, traffic) ?? 0,
    roi: spend ? net / spend : 0,
    aov: Math.round(net / orders),
    upt: suits / orders,
    asp: Math.round(net / suits),
    gtechSale: gSale,
    gtechReturn: gReturn,
    returnPct: pct(gReturn, gSale) ?? 0,
  };
}

/** The four channels. LAAM's spend is missing in Rasheed's summary; `blendedPct` counts it (15% as in his own table). */
export function channels(r: ReportData) {
  const laam = r.platforms.find((p) => p.platform.startsWith("LAAM"));
  const laamSpend = laam ? Math.round(laam.value * (laam.spendPct / 100)) : 0;
  const reportedSpend = sum(r.platforms, (p) => p.spend);
  const orders = sum(r.platforms, (p) => p.orders);
  const value = sum(r.platforms, (p) => p.value);
  return {
    rows: r.platforms.map((p) => ({
      ...p,
      series:
        p.platform === "Online"
          ? onlineRows(r).map((x) => x.finalNet)
          : p.platform === "Sanaullah"
            ? r.sanaullah.map((x) => x.value)
            : p.platform === "Daraz"
              ? r.daraz.map((x) => x.value)
              : r.laam.map((x) => x.value),
    })),
    orders,
    value,
    reportedSpend,
    reportedPct: pct(reportedSpend, value) ?? 0,
    blendedSpend: reportedSpend + laamSpend,
    blendedPct: pct(reportedSpend + laamSpend, value) ?? 0,
  };
}

export const mixRows = (r: ReportData) => {
  const y = sum(Object.values(r.mixYesterday), (x) => x);
  const m = sum(Object.values(r.mixMonth), (x) => x);
  return Object.keys(r.mixMonth).map((type) => ({
    type,
    yesterday: r.mixYesterday[type] ?? 0,
    yesterdayPct: pct(r.mixYesterday[type] ?? 0, y) ?? 0,
    month: r.mixMonth[type] ?? 0,
    monthPct: pct(r.mixMonth[type] ?? 0, m) ?? 0,
  }));
};

/** sell-through and flags for one collection */
export function collectionStats(c: Collection, onDate: string) {
  const added = sum(c.designs, (d) => d.added);
  const sold = sum(c.designs, (d) => d.sold);
  const available = sum(c.designs, (d) => d.available);
  const yesterday = sum(c.designs, (d) => d.yesterday);
  const launched = new Date(
    `${c.launched.length === 7 ? `${c.launched}-01` : c.launched}T12:00:00`,
  );
  const ageDays = Math.round(
    (new Date(`${onDate}T12:00:00`).getTime() - launched.getTime()) / 86_400_000,
  );
  const soldPct = added ? Math.round((sold / added) * 100) : 0;
  return {
    name: c.name,
    designs: c.designs,
    live: c.designs.filter((d) => d.added > 0).length,
    added,
    sold,
    available,
    yesterday,
    value: sum(c.designs, (d) => d.sold * d.price),
    soldPct,
    ageDays,
    slow: ageDays > 14 && soldPct < 10,
    price: c.price,
    launched: c.launched,
  };
}
export const designFlags = (d: Design, ageDays: number) => {
  const flags: string[] = [];
  if (d.added === 0) flags.push("not live");
  else if (d.available <= 20 && d.yesterday > 0) flags.push("sells out soon");
  else if (ageDays > 14 && (d.sold / d.added) * 100 < 10) flags.push("slow");
  return flags;
};
export const collectionsView = (r: ReportData) =>
  r.collections
    .map((c) => collectionStats(c, r.reportDate))
    .sort((a, b) => b.yesterday - a.yesterday || b.sold - a.sold);

export function stockView(r: ReportData) {
  const total = sum(r.stockByType, (t) => t.afterDiscount);
  const locations = r.stockByLocation.map((l) => ({ ...l, diff: l.qty - l.gtechQty }));
  return {
    types: r.stockByType
      .map((t) => ({ ...t, sharePct: Math.round((t.afterDiscount / total) * 100) }))
      .sort((a, b) => b.afterDiscount - a.afterDiscount),
    categories: r.stockByCategory,
    locations,
    totals: {
      qty: sum(r.stockByType, (t) => t.qty),
      retail: sum(r.stockByType, (t) => t.retail),
      afterDiscount: total,
      designs: sum(r.stockByType, (t) => t.designs),
      qtyChange: sum(r.stockByType, (t) => t.qtyChange),
      gtechQty: sum(r.stockByLocation, (l) => l.gtechQty),
      diff: sum(locations, (l) => l.diff),
    },
  };
}

/** The 3–5 things worth Basit's attention, in the portal's alert shape (`ecom_` prefix keeps them apart from Ahmed's). */
export function reportAlerts(r: ReportData) {
  const t = targetPace(r);
  const stock = stockView(r);
  const ads = adsMonth(r);
  const cols = collectionsView(r);
  const out: {
    id: string;
    severity: "red" | "amber";
    card: string;
    title: string;
    body: string;
  }[] = [];
  if (t.forecastGap < 0)
    out.push({
      id: "ecom_target",
      severity: "red",
      card: "r-target",
      title: "Month target at risk",
      body: `Heading for ${(t.forecast / 1e7).toFixed(2)} crore of ${(t.monthly / 1e7).toFixed(1)}`,
    });
  if (stock.totals.diff < 0)
    out.push({
      id: "ecom_stock_gap",
      severity: "red",
      card: "r-stock",
      title: "GTech and website differ",
      body: `${Math.abs(stock.totals.diff).toLocaleString()} pieces off across ${stock.locations.length} locations`,
    });
  const slow = cols.filter((c) => c.slow);
  if (slow.length)
    out.push({
      id: "ecom_slow",
      severity: "amber",
      card: "r-collections",
      title: `${slow.length} collections selling slowly`,
      body: slow
        .map((c) => c.name)
        .slice(0, 3)
        .join(" · "),
    });
  const soon = cols.flatMap((c) =>
    c.designs.filter((d) => designFlags(d, c.ageDays).includes("sells out soon")),
  );
  if (soon.length)
    out.push({
      id: "ecom_sellout",
      severity: "amber",
      card: "r-collections",
      title: `${soon.length} designs selling out`,
      body: "Under 20 left and sold yesterday",
    });
  out.push({
    id: "ecom_ads",
    severity: "amber",
    card: "ads",
    title: `Ad cost ${ads.costPct.toFixed(0)}% of net sales`,
    body: `Rs ${(ads.spend / 1e5).toFixed(1)} lakh spent · ${ads.cpo.toLocaleString()} per order`,
  });
  return out.slice(0, 5);
}
