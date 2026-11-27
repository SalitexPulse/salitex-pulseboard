import { queryOptions } from "@tanstack/react-query";
import * as api from "./api";
export const pulseQuery = queryOptions({
  queryKey: ["pulse", "sample-v1"],
  staleTime: 300_000,
  gcTime: 86_400_000,
  networkMode: "always",
  queryFn: async () => {
    const [
      board,
      channel,
      city,
      hour,
      collection,
      ads,
      bestsellers,
      design,
      stock,
      fulfilment,
      complaints,
      orders,
      reports,
      settings,
      alerts,
    ] = await Promise.all([
      api.getBoard(),
      api.getSales("channel"),
      api.getSales("city"),
      api.getSales("hour"),
      api.getSales("collection"),
      api.getAds(),
      api.getBestSellers(),
      api.getDesign("SLX-2231"),
      api.getStock(),
      api.getFulfilment(),
      api.getComplaints(),
      api.getOrders(),
      api.getReports(),
      api.getSettings(),
      api.getAlerts(),
    ]);
    return {
      board,
      channel,
      city,
      hour,
      collection,
      ads,
      bestsellers,
      design,
      stock,
      fulfilment,
      complaints,
      orders,
      reports,
      settings,
      alerts,
    };
  },
});

export type PulseSearch = { panel?: string; by?: string; row?: string; q?: string };
export function validatePulseSearch(raw: Record<string, unknown>): PulseSearch {
  const result: PulseSearch = {};
  for (const key of ["panel", "by", "row", "q"] as const)
    if (typeof raw[key] === "string") result[key] = raw[key];
  return result;
}
export const money = (n: number | null, precise = false) =>
  n === null
    ? "not connected"
    : precise
      ? `Rs ${n.toLocaleString("en-PK")}`
      : Math.abs(n) >= 10_000_000
        ? `Rs ${(n / 10_000_000).toFixed(1)} crore`
        : Math.abs(n) >= 100_000
          ? `Rs ${(n / 100_000).toFixed(1)} lakh`
          : `Rs ${n.toLocaleString("en-PK")}`;
export const label = (s: string | number) =>
  typeof s === "number"
    ? `${s}:00`
    : s === "abroad"
      ? "International"
      : s.charAt(0).toUpperCase() + s.slice(1).replaceAll("_", " ");
