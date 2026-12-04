import { describe, expect, it } from "vitest";
import sample from "@/data/sample.json";
import * as XLSX from "xlsx";
import { buildTable, buildWorkbook } from "@/lib/pulse/export";
import { designHistory, downloadReport } from "@/data/api";

const REPORT_IDS = [
  "daily_sales",
  "platforms",
  "best_sellers",
  "target_vs_actual",
  "collection_wise",
  "category_inventory",
  "marketing_spend",
  "roi",
  "dispatched_mtd",
  "complaints",
];
const cleanCells = (body: unknown[][]) =>
  body.flat().every((v) => {
    if (v === null || v === undefined || v instanceof Date) return true;
    const s = String(v);
    return !/^(true|false|null|undefined)$/.test(s) && !/[[{]/.test(s) && s !== "[object Object]";
  });

describe("Excel downloads are readable", () => {
  const sets: [string, unknown[]][] = [
    ["bestsellers", sample.bestsellers.rows],
    ["sales-by-channel", sample["sales-by-channel"].rows],
    ["sales-by-city", sample["sales-by-city"].rows],
    ["sales-by-collection", sample["sales-by-collection"].rows],
    ["sales-by-hour", sample["sales-by-hour"].rows],
    ["all-orders", sample["orders-all"].rows],
    ["at-risk-orders", sample.fulfilment.atRisk.rows],
    ["complaints", sample.complaints.latest],
    ["stock", sample.stock.rows],
    ["ads", sample["ads-7-days"].perDay],
    ["ads", sample["ads-7-days"].byCampaign],
    ["design", designHistory({ code: "SLX-2013", perDay: 2, onHand: 107 })],
  ];
  it.each(sets)("%s: no true/false/null/[]/{} in any cell, no raw field names", (name, rows) => {
    const { header, body } = buildTable(rows, name);
    expect(body.length).toBe(rows.length);
    expect(header.every((h) => /^[A-Z]/.test(h) && !/[a-z][A-Z]/.test(h))).toBe(true);
    expect(cleanCells(body)).toBe(true);
  });
  it("best-seller sheet has plain columns and Yes/No, status words and sizes as text", () => {
    const { header, body } = buildTable(sample.bestsellers.rows, "bestsellers");
    expect(header).toEqual(
      expect.arrayContaining([
        "Design",
        "Sold yesterday",
        "Days of cover",
        "Cover status",
        "Stock by size",
        "Ads running",
      ]),
    );
    const status = body.map((r) => r[header.indexOf("Cover status")]);
    expect(new Set(status)).toEqual(new Set(["Low (act now)", "Watch", "OK"]));
    expect(header).not.toContain("Rank");
  });
  it.each(REPORT_IDS)("report %s downloads as a clean table", async (id) => {
    const rows = await downloadReport(id);
    const { body } = buildTable(rows, id);
    expect(cleanCells(body)).toBe(true);
  });
  it("30-day history: 30 days in order, stock rises backwards, never negative", () => {
    const h = designHistory({ code: "SLX-2013", perDay: 2, onHand: 107 });
    expect(h).toHaveLength(30);
    expect(h[29]?.onHand).toBe(107);
    expect(h.every((r) => (r.units ?? 0) >= 0 && (r.onHand ?? 0) >= 0)).toBe(true);
    expect((h[0]?.day ?? "") < (h[29]?.day ?? "")).toBe(true);
  });
  it("the real .xlsx file: title, headers on row 4, number formats, real dates, filter", async () => {
    const bytes = await buildWorkbook(sample.bestsellers.rows, "bestsellers");
    const book = XLSX.read(bytes, { type: "array", cellDates: true, cellNF: true });
    const sheet = book.Sheets[book.SheetNames[0] ?? ""];
    expect(book.SheetNames[0]).toBe("Best-sellers");
    expect(sheet?.["A1"]?.v).toBe("Salitex Pulse · Best-sellers");
    expect(String(sheet?.["A2"]?.v)).toContain("SAMPLE DATA");
    expect(sheet?.["A4"]?.v).toBe("Design");
    const price = XLSX.utils.encode_cell({ r: 4, c: 4 });
    expect(sheet?.[price]?.t).toBe("n");
    expect(sheet?.[price]?.z).toBe("#,##0");
    expect(sheet?.["!autofilter"]).toBeTruthy();
    const text = JSON.stringify(XLSX.utils.sheet_to_json(sheet!, { header: 1 }));
    expect(text).not.toMatch(
      /(?<![A-Za-z])true(?![A-Za-z])|(?<![A-Za-z])false(?![A-Za-z])|\[object|"\[/,
    );
  });
});
