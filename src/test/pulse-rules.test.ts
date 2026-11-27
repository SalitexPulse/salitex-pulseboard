import { beforeEach, describe, expect, it } from "vitest";
import {
  login,
  getSavedOwner,
  saveOwner,
  validateNewPin,
  withinTenMinutes,
  nextPinAttempt,
  coverStatus,
  changePin,
  getBoard,
  getSales,
  getAds,
  getBestSellers,
  getStock,
  getFulfilment,
  getComplaints,
  getOrders,
  getReports,
  getSettings,
} from "@/data/api";
import { money } from "@/data/queries";
import sample from "@/data/sample.json";
beforeEach(() => localStorage.clear());
describe("Owner PIN rules", () => {
  it("111111 signs in Basit with only the ecommerce view", async () => {
    expect(await login("111111")).toMatchObject({ name: "Basit", view: "ecommerce" });
    expect(getSavedOwner()?.name).toBe("Basit");
  });
  it("222222 signs in Ahmed with only the business view", async () => {
    expect(await login("222222")).toMatchObject({ name: "Ahmed", view: "business" });
  });
  it("rejects an unknown PIN", async () => {
    await expect(login("333333")).rejects.toThrow("Incorrect PIN");
    expect(getSavedOwner()).toBeNull();
  });
  it("locks after exactly 5 incorrect attempts", () => {
    expect(nextPinAttempt(3, 1000)).toEqual({ count: 4, triesLeft: 1, lockUntil: 0 });
    expect(nextPinAttempt(4, 1000)).toEqual({ count: 5, triesLeft: 0, lockUntil: 61000 });
  });
  it("requires exactly 6 digits", () => {
    expect(validateNewPin("58392", [])).toBe(false);
    expect(validateNewPin("583927", [])).toBe(true);
    expect(validateNewPin("5839274", [])).toBe(false);
  });
  it("rejects simple patterns", () => {
    expect(validateNewPin("111111", [])).toBe(false);
    expect(validateNewPin("123456", [])).toBe(false);
  });
  it("rejects another owner’s PIN", () => {
    expect(validateNewPin("583927", ["583927"])).toBe(false);
  });
  it("expires biometric PIN-reset access at ten minutes", () => {
    expect(withinTenMinutes(1000, 600999)).toBe(true);
    expect(withinTenMinutes(1000, 601000)).toBe(false);
  });
  it("changes a PIN after current-PIN verification", async () => {
    await login("111111");
    await changePin({ oldPin: "111111", newPin: "583927" });
    await expect(login("111111")).rejects.toThrow();
    expect((await login("583927")).name).toBe("Basit");
  });
  it("skips old PIN only after recent Face ID", async () => {
    saveOwner({ name: "Basit", view: "ecommerce", method: "passkey", signedAt: Date.now() });
    await expect(changePin({ newPin: "583927" })).resolves.toEqual({ success: true });
  });
});
describe("Dashboard rules", () => {
  it("marks stock red under 7 days", () => {
    expect(coverStatus(6.9)).toBe("red");
    expect(coverStatus(7)).toBe("amber");
  });
  it("shows null as not connected, never zero", () => {
    expect(money(null)).toBe("not connected");
    expect(money(0)).toBe("Rs 0");
  });
  it("formats whole rupees as lakh and crore", () => {
    expect(money(906149)).toBe("Rs 9.1 lakh");
    expect(money(36000000)).toBe("Rs 3.6 crore");
  });
  it("keeps supplied endpoint responses unchanged", async () => {
    expect(await getBoard()).toEqual(sample.board);
    expect(await getSales("channel")).toEqual(sample["sales-by-channel"]);
    expect(await getSales("city")).toEqual(sample["sales-by-city"]);
    expect(await getSales("hour")).toEqual(sample["sales-by-hour"]);
    expect(await getSales("collection")).toEqual(sample["sales-by-collection"]);
    expect(await getAds()).toEqual(sample["ads-7-days"]);
    expect(await getBestSellers()).toEqual(sample.bestsellers);
    expect(await getStock()).toEqual(sample.stock);
    expect(await getFulfilment()).toEqual(sample.fulfilment);
    expect(await getComplaints()).toEqual(sample.complaints);
    expect(await getOrders()).toEqual(sample["orders-daraz"]);
    expect(await getReports()).toEqual(sample.reports);
    expect(await getSettings()).toEqual(sample.settings);
  });
});
