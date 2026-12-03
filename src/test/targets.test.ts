import { beforeEach, describe, expect, it } from "vitest";
import {
  getSettings,
  saveEcomSettings,
  cleanEcomSettings,
  ecomSettings,
  coverState,
  getBestSellers,
} from "@/data/api";
import { lowCover } from "@/data/queries";
import sample from "@/data/sample.json";

beforeEach(() => localStorage.clear());

describe("Basit's targets", () => {
  it("start as the server's values, unchanged", async () => {
    expect(await getSettings()).toEqual(sample.settings);
  });
  it("saving a target changes what the settings report", async () => {
    await saveEcomSettings({ coverRedDays: 12, adCostTargetPct: 8 });
    const s = (await getSettings()).settings;
    expect([s.coverRedDays, s.adCostTargetPct]).toEqual([12, 8]);
    expect(s.dailySalesTarget).toBe(sample.settings.settings.dailySalesTarget);
  });
  it("refuses numbers outside the server's limits and keeps the old ones", async () => {
    const cur = ecomSettings();
    expect(cleanEcomSettings({ coverRedDays: 0 }, cur)).toHaveProperty("error");
    expect(cleanEcomSettings({ coverRedDays: 91 }, cur)).toHaveProperty("error");
    expect(cleanEcomSettings({ deliveryPromiseDays: 31 }, cur)).toHaveProperty("error");
    expect(cleanEcomSettings({ adCostTargetPct: 101 }, cur)).toHaveProperty("error");
    expect(cleanEcomSettings({ quietStart: "9pm" }, cur)).toHaveProperty("error");
    await expect(saveEcomSettings({ coverRedDays: 0 })).rejects.toThrow();
    expect(ecomSettings().coverRedDays).toBe(sample.settings.settings.coverRedDays);
  });
  it("amber is never below red", () => {
    const r = cleanEcomSettings({ coverRedDays: 30 }, ecomSettings());
    expect("value" in r && r.value.coverAmberDays).toBeGreaterThanOrEqual(30);
  });
});

describe("the low-stock limit drives the colours and the count", () => {
  it("red under the limit, amber under the amber limit, green above", () => {
    expect(coverState(6.9, 7, 10)).toBe("red");
    expect(coverState(7, 7, 10)).toBe("amber");
    expect(coverState(10, 7, 10)).toBe("green");
    expect(coverState(null, 7, 10)).toBe("none");
  });
  it("raising the limit counts more best-sellers as low", async () => {
    const rows = (await getBestSellers()).rows;
    const atSeven = lowCover(rows, 7);
    expect(atSeven).toBe(sample.bestsellers.low);
    expect(lowCover(rows, 30)).toBeGreaterThan(atSeven);
    expect(lowCover(rows, 1)).toBe(0);
  });
});
