import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, X, Download, Search, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { business } from "@/data/business";
import { label, money } from "@/data/queries";
import { excel } from "@/lib/pulse/export";
import { type Owner } from "@/data/api";
import { usePulse, useLayers } from "./hooks";
import { BestTable, BarList } from "./visuals";
import { Mini, ReportsList } from "./screens";
export function Details({ owner }: { owner: Owner }) {
  const { data } = usePulse();
  const { search, update, close, open } = useLayers();
  const reduced = useReducedMotion();
  const panel = search.panel;
  const row = search.row;
  const query = (search.q ?? "").toLowerCase();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!panel) return;
    const previous = document.activeElement;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "Tab") {
        const elements = ref.current?.querySelectorAll<HTMLElement>(
          'button,a,input,[tabindex="0"]',
        );
        const first = elements?.[0];
        const last = elements?.[elements.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = old;
      document.removeEventListener("keydown", key);
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [panel]);
  const allowed =
    owner.view === "ecommerce"
      ? [
          "sales",
          "orders",
          "aov",
          "conversion",
          "ads",
          "bestsellers",
          "stock",
          "fulfilment",
          "complaints",
          "reports",
          "alerts",
        ]
      : ["overview", "fabric", "finished", "process", "outlets"];
  if (panel && !allowed.includes(panel)) return null;
  const tone =
    panel === "ads" || panel === "process"
      ? "indigo"
      : panel === "stock" || panel === "bestsellers" || panel === "fabric" || panel === "finished"
        ? "saffron"
        : panel === "orders" || panel === "fulfilment"
          ? "emerald"
          : "rose";
  const by = ["channel", "collection", "city", "hour"].includes(search.by ?? "")
    ? (search.by as "channel" | "collection" | "city" | "hour")
    : "channel";
  const sales = data[by];
  const design = data.bestsellers.rows.find((d) => d.code === row);
  const exportData = async (rows: unknown[], name: string) => {
    try {
      await excel(rows, name);
      toast.success("Sample records downloaded");
    } catch {
      toast.error("Could not download records");
    }
  };
  const searchBox = (
    <label className="search-box">
      <Search size={14} />
      <input
        aria-label="Search records"
        placeholder="Search records…"
        value={search.q ?? ""}
        onChange={(e) => update({ ...search, q: e.target.value })}
      />
    </label>
  );
  const download = (rows: unknown[], name: string) => (
    <div className="panel-action">
      <span className="muted text-[10px]">{rows.length} sample records</span>
      <Button
        variant="outline"
        size="sm"
        className="pulse-button"
        onClick={() => void exportData(rows, name)}
      >
        <Download />
        Download Excel
      </Button>
    </div>
  );
  const matches = (value: unknown) => JSON.stringify(value).toLowerCase().includes(query);
  const back = () => {
    const { row: _row, q: _q, ...rest } = search;
    update(rest);
  };
  let title = label(panel ?? "");
  if (panel === "sales")
    title = row
      ? `${label(row)} sales`
      : `${money(sales.net)} of ${(sales.target / 100000).toFixed(0)} lakh`;
  if (panel === "bestsellers") title = design?.name ?? "30 designs to watch";
  if (panel === "aov") title = money(data.board.tiles.netSales.aov);
  if (panel === "conversion") title = `${data.board.tiles.conversion.value}% conversion`;
  if (panel === "ads") title = `${data.ads.costPct}% ad cost`;
  if (panel === "fulfilment") title = "105 orders at risk";
  if (panel === "stock") title = row ?? "37,727 pieces on hand";
  if (panel === "orders") title = "198 orders yesterday";
  if (panel === "reports") title = "11 of 11 reports ready";
  if (panel === "complaints") title = "124 complaints";
  if (panel === "alerts") title = "Needs attention";
  const salesRow = sales.rows.find((r) => String(r.key) === row);
  const orderRows = data.orders.rows.filter(
    (r) =>
      (panel === "sales"
        ? row === "daraz" ||
          (by === "city" && r.city === row) ||
          (by === "collection" && r.items.some((i) => i.name.includes(row ?? ""))) ||
          (by === "hour" && new Date(r.placedAt).getUTCHours() === Number(row))
        : true) && matches(r),
  );
  const complaintDesign = data.complaints.byDesign.find((d) => d.name === row)?.key;
  const complaintRows = data.complaints.latest.filter(
    (r) =>
      (!row || r.reason === row || r.design === row || r.design === complaintDesign) && matches(r),
  );
  const riskRows = data.fulfilment.atRisk.rows.filter(
    (r) => (!row || r.city === row || r.channel === row) && matches(r),
  );
  return (
    <AnimatePresence>
      {panel && (
        <>
          <motion.div
            className="sheet-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={close}
          />
          <motion.div
            ref={ref}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`detail-panel ${tone}`}
            initial={reduced ? { opacity: 0 } : { opacity: 0, x: 35 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, x: 35 }}
            transition={{ duration: 0.22 }}
          >
            <div className="panel-toolbar">
              <div className="flex items-center gap-2">
                {row && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="icon-button"
                    aria-label="Back to summary"
                    onClick={back}
                  >
                    <ArrowLeft />
                  </Button>
                )}
                <span className="breadcrumb">
                  {owner.view === "ecommerce" ? "Today" : "Overview"} › {label(panel)}
                  {row ? ` › ${label(row)}` : ""}
                </span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="icon-button"
                aria-label="Close details"
                onClick={close}
              >
                <X />
              </Button>
            </div>
            <span className="chip sample-chip mb-3">SAMPLE DATA</span>
            <h2>{title}</h2>
            <p className="panel-subtitle">
              26 November 2026 · {row ? "Selected records" : "Yesterday’s numbers"}
            </p>
            {panel === "sales" && !row && (
              <>
                <div className="panel-kpis">
                  <Mini title="Gross" value={`${(sales.gross / 100000).toFixed(1)} L`} />
                  <Mini title="Discounts" value={`${(sales.discount / 100000).toFixed(1)} L`} />
                  <Mini title="Returns" value={`${(sales.returns / 100000).toFixed(1)} L`} />
                </div>
                <div className="slice-tabs">
                  {(["channel", "collection", "hour", "city"] as const).map((tab) => (
                    <Button
                      key={tab}
                      variant="secondary"
                      size="sm"
                      className={`pulse-button ${by === tab ? "active" : ""}`}
                      onClick={() => update({ panel, by: tab })}
                    >
                      By {tab}
                    </Button>
                  ))}
                </div>
                <div className="panel-chart">
                  <BarList
                    rows={sales.rows.slice(0, 6)}
                    valueKey="net"
                    format={(n) => `${(n / 100000).toFixed(1)} L`}
                    onClick={(key) => update({ ...search, row: key })}
                  />
                </div>
                <div className="table-wrap">
                  <table className="pulse-table">
                    <thead>
                      <tr>
                        <th>{by}</th>
                        <th>Orders / units</th>
                        <th>Net sales</th>
                        <th>Share</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sales.rows.map((r) => (
                        <tr
                          key={r.key}
                          onClick={() => update({ ...search, row: String(r.key) })}
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") update({ ...search, row: String(r.key) });
                          }}
                        >
                          <td>{label(r.key)}</td>
                          <td>
                            {"orders" in r ? r.orders : "units" in r ? r.units : "not connected"}
                          </td>
                          <td>{money(r.net)}</td>
                          <td>
                            {r.share}% <ArrowUpRight className="inline" size={10} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {download(sales.rows, `sales-by-${by}`)}
              </>
            )}
            {((panel === "sales" && row) || panel === "orders") && (
              <>
                {salesRow && panel === "sales" && (
                  <div className="panel-kpis">
                    <Mini title="Net sales" value={money(salesRow.net)} />
                    <Mini
                      title="Orders / units"
                      value={String(
                        "orders" in salesRow
                          ? salesRow.orders
                          : "units" in salesRow
                            ? salesRow.units
                            : "not connected",
                      )}
                    />
                    <Mini title="Share" value={`${salesRow.share}%`} />
                  </div>
                )}
                <h3>Daraz order records</h3>
                <p className="panel-subtitle mt-2">Only Daraz order-level samples were supplied.</p>
                {searchBox}
                {orderRows.length ? (
                  orderRows.map((r) => (
                    <article className="record-card" key={r.id}>
                      <header>
                        <strong>
                          {r.orderNo} · {r.city}
                        </strong>
                        <span>{money(r.net)}</span>
                      </header>
                      <small>
                        {label(r.channel)} · {label(r.status)} · {r.courier}
                      </small>
                      {r.items.map((i, index) => (
                        <p key={index}>
                          {i.qty} × {i.name} · {i.size}
                          <span className="design-code"> {i.design}</span>
                        </p>
                      ))}
                    </article>
                  ))
                ) : (
                  <p className="empty-message">
                    {query
                      ? "No matching sample orders"
                      : "Order records for this selection are not connected"}
                  </p>
                )}
                {download(orderRows, `${row ?? "daraz"}-orders`)}
              </>
            )}
            {panel === "bestsellers" && !row && (
              <>
                <div className="panel-kpis">
                  <Mini title="Live designs" value={String(data.bestsellers.liveDesigns)} />
                  <Mini title="Sales share" value={`${data.bestsellers.topShare}%`} />
                  <Mini title="Low cover" value={String(data.bestsellers.low)} />
                </div>
                {searchBox}
                <BestTable
                  rows={data.bestsellers.rows.filter(matches)}
                  onRow={(code) => update({ ...search, row: code, q: "" })}
                />
                {download(data.bestsellers.rows.filter(matches), "bestsellers")}
              </>
            )}
            {panel === "bestsellers" && row && design && (
              <>
                <p className="panel-subtitle">
                  {design.code} · {design.collection} · {design.category}
                </p>
                <div className="panel-kpis">
                  <Mini title="On hand" value={String(design.onHand)} />
                  <Mini title="Days of cover" value={String(design.cover)} />
                  <Mini title="Sold yesterday" value={String(design.soldYesterday)} />
                </div>
                <h3>Size availability</h3>
                {design.sizes.map((s) => (
                  <div className="setting-row" key={s.size}>
                    <span>{s.size}</span>
                    <strong>
                      {s.onHand} pieces · <span className={s.low ? "bad" : ""}>{s.cover} days</span>
                    </strong>
                  </div>
                ))}
                <div className="setting-row">
                  <span>Price</span>
                  <strong>{money(design.price, true)}</strong>
                </div>
                <div className="setting-row">
                  <span>Ads running</span>
                  <strong>{design.adsOn ? "Yes" : "No"}</strong>
                </div>
                {row === "SLX-2231" && data.design && (
                  <>
                    <h3 className="mt-6">Last 30 days</h3>
                    <div className="panel-kpis mt-3">
                      <Mini title="Units sold" value={String(data.design.units30)} />
                      <Mini title="Net sales" value={money(data.design.net30)} />
                      <Mini title="Ad spend" value={money(data.design.ads.spend30)} />
                    </div>
                    <BarList rows={data.design.byChannel} valueKey="units" />
                    {download(data.design.daily, "SLX-2231-daily")}
                  </>
                )}
                {download(design.sizes, `${row}-sizes`)}
              </>
            )}
            {panel === "ads" && (
              <>
                <div className="panel-kpis">
                  <Mini title="Blended ROAS" value={`${data.ads.blendedRoas}×`} />
                  <Mini title="Net spend" value={money(data.ads.spend)} />
                  <Mini title="Gross spend" value={money(data.ads.grossSpend)} />
                </div>
                <div className="slice-tabs">
                  {["campaign", "platform", "day"].map((tab) => (
                    <Button
                      key={tab}
                      variant="secondary"
                      size="sm"
                      className={`pulse-button ${(search.by ?? "campaign") === tab ? "active" : ""}`}
                      onClick={() => update({ panel, by: tab })}
                    >
                      By {tab}
                    </Button>
                  ))}
                </div>
                <BarList
                  rows={(search.by === "platform"
                    ? data.ads.byPlatform
                    : search.by === "day"
                      ? data.ads.perDay.map((d) => ({ ...d, key: d.day }))
                      : data.ads.byCampaign
                  ).filter((r) => !row || ("key" in r && r.key === row))}
                  valueKey="spend"
                  format={(n) => `${(n / 100000).toFixed(1)} L`}
                  onClick={(key) => update({ ...search, row: key })}
                />
                <div className="setting-row">
                  <span>Target</span>
                  <strong>{data.ads.target}% of sales</strong>
                </div>
                <div className="setting-row">
                  <span>Days above target</span>
                  <strong>
                    {data.ads.daysOverTarget} of {data.ads.days}
                  </strong>
                </div>
                <div className="setting-row">
                  <span>Own-channel cost</span>
                  <strong>{data.ads.ownChannelCostPct}%</strong>
                </div>
                {download(
                  search.by === "platform"
                    ? data.ads.byPlatform
                    : search.by === "day"
                      ? data.ads.perDay
                      : data.ads.byCampaign,
                  "ads",
                )}
              </>
            )}
            {panel === "stock" && (
              <>
                <div className="panel-kpis">
                  <Mini title="Warehouse" value={data.stock.totals.warehouse.toLocaleString()} />
                  <Mini title="Website" value={data.stock.totals.web.toLocaleString()} />
                  <Mini title="Live designs" value={String(data.stock.liveDesigns)} />
                </div>
                <BarList
                  rows={data.stock.rows.filter((r) => !row || r.category === row)}
                  valueKey="warehouse"
                  onClick={(key) => update({ ...search, row: key })}
                />
                {data.stock.rows
                  .filter((r) => !row || r.category === row)
                  .map((r) => (
                    <div className="setting-row" key={r.category}>
                      <span>{r.category}</span>
                      <strong>
                        {r.web.toLocaleString()} live · {r.liveShare}%
                      </strong>
                    </div>
                  ))}
                {download(
                  data.stock.rows.filter((r) => !row || r.category === row),
                  "stock",
                )}
              </>
            )}
            {panel === "fulfilment" && (
              <>
                <div className="panel-kpis">
                  <Mini title="At risk" value={String(data.fulfilment.atRisk.count)} />
                  <Mini
                    title="Not dispatched"
                    value={String(data.fulfilment.atRisk.notDispatched)}
                  />
                  <Mini title="Late on road" value={String(data.fulfilment.atRisk.lateOnRoad)} />
                </div>
                {searchBox}
                {riskRows.map((r) => (
                  <article className="record-card" key={r.id}>
                    <header>
                      <strong>
                        {r.orderNo} · {r.city}
                      </strong>
                      <span>{r.ageDays} days</span>
                    </header>
                    <small>
                      {r.courier} · {label(r.reason)}
                    </small>
                    <p>
                      {money(r.net)} · {label(r.status)}
                    </p>
                  </article>
                ))}
                {!riskRows.length && (
                  <p className="empty-message">No matching at-risk sample orders</p>
                )}
                {download(riskRows, "at-risk-orders")}
              </>
            )}
            {panel === "complaints" && (
              <>
                <div className="panel-kpis">
                  <Mini title="Total" value={String(data.complaints.total)} />
                  <Mini title="Open" value={String(data.complaints.open)} />
                  <Mini title="Last 7 days" value={String(data.board.complaints7.total)} />
                </div>
                {!row && (
                  <BarList
                    rows={data.complaints.byReason}
                    onClick={(key) => update({ ...search, row: key })}
                  />
                )}
                <h3 className="mt-6">{row ?? "Latest complaints"}</h3>
                {searchBox}
                {complaintRows.map((r) => (
                  <article className="record-card" key={r.id}>
                    <header>
                      <strong>{r.reason}</strong>
                      <span>{r.status}</span>
                    </header>
                    <small>
                      {r.design} · {label(r.channel)} · {r.day}
                    </small>
                    <p>Order {r.orderId?.replace("sample:", "#") ?? "not connected"}</p>
                  </article>
                ))}
                {!complaintRows.length && (
                  <p className="empty-message">No matching complaint samples</p>
                )}
                {download(complaintRows, "complaints")}
              </>
            )}
            {panel === "aov" && (
              <>
                <div className="panel-kpis">
                  <Mini title="Orders" value={String(data.board.tiles.orders.value)} />
                  <Mini title="Net sales" value={money(data.board.tiles.netSales.value)} />
                  <Mini title="Cancelled" value={String(data.channel.cancelled)} />
                </div>
                <BarList
                  rows={data.channel.rows}
                  valueKey="aov"
                  format={(n) => money(n)}
                  onClick={(key) => open("sales", key)}
                />
              </>
            )}
            {panel === "conversion" && (
              <>
                <div className="panel-kpis">
                  <Mini title="Sessions" value={String(data.board.tiles.conversion.sessions)} />
                  <Mini
                    title="Website orders"
                    value={String(data.board.tiles.conversion.websiteOrders)}
                  />
                  <Mini title="Conversion" value={`${data.board.tiles.conversion.value}%`} />
                </div>
                <div className="setting-row">
                  <span>Website net sales</span>
                  <strong>
                    {money(data.channel.rows.find((r) => r.key === "website")?.net ?? null)}
                  </strong>
                </div>
              </>
            )}
            {panel === "reports" && <ReportsList />}
            {panel === "alerts" &&
              data.alerts.alerts.map((a) => (
                <div className="alert-item" key={a.id} onClick={() => open(a.card)}>
                  <span className={`alert-icon ${a.severity === "red" ? "red" : ""}`}>!</span>
                  <div className="alert-text">
                    {a.title}
                    <small>{a.body}</small>
                  </div>
                </div>
              ))}
            {owner.view === "business" && (
              <>
                <div className="panel-kpis">
                  <Mini title="Cash cycle" value={`${business.cashCycle} days`} />
                  <Mini title="Stock value" value={money(business.kept)} />
                  <Mini title="Sales MTD" value={money(business.sold)} />
                </div>
                <BarList
                  rows={(panel === "fabric"
                    ? business.fabric
                    : panel === "finished"
                      ? business.age
                      : panel === "process"
                        ? business.process
                        : panel === "outlets"
                          ? business.outlets
                          : business.fabric
                  ).filter((r) => !row || r.key === row)}
                  valueKey={
                    panel === "fabric" || panel === "process" || panel === "overview"
                      ? "days"
                      : panel === "outlets"
                        ? "sales"
                        : "count"
                  }
                  format={(n) => (panel === "outlets" ? money(n) : String(n))}
                />
                {panel === "fabric" &&
                  business.fabric
                    .filter((r) => !row || r.key === row)
                    .map((r) => (
                      <div className="setting-row" key={r.key}>
                        <span>{r.key}</span>
                        <strong className={r.days > 5 ? "bad" : ""}>
                          {r.days} days · {money(r.value)}
                        </strong>
                      </div>
                    ))}
                {panel === "outlets" &&
                  business.outlets
                    .filter((r) => !row || r.key === row)
                    .map((r) => (
                      <div className="setting-row" key={r.key}>
                        <span>
                          {r.key} · {r.city}
                        </span>
                        <strong>{r.stock} pieces</strong>
                      </div>
                    ))}
                {download(
                  panel === "fabric"
                    ? business.fabric
                    : panel === "finished"
                      ? business.age
                      : panel === "process"
                        ? business.process
                        : business.outlets,
                  panel,
                )}
              </>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
