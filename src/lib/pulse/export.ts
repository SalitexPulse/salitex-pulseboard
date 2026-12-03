// Excel downloads: readable headers, Yes/No instead of true/false, no raw objects, tidy numbers.
type Fmt = "text" | "int" | "rs" | "dec1" | "pct" | "date" | "datetime";
type Col = { header: string; get: (r: Row) => unknown; fmt?: Fmt; width?: number };
type Spec = { id: string; title: string; cols: Col[] };
type Row = Record<string, unknown>;

const yesNo = (v: unknown) => (v === true ? "Yes" : v === false ? "No" : "—");
const sizesOf = (v: unknown) => (Array.isArray(v) ? (v as Row[]) : []);
const sizeStock = (v: unknown) =>
  sizesOf(v).length
    ? sizesOf(v)
        .map((s) => `${s["size"]} ${s["onHand"]}`)
        .join(", ")
    : "No sizes (unstitched)";
const lowSizes = (v: unknown) =>
  sizesOf(v).length
    ? sizesOf(v)
        .filter((s) => s["low"])
        .map((s) => String(s["size"]))
        .join(", ") || "None"
    : "—";
const num = (v: unknown) => (typeof v === "number" ? v : null);
const when = (v: unknown) => (typeof v === "string" && v ? new Date(v) : null);
const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, " ") : "");
const cover = (state: unknown) =>
  state === "red" ? "Low (act now)" : state === "amber" ? "Watch" : state === "green" ? "OK" : "—";

const money: Fmt = "rs";
const SALES_COLS = (first: string, firstGet: (r: Row) => unknown): Col[] => [
  { header: first, get: firstGet, width: 20 },
  { header: "Orders", get: (r) => num(r["orders"]), fmt: "int" },
  { header: "Units", get: (r) => num(r["units"]), fmt: "int" },
  { header: "Gross sales (Rs)", get: (r) => num(r["gross"]), fmt: money, width: 16 },
  { header: "Discount (Rs)", get: (r) => num(r["discount"]), fmt: money },
  { header: "Returns (Rs)", get: (r) => num(r["returns"]), fmt: money },
  { header: "Net sales (Rs)", get: (r) => num(r["net"]), fmt: money, width: 16 },
  { header: "Average order (Rs)", get: (r) => num(r["aov"]), fmt: money, width: 17 },
  { header: "Cancelled", get: (r) => num(r["cancelled"]), fmt: "int" },
  { header: "Share of sales (%)", get: (r) => num(r["share"]), fmt: "dec1", width: 17 },
];
const hourLabel = (h: unknown) =>
  typeof h === "number" ? `${String(h).padStart(2, "0")}:00–${String(h).padStart(2, "0")}:59` : h;

const SPECS = {
  bestsellers: {
    id: "bestsellers",
    title: "Best-sellers",
    cols: [
      { header: "Design", get: (r) => r["name"], width: 24 },
      { header: "Code", get: (r) => r["code"] },
      { header: "Category", get: (r) => r["category"], width: 18 },
      { header: "Collection", get: (r) => r["collection"], width: 18 },
      { header: "Price (Rs)", get: (r) => num(r["price"]), fmt: money },
      { header: "Sold yesterday", get: (r) => num(r["soldYesterday"]), fmt: "int" },
      { header: "Sold in period", get: (r) => num(r["soldWindow"]), fmt: "int" },
      { header: "Sold per day", get: (r) => num(r["perDay"]), fmt: "dec1" },
      { header: "On hand", get: (r) => num(r["onHand"]), fmt: "int" },
      { header: "Days of cover", get: (r) => num(r["cover"]), fmt: "dec1" },
      { header: "Cover status", get: (r) => cover(r["state"]), width: 14 },
      { header: "Stock by size", get: (r) => sizeStock(r["sizes"]), width: 30 },
      { header: "Sizes running low", get: (r) => lowSizes(r["sizes"]), width: 18 },
      { header: "Ads running", get: (r) => (r["adsOn"] ? "On" : "Off") },
      { header: "On website", get: (r) => yesNo(r["live"]) },
    ],
  },
  orders: {
    id: "orders",
    title: "Orders",
    cols: [
      { header: "Order", get: (r) => r["orderNo"] },
      { header: "Placed", get: (r) => when(r["placedAt"]), fmt: "datetime", width: 18 },
      { header: "Channel", get: (r) => cap(String(r["channel"] ?? "")) },
      { header: "City", get: (r) => r["city"] },
      { header: "Status", get: (r) => cap(String(r["status"] ?? "")) },
      { header: "Gross (Rs)", get: (r) => num(r["gross"]), fmt: money },
      { header: "Discount (Rs)", get: (r) => num(r["discount"]), fmt: money },
      { header: "Net (Rs)", get: (r) => num(r["net"]), fmt: money },
      { header: "Courier", get: (r) => r["courier"] ?? "—" },
      { header: "Packed", get: (r) => when(r["packedAt"]), fmt: "datetime", width: 18 },
      { header: "Dispatched", get: (r) => when(r["dispatchedAt"]), fmt: "datetime", width: 18 },
      { header: "Delivered", get: (r) => when(r["deliveredAt"]), fmt: "datetime", width: 18 },
      { header: "Returned", get: (r) => when(r["returnedAt"]), fmt: "datetime", width: 18 },
      {
        header: "Designs in order",
        get: (r) =>
          Array.isArray(r["items"])
            ? (r["items"] as Row[]).map((i) => String(i["design"] ?? "")).join(", ")
            : "—",
        width: 24,
      },
    ],
  },
  risk: {
    id: "risk",
    title: "Orders at risk of late delivery",
    cols: [
      { header: "Order", get: (r) => r["orderNo"] },
      { header: "Channel", get: (r) => cap(String(r["channel"] ?? "")) },
      { header: "City", get: (r) => r["city"] },
      { header: "Courier", get: (r) => r["courier"] ?? "—" },
      { header: "Status", get: (r) => cap(String(r["status"] ?? "")) },
      { header: "Why at risk", get: (r) => cap(String(r["reason"] ?? "")), width: 20 },
      { header: "Days since order", get: (r) => num(r["ageDays"]), fmt: "int" },
      { header: "Order value (Rs)", get: (r) => num(r["net"]), fmt: money },
      { header: "Placed", get: (r) => when(r["placedAt"]), fmt: "datetime", width: 18 },
      { header: "Dispatched", get: (r) => when(r["dispatchedAt"]), fmt: "datetime", width: 18 },
    ],
  },
  complaints: {
    id: "complaints",
    title: "Complaints",
    cols: [
      { header: "Date", get: (r) => when(r["at"]), fmt: "datetime", width: 18 },
      { header: "Order", get: (r) => r["orderId"] },
      { header: "Design", get: (r) => r["design"] },
      { header: "Reason", get: (r) => r["reason"], width: 22 },
      { header: "Channel", get: (r) => cap(String(r["channel"] ?? "")) },
      { header: "Status", get: (r) => cap(String(r["status"] ?? "")) },
    ],
  },
  stock: {
    id: "stock",
    title: "Stock by category",
    cols: [
      { header: "Category", get: (r) => r["category"], width: 24 },
      { header: "In warehouse", get: (r) => num(r["warehouse"]), fmt: "int" },
      { header: "Live on website", get: (r) => num(r["web"]), fmt: "int" },
      { header: "At LAAM", get: (r) => num(r["laam"]), fmt: "int" },
      { header: "Not on website", get: (r) => num(r["notOnWeb"]), fmt: "int" },
      { header: "Live share (%)", get: (r) => num(r["liveShare"]), fmt: "dec1" },
      { header: "Designs", get: (r) => num(r["designs"]), fmt: "int" },
      { header: "Live designs", get: (r) => num(r["liveDesigns"]), fmt: "int" },
    ],
  },
  adsDay: {
    id: "adsDay",
    title: "Ads by day",
    cols: [
      { header: "Day", get: (r) => when(r["day"]), fmt: "date" },
      { header: "Ad spend (Rs)", get: (r) => num(r["spend"]), fmt: money },
      { header: "Net sales (Rs)", get: (r) => num(r["net"]), fmt: money },
      { header: "Ad cost (% of sales)", get: (r) => num(r["costPct"]), fmt: "dec1", width: 20 },
    ],
  },
  adsBy: {
    id: "adsBy",
    title: "Ads",
    cols: [
      { header: "Name", get: (r) => cap(String(r["key"] ?? "")), width: 28 },
      { header: "Ad spend (Rs)", get: (r) => num(r["spend"]), fmt: money },
      { header: "Sales from ads (Rs)", get: (r) => num(r["revenue"]), fmt: money, width: 20 },
      { header: "Return on ad spend (x)", get: (r) => num(r["roas"]), fmt: "dec1", width: 22 },
    ],
  },
  designDaily: {
    id: "designDaily",
    title: "Design: last 30 days",
    cols: [
      { header: "Day", get: (r) => when(r["day"]), fmt: "date" },
      { header: "Units sold", get: (r) => num(r["units"]), fmt: "int" },
      { header: "Net sales (Rs)", get: (r) => num(r["net"]), fmt: money },
      { header: "On hand at end of day", get: (r) => num(r["onHand"]), fmt: "int", width: 22 },
      { header: "Days of cover", get: (r) => num(r["cover"]), fmt: "dec1" },
    ],
  },
  target: {
    id: "target",
    title: "Sales against target",
    cols: [
      { header: "Day", get: (r) => when(r["day"]), fmt: "date" },
      { header: "Net sales (Rs)", get: (r) => num(r["net"]), fmt: money },
      { header: "Orders", get: (r) => num(r["orders"]), fmt: "int" },
      { header: "Daily target (Rs)", get: (r) => num(r["target"]), fmt: money, width: 18 },
    ],
  },
  steps: {
    id: "steps",
    title: "Order journey",
    cols: [
      { header: "Step", get: (r) => r["label"], width: 20 },
      { header: "Orders", get: (r) => num(r["count"]), fmt: "int" },
      { header: "Share of orders (%)", get: (r) => num(r["pct"]), fmt: "dec1", width: 20 },
    ],
  },
} satisfies Record<string, Spec>;

const humanise = (k: string) => cap(k.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase());
const cellValue = (v: unknown) =>
  v === null || v === undefined
    ? "not connected"
    : typeof v === "boolean"
      ? yesNo(v)
      : Array.isArray(v)
        ? v.length
          ? v.map((x) => (typeof x === "object" ? Object.values(x as Row).join(" ") : x)).join(", ")
          : "—"
        : typeof v === "object"
          ? Object.values(v as Row).join(", ")
          : typeof v === "string" && /^[=+@-]/.test(v)
            ? `'${v}`
            : v;
const genericSpec = (row: Row, name: string): Spec => ({
  id: "generic",
  title: humanise(name),
  cols: Object.keys(row)
    .filter((k) => !["id", "source", "sample", "key", "rank"].includes(k) || k === "key")
    .map((k) => ({ header: k === "key" ? "Name" : humanise(k), get: (r: Row) => cellValue(r[k]) })),
});

/** Choose the column layout from the shape of the rows (name only decides the first column of sales tables). */
export function specFor(rows: Row[], name: string): Spec {
  const r = rows[0] ?? {};
  const has = (...keys: string[]) => keys.every((k) => k in r);
  if (has("soldYesterday")) return SPECS.bestsellers;
  if (has("orderNo", "reason")) return SPECS.risk;
  if (has("orderNo")) return SPECS.orders;
  if (has("orderId", "reason")) return SPECS.complaints;
  if (has("warehouse", "liveShare")) return SPECS.stock;
  if (has("spend", "costPct")) return SPECS.adsDay;
  if (has("spend", "roas")) return SPECS.adsBy;
  if (has("day", "units", "net")) return SPECS.designDaily;
  if (has("day", "target")) return SPECS.target;
  if (has("count", "pct")) return SPECS.steps;
  const by = /sales-by-(\w+)/.exec(name)?.[1] ?? "channel";
  const first = by === "hour" ? "Hour of day" : cap(by);
  const firstGet = (x: Row) => (by === "hour" ? hourLabel(x["key"]) : cap(String(x["key"] ?? "")));
  if (has("orders", "gross"))
    return {
      id: `sales-${by}`,
      title: `Sales by ${by === "hour" ? "hour" : by}`,
      cols: SALES_COLS(first, firstGet).filter((c) => c.header !== "Units"),
    };
  if (has("units", "net", "share"))
    return {
      id: `sales-${by}`,
      title: `Sales by ${by}`,
      cols: SALES_COLS(first, firstGet).filter((c) =>
        ["Units", "Net sales (Rs)", "Share of sales (%)", first].includes(c.header),
      ),
    };
  return genericSpec(r, name);
}

const FORMATS: Record<Fmt, string | undefined> = {
  text: undefined,
  int: "#,##0",
  rs: "#,##0",
  dec1: "0.0",
  pct: "0.0",
  date: "dd mmm yyyy",
  datetime: "dd mmm yyyy hh:mm",
};

/** The table that goes into the sheet: title, header row and body rows (also what the tests check). */
export function buildTable(rows: unknown[], name: string) {
  const data = rows as Row[];
  const full = data.length ? specFor(data, name) : genericSpec({}, name);
  const keep = full.cols.filter((c) => !data.length || data.some((r) => c.get(r) !== null));
  const spec = { ...full, cols: keep };
  return {
    spec,
    header: spec.cols.map((c) => c.header),
    body: data.map((r) => spec.cols.map((c) => c.get(r))),
  };
}

export async function buildWorkbook(
  rows: unknown[],
  name: string,
  opts: { sample?: boolean } = {},
) {
  const XLSX = await import("xlsx");
  const { spec, header, body } = buildTable(rows, name);
  const sample = opts.sample ?? true;
  const today = new Date().toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const aoa: unknown[][] = [
    [`Salitex Pulse · ${spec.title}`],
    [sample ? `Downloaded ${today} · SAMPLE DATA, numbers are not real` : `Downloaded ${today}`],
    [],
    header,
    ...body,
  ];
  const sheet = XLSX.utils.aoa_to_sheet(aoa, { cellDates: true });
  const headerRow = 3;
  spec.cols.forEach((c, ci) => {
    const z = FORMATS[c.fmt ?? "text"];
    if (z)
      for (let ri = 0; ri < body.length; ri++) {
        const cell = sheet[XLSX.utils.encode_cell({ r: headerRow + 1 + ri, c: ci })];
        if (cell && (cell.t === "n" || cell.t === "d")) cell.z = z;
      }
  });
  sheet["!cols"] = spec.cols.map((c, ci) => ({
    wch: c.width ?? Math.max(11, (header[ci]?.length ?? 9) + 2),
  }));
  sheet["!autofilter"] = {
    ref: XLSX.utils.encode_range({
      s: { r: headerRow, c: 0 },
      e: { r: headerRow + Math.max(body.length, 1), c: spec.cols.length - 1 },
    }),
  };
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, spec.title.replace(/[\\/?*[\]:]/g, " ").slice(0, 31));
  const bytes = XLSX.write(book, { bookType: "xlsx", type: "array", cellDates: true });
  return bytes as ArrayBuffer;
}

export async function excel(rows: unknown[], name: string, opts: { sample?: boolean } = {}) {
  const bytes = await buildWorkbook(rows, name, opts);
  const blob = new Blob([bytes], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Salitex-${name}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
