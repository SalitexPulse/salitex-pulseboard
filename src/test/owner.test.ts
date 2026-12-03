import { beforeEach, describe, expect, it } from "vitest";
import {
  getPulse,
  getOwnerAlerts,
  getOwnerSettings,
  saveOwnerSettings,
  getTrend,
  cleanOwnerSettings,
  applyOwnerLimits,
  ownerSettings,
  TREND_KEYS,
} from "@/data/owner";
import sample from "@/data/sample.json";

beforeEach(() => localStorage.clear());

describe("Ahmed's numbers (same shape as the STL server's /api/pulse)", () => {
  it("shows the 3 red fabric lots at his 5-day rule, and the warehouse card", async () => {
    const p = await getPulse();
    const f = p.cards.fabric;
    expect(f.limit).toBe(5);
    expect(f.red).toBe(3);
    expect(f.lots.filter((l) => l.red).map((l) => `${l.id} ${l.days}d`)).toEqual([
      "F-118 9d",
      "F-121 7d",
      "F-126 6d",
    ]);
    expect(p.cards.warehouse.oldestDays).toBe(9);
    expect(p.cards.capital.totalRs).toBeGreaterThan(30_000_000);
    expect(p.sample).toBe(true);
  });
  it("always reads as 2 minutes old in the demo, so the freshness chip is live", async () => {
    const now = Date.parse("2026-12-01T10:00:00Z");
    const p = await getPulse(now);
    expect(now - Date.parse(p.takenAt)).toBe(2 * 60000);
  });
  it("capital parts add up to the total", async () => {
    const c = (await getPulse()).cards.capital;
    expect(c.parts.reduce((s, x) => s + x.valueRs, 0)).toBe(c.totalRs);
  });
});

describe("limits: red means MORE days than the limit", () => {
  it("a lot is red only after the limit (day 6 with a 5-day rule)", async () => {
    const base = sample["ahmed-pulse"];
    const six = applyOwnerLimits(base, { ...ownerSettings(), fabricDays: 6 });
    expect(six.cards.fabric.lots.find((l) => l.id === "F-126")?.red).toBe(false);
    expect(six.cards.fabric.red).toBe(2);
    const eight = applyOwnerLimits(base, { ...ownerSettings(), fabricDays: 8 });
    expect(eight.cards.fabric.red).toBe(1);
    expect(eight.cards.fabric.redValueRs).toBe(
      eight.cards.fabric.lots.filter((l) => l.red).reduce((s, l) => s + l.valueRs, 0),
    );
  });
  it("saving a limit changes the cards and the alerts straight away", async () => {
    expect(await getOwnerAlerts()).toHaveLength(4); // 3 red lots + the warehouse
    await saveOwnerSettings({ fabricDays: 8, warehouseDays: 20 });
    expect((await getPulse()).cards.fabric.red).toBe(1);
    const alerts = await getOwnerAlerts();
    expect(alerts.map((a) => a.rule)).toEqual(["fabric_over"]);
    expect(alerts[0]?.title).toBe("Fabric lot F-118 past 8 days");
    expect((await getOwnerSettings()).settings.fabricDays).toBe(8);
  });
  it("only whole days from 1 to 365 are accepted", () => {
    const cur = ownerSettings();
    for (const bad of [0, 366, 2.5, -3, Number.NaN])
      expect(cleanOwnerSettings({ fabricDays: bad }, cur)).toEqual({
        error: "Limits must be whole days from 1 to 365",
      });
    expect(cleanOwnerSettings({ fabricDays: 1 }, cur)).toHaveProperty("value");
    expect(cleanOwnerSettings({ fabricDays: 365 }, cur)).toHaveProperty("value");
  });
  it("times look like 08:00; WhatsApp needs a number first", () => {
    const cur = ownerSettings();
    expect(cleanOwnerSettings({ quietStart: "8pm" }, cur)).toHaveProperty("error");
    expect(cleanOwnerSettings({ quietStart: "21:30" }, cur)).toHaveProperty("value");
    expect(cleanOwnerSettings({ whatsappOn: true }, cur)).toEqual({
      error: "Add a WhatsApp number first",
    });
    expect(
      cleanOwnerSettings({ whatsappTo: "+92 300 1234567", whatsappOn: true }, cur),
    ).toHaveProperty("value");
  });
  it("a refused save leaves the saved limits alone", async () => {
    await expect(saveOwnerSettings({ fabricDays: 0 })).rejects.toThrow("whole days");
    expect(ownerSettings().fabricDays).toBe(5);
  });
});

describe("trends", () => {
  it("each of the five has 31 daily points", async () => {
    for (const k of TREND_KEYS) expect(await getTrend(k)).toHaveLength(31);
  });
});
