// The shape of Rasheed's E-Commerce Sale Report. This is the contract the STL server will serve later
// (GET /api/ecom/report?date=). Amounts are rupees (integers). 0 means "-" in the sheet.
// Derived numbers (ratios, final net, sell-through) are never stored here: see src/data/report.ts.

export type DailySale = { date: string; suits: number; value: number };

export type Target = {
  monthly: number;
  perDayRequired: number;
  achieved: number;
  remaining: number;
  remainingPerDay: number;
  avgPerDay: number;
  forecast: number;
  units: number;
};

export type StockByType = {
  type: string;
  designs: number;
  qty: number;
  retail: number;
  discount: number;
  afterDiscount: number;
  skuChange: number;
  qtyChange: number;
};

export type StockByCategory = {
  category: string;
  skus: number;
  qty: number;
  retail: number;
  discount: number;
  afterDiscount: number;
  liveOnWebsite: number;
};

export type StockByLocation = {
  location: string;
  qty: number;
  retail: number;
  discount: number;
  afterDiscount: number;
  gtechQty: number;
};

export type Platform = {
  platform: string;
  orders: number;
  value: number;
  spend: number | null;
  spendPct: number;
};

/** one row of "MTD NOVEMBER spending report" (website orders); `net` is the day's sale value */
export type OnlineDay = {
  date: string;
  orders: number;
  net: number;
  gross: number;
  marketplaces: number;
  spend: number;
  traffic: number;
  gtechSale: number | null;
  gtechReturn: number | null;
  margin: number;
};

export type MarketDay = { date: string; orders: number; value: number };
export type LaamDay = { date: string; units: number; value: number };

export type Design = {
  code: string;
  price: number;
  added: number;
  available: number;
  sold: number;
  yesterday: number;
};

export type Collection = { name: string; launched: string; price: number; designs: Design[] };

export type ReportData = {
  source: string;
  reportDate: string;
  stockDate: string;
  daily: DailySale[];
  target: Target;
  stockByType: StockByType[];
  stockByCategory: StockByCategory[];
  stockByLocation: StockByLocation[];
  mixYesterday: Record<string, number>;
  mixMonth: Record<string, number>;
  mixSplit: {
    yesterday: { onSale: number; fullPrice: number };
    month: { onSale: number; fullPrice: number };
  };
  platforms: Platform[];
  online: OnlineDay[];
  sanaullah: MarketDay[];
  daraz: MarketDay[];
  laam: LaamDay[];
  printedLawn: {
    daily: { date: string; qty: number; value: number }[];
    yesterday: { collection: string; qty: number; value: number }[];
  };
  collections: Collection[];
};
