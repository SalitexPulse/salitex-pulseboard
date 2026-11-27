import {
  ArrowUpRight,
  TrendingUp,
  ShoppingBag,
  Megaphone,
  Package,
  Download,
  Bell,
  CheckCircle2,
  CalendarDays,
  Layers,
  CircleDollarSign,
  Clock,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { downloadReport, type Owner } from "@/data/api";
import { business } from "@/data/business";
import { label, money } from "@/data/queries";
import { excel } from "@/lib/pulse/export";
import { usePulse, useLayers } from "./hooks";
import {
  Card,
  Stat,
  Ring,
  Spark,
  SalesChart,
  Journey,
  BestTable,
  Channels,
  BarList,
  DetailLink,
} from "./visuals";
import { Security } from "./auth";
export function Attention({ owner }: { owner: Owner }) {
  const { data } = usePulse();
  const { open } = useLayers();
  const alerts = [...data.alerts.alerts].sort(
    (a, b) => Number(b.severity === "red") - Number(a.severity === "red"),
  );
  return (
    <aside className="attention-rail">
      <div>
        <div className="attention-title">
          <h3>Needs attention</h3>
          <small>{owner.view === "ecommerce" ? alerts.length : 2} today</small>
        </div>
        {owner.view === "ecommerce" ? (
          <>
            {alerts.slice(0, 5).map((a) => (
              <div
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter") open(a.card);
                }}
                className="alert-item"
                onClick={() => open(a.card)}
                key={a.id}
              >
                <span
                  className={`alert-icon ${a.severity === "red" ? "red" : a.card === "ads" ? "indigo" : ""}`}
                >
                  {a.card === "ads"
                    ? "%"
                    : a.card === "complaints"
                      ? "!"
                      : a.card === "fulfilment"
                        ? "↻"
                        : "!"}
                </span>
                <div className="alert-text">
                  {a.title}
                  <small>{a.body}</small>
                </div>
              </div>
            ))}
            <Button
              variant="link"
              size="sm"
              className="h-auto px-0 mt-3 text-primary"
              onClick={() => open("alerts")}
            >
              View all {alerts.length} alerts <ArrowUpRight />
            </Button>
          </>
        ) : (
          <>
            <div className="alert-item" onClick={() => open("fabric")}>
              <span className="alert-icon red">!</span>
              <div className="alert-text">
                2 fabric lots waiting too long<small>Printed Lawn · Chikankari</small>
              </div>
            </div>
            <div className="alert-item" onClick={() => open("finished")}>
              <span className="alert-icon">!</span>
              <div className="alert-text">
                2,427 pieces over 90 days<small>Capital waiting in stock</small>
              </div>
            </div>
          </>
        )}
      </div>
      <div className="rail-secondary">
        {owner.view === "ecommerce" ? (
          <>
            <div className="channels-title">
              <h3>Channels</h3>
              <small>sales, yesterday</small>
            </div>
            <Channels data={data.board.channels} onClick={(key) => open("sales", key)} />
            <div className="reports-teaser">
              <small>Daily reports</small>
              <h3>11 of 11 ready</h3>
              <p>Yesterday’s numbers · ready to review</p>
              <Button size="sm" className="pulse-button" onClick={() => open("reports")}>
                <Download size={12} />
                Download Excel
              </Button>
            </div>
          </>
        ) : (
          <div className="reports-teaser">
            <small>Cash cycle</small>
            <h3>{business.cashCycle} days</h3>
            <p>From fabric to cash · sample estimate</p>
            <Button size="sm" className="pulse-button" onClick={() => open("overview")}>
              View breakdown
              <ArrowUpRight />
            </Button>
          </div>
        )}
      </div>
    </aside>
  );
}
export function Today() {
  const { data } = usePulse();
  const { open, prefetch } = useLayers();
  const b = data.board;
  return (
    <div className="dashboard-main" onPointerEnter={prefetch} onTouchStart={prefetch}>
      <div className="top-tiles">
        <Stat
          title="Net sales"
          value={b.tiles.netSales.value / 100000}
          unit="lakh"
          tone="rose"
          icon="Rs"
          foot={
            <>
              <span className="positive">▲ {b.tiles.netSales.vsLastWeek}%</span> vs last Thursday
            </>
          }
          onClick={() => open("sales")}
          index={0}
        >
          <Ring pct={b.tiles.netSales.ofTarget} />
        </Stat>
        <Stat
          title="Orders"
          value={b.tiles.orders.value}
          tone="emerald"
          icon={<ShoppingBag />}
          foot={
            <>
              <span className="positive">▲ {b.tiles.orders.vsLastWeek}</span> vs last Thursday
            </>
          }
          onClick={() => open("orders")}
          index={1}
        >
          <Spark data={b.tiles.orders.spark} />
        </Stat>
        <Stat
          title="Ad cost"
          value={b.tiles.adCost.value}
          unit="%"
          tone="indigo"
          icon="%"
          foot={
            <>
              target {b.tiles.adCost.target}% · ROAS {b.tiles.adCost.blendedRoas}×
            </>
          }
          onClick={() => open("ads")}
          index={2}
        >
          <div className="target-meter">
            <span />
            <i />
          </div>
        </Stat>
        <Stat
          title="Best-sellers low"
          value={b.tiles.bestSellersLow.value}
          unit="of 30"
          tone="saffron"
          icon="!"
          foot={
            <div className="flex items-center gap-2">
              <div className="dot-grid">
                {Array.from({ length: 30 }, (_, i) => (
                  <i key={i} className={i < 3 ? "low" : ""} />
                ))}
              </div>
              <span>&lt; 7 days</span>
            </div>
          }
          onClick={() => open("bestsellers")}
          index={3}
        />
      </div>
      <div className="card-grid">
        <Card
          title="Sales, last 7 days"
          tone="rose"
          meta="Rs lakh · dashed = target 12"
          onClick={() => open("sales")}
          className="chart-card"
        >
          <div className="chart-container">
            <SalesChart data={b.sales7} onClick={() => open("sales")} />
          </div>
        </Card>
        <Card
          title="Order journey"
          tone="emerald"
          meta={`last 30 days · ${b.journey.orders.toLocaleString()} orders`}
          onClick={() => open("fulfilment")}
          className="chart-card"
        >
          <Journey data={b.journey} onClick={() => open("fulfilment")} />
        </Card>
        <Card
          title="Best-seller watch"
          tone="saffron"
          meta={`30 of ${data.bestsellers.liveDesigns} live designs carry ${data.bestsellers.topShare}% of sales`}
          className="bestseller-card"
        >
          <BestTable rows={b.bestSellers.rows} onRow={(code) => open("bestsellers", code)} />
          <div className="table-footer">
            + {b.bestSellers.more} more ·{" "}
            <DetailLink onClick={() => open("bestsellers")}>open all 30</DetailLink>
          </div>
        </Card>
      </div>
      <div className="footer-note">
        <span role="button" tabIndex={0} onClick={() => open("aov")}>
          Average order <strong>{money(b.tiles.netSales.aov)}</strong>
        </span>
        <span>·</span>
        <span role="button" tabIndex={0} onClick={() => open("conversion")}>
          Website conversion <strong>{b.tiles.conversion.value}%</strong>
        </span>
        <span className="ml-auto flex gap-1 items-center">
          <CalendarDays size={11} />
          26 November 2026
        </span>
      </div>
    </div>
  );
}
export function ReportsList() {
  const { data } = usePulse();
  const exportOne = async (id: string) => {
    try {
      await excel(await downloadReport(id), id);
      toast.success("Sample report downloaded");
    } catch {
      toast.error("Could not download report");
    }
  };
  return (
    <div>
      {data.reports.reports.map((r) => (
        <div className="report-row" key={r.id}>
          <span className="report-index">{String(r.n).padStart(2, "0")}</span>
          <div className="report-name">
            <strong>{r.name}</strong>
            <small>{r.sources.join(" · ")} · sample export</small>
          </div>
          <Button
            variant="outline"
            className="pulse-button"
            size="sm"
            onClick={() => void exportOne(r.id)}
            aria-label={`Download ${r.name}`}
          >
            <Download />
            Excel
          </Button>
        </div>
      ))}
    </div>
  );
}
export function SectionScreen({ screen, owner }: { screen: string; owner: Owner }) {
  const { data } = usePulse();
  const { open } = useLayers();
  if (owner.view === "business") return <BusinessScreen screen={screen} />;
  if (screen === "today") return <Today />;
  const titles: Record<string, string> = {
    ads: "Ads & marketing",
    bestsellers: "Best-seller watch",
    stock: "Stock, at a glance",
    fulfilment: "Orders & delivery",
    complaints: "Customer care",
    reports: "Daily reports",
    settings: "Your settings",
  };
  const tones: Record<string, string> = {
    ads: "indigo",
    bestsellers: "saffron",
    stock: "saffron",
    fulfilment: "emerald",
    complaints: "rose",
    reports: "rose",
    settings: "rose",
  };
  const tone = tones[screen] ?? "rose";
  return (
    <div className={`section-content ${tone}`}>
      <div className="section-title">
        <h2>{titles[screen] ?? "Today"}</h2>
        <span className="chip">
          <Clock size={11} />{" "}
          {screen === "ads"
            ? "Last 7 days"
            : screen === "fulfilment" || screen === "complaints"
              ? "Last 30 days"
              : "26 Nov 2026"}
        </span>
      </div>
      <div className="section-stack">
        {screen === "ads" && (
          <>
            <div className="section-metrics">
              <Mini title="Cost of sales" value={`${data.ads.costPct}%`} />
              <Mini title="Blended ROAS" value={`${data.ads.blendedRoas}×`} />
              <Mini title="Net spend" value={money(data.ads.spend)} />
            </div>
            <Card
              title="Marketing spend"
              tone="indigo"
              meta={`Target ${data.ads.target}% · ${data.ads.daysOverTarget} days above`}
              onClick={() => open("ads")}
            >
              <BarList
                rows={data.ads.perDay.map((r) => ({
                  key: new Date(`${r.day}T12:00:00`).toLocaleDateString("en", { weekday: "long" }),
                  count: r.costPct,
                }))}
                format={(n) => `${n}%`}
              />
            </Card>
            <Card title="Campaign performance" tone="indigo">
              <BarList
                rows={data.ads.byCampaign}
                valueKey="roas"
                format={(n) => `${n}×`}
                onClick={(key) => open("ads", key)}
              />
            </Card>
            <Card title="Sales mix" tone="indigo">
              <div className="section-metrics">
                <Mini title="Own channels" value={money(data.ads.ownSales)} />
                <Mini title="Marketplaces" value={money(data.ads.marketplaceSales)} />
                <Mini title="Gross spend" value={money(data.ads.grossSpend)} />
              </div>
            </Card>
          </>
        )}
        {screen === "bestsellers" && (
          <>
            <div className="section-metrics">
              <Mini title="Live designs" value={String(data.bestsellers.liveDesigns)} />
              <Mini title="Top 30 share" value={`${data.bestsellers.topShare}%`} />
              <Mini title="Below 7 days" value={String(data.bestsellers.low)} />
            </div>
            <Card title="30 designs to watch" tone="saffron" meta="14-day sales · red under 7 days">
              <BestTable rows={data.bestsellers.rows} onRow={(code) => open("bestsellers", code)} />
            </Card>
          </>
        )}
        {screen === "stock" && (
          <>
            <div className="section-metrics">
              <Mini title="Warehouse" value={data.stock.totals.warehouse.toLocaleString()} />
              <Mini title="Live on website" value={data.stock.totals.web.toLocaleString()} />
              <Mini
                title="Live designs"
                value={`${data.stock.liveDesigns} / ${data.stock.totalDesigns}`}
              />
            </div>
            <Card
              title="Stock by category"
              tone="saffron"
              meta="Warehouse units"
              onClick={() => open("stock")}
            >
              <BarList
                rows={data.stock.rows}
                valueKey="warehouse"
                onClick={(key) => open("stock", key)}
              />
            </Card>
          </>
        )}
        {screen === "fulfilment" && (
          <>
            <div className="section-metrics">
              <Mini title="Orders" value={data.fulfilment.journey.orders.toLocaleString()} />
              <Mini title="At risk" value={String(data.fulfilment.atRisk.count)} />
              <Mini title="Return rate" value={`${data.fulfilment.journey.returnRate}%`} />
            </div>
            <Card title="Order journey" tone="emerald" onClick={() => open("fulfilment")}>
              <Journey data={data.board.journey} onClick={() => open("fulfilment")} />
            </Card>
            <Card title="Returns by city" tone="emerald" meta="Last 30 days">
              <BarList
                rows={data.fulfilment.returnsByCity}
                valueKey="rate"
                format={(n) => `${n}%`}
                onClick={(key) => open("fulfilment", key)}
              />
            </Card>
          </>
        )}
        {screen === "complaints" && (
          <>
            <div className="section-metrics">
              <Mini title="Complaints" value={String(data.complaints.total)} />
              <Mini title="Still open" value={String(data.complaints.open)} />
              <Mini title="Top reason" value="Size / stitching" />
            </div>
            <Card title="What needs fixing" tone="rose">
              <BarList rows={data.complaints.byReason} onClick={(key) => open("complaints", key)} />
            </Card>
            <Card title="Designs to review" tone="rose">
              <BarList
                rows={data.complaints.byDesign.slice(0, 8).map((r) => ({ ...r, key: r.name }))}
                onClick={(key) => open("complaints", key)}
              />
            </Card>
          </>
        )}
        {screen === "reports" && (
          <Card title="11 of 11 ready" tone="rose" meta="26 November · SAMPLE DATA">
            <ReportsList />
          </Card>
        )}
        {screen === "settings" && (
          <>
            <Card title="Sign-in & devices" tone="rose">
              <Security />
            </Card>
            <Card title="Your targets" tone="saffron">
              {Object.entries(data.settings.settings)
                .filter(([k]) =>
                  [
                    "dailySalesTarget",
                    "adCostTargetPct",
                    "coverRedDays",
                    "deliveryPromiseDays",
                    "quietStart",
                    "quietEnd",
                  ].includes(k),
                )
                .map(([key, value]) => (
                  <div key={key} className="setting-row">
                    <span>
                      {
                        (
                          {
                            dailySalesTarget: "Daily sales",
                            adCostTargetPct: "Ad cost",
                            coverRedDays: "Low stock threshold",
                            deliveryPromiseDays: "Delivery promise",
                            quietStart: "Quiet hours start",
                            quietEnd: "Quiet hours end",
                          } as Record<string, string>
                        )[key]
                      }
                    </span>
                    <strong>
                      {key === "dailySalesTarget" ? money(Number(value)) : String(value)}
                      {key === "adCostTargetPct" ? "%" : key.endsWith("Days") ? " days" : ""}
                    </strong>
                  </div>
                ))}
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
export function Mini({ title, value }: { title: string; value: string }) {
  return (
    <div className="mini-stat">
      <small>{title}</small>
      <div className="editorial">{value}</div>
    </div>
  );
}
export function BusinessScreen({ screen }: { screen: string }) {
  const { open } = useLayers();
  const overview = screen === "today" || screen === "overview";
  if (screen === "settings")
    return (
      <div className="section-content">
        <Card title="Sign-in & devices">
          <Security />
        </Card>
      </div>
    );
  return (
    <div className="dashboard-main saffron">
      {overview ? (
        <>
          <div className="top-tiles">
            <Stat
              title="Bought"
              value={business.bought / 10000000}
              unit="crore"
              tone="saffron"
              icon={<Layers />}
              foot="Fabric & finished goods"
              onClick={() => open("overview")}
              index={0}
            />
            <Stat
              title="Sold"
              value={business.sold / 10000000}
              unit="crore"
              tone="rose"
              icon={<TrendingUp />}
              foot="Month to date"
              onClick={() => open("outlets")}
              index={1}
            />
            <Stat
              title="Expenses"
              value={business.expenses / 100000}
              unit="lakh"
              tone="indigo"
              icon={<CircleDollarSign />}
              foot="Operating costs"
              onClick={() => open("overview")}
              index={2}
            />
            <Stat
              title="Kept in stock"
              value={business.kept / 10000000}
              unit="crore"
              tone="emerald"
              icon={<Package />}
              foot="Capital blocked"
              onClick={() => open("finished")}
              index={3}
            />
          </div>
          <div className="card-grid">
            <Card
              title="Fabric age"
              tone="saffron"
              meta="Watch after 5 days"
              onClick={() => open("fabric")}
            >
              <BarList rows={business.fabric} valueKey="days" format={(n) => `${n} days`} />
            </Card>
            <Card
              title="Finished-goods age"
              tone="emerald"
              meta="Pieces on hand"
              onClick={() => open("finished")}
            >
              <BarList rows={business.age} />
            </Card>
            <Card
              title="Process speed"
              tone="indigo"
              meta={`${business.cashCycle}-day cash cycle`}
              onClick={() => open("process")}
            >
              <BarList rows={business.process} valueKey="days" format={(n) => `${n} days`} />
            </Card>
            <Card
              title="Outlet sales"
              tone="rose"
              meta="Month to date"
              onClick={() => open("outlets")}
            >
              <BarList
                rows={business.outlets}
                valueKey="sales"
                format={(n) => `${(n / 100000).toFixed(1)} L`}
              />
            </Card>
          </div>
        </>
      ) : (
        <>
          <div className="section-title">
            <h2>
              {(
                {
                  fabric: "Fabric age",
                  finished: "Finished-goods age",
                  process: "Process speed",
                  outlets: "Our six outlets",
                } as Record<string, string>
              )[screen] ?? "Business overview"}
            </h2>
            <span className="chip">SAMPLE DATA</span>
          </div>
          <Card
            title={
              screen === "fabric"
                ? "Fabric lots"
                : screen === "finished"
                  ? "Stock age"
                  : screen === "process"
                    ? "Days per stage"
                    : "Sales & stock"
            }
            tone={screen === "outlets" ? "rose" : screen === "process" ? "indigo" : "saffron"}
          >
            {screen === "fabric" ? (
              <BarList
                rows={business.fabric}
                valueKey="days"
                format={(n) => `${n} days`}
                onClick={(key) => open("fabric", key)}
              />
            ) : screen === "finished" ? (
              <BarList rows={business.age} onClick={(key) => open("finished", key)} />
            ) : screen === "process" ? (
              <BarList
                rows={business.process}
                valueKey="days"
                format={(n) => `${n} days`}
                onClick={(key) => open("process", key)}
              />
            ) : (
              <div className="table-wrap">
                <table className="pulse-table">
                  <thead>
                    <tr>
                      <th>Outlet</th>
                      <th>City</th>
                      <th>Sales</th>
                      <th>Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {business.outlets.map((r) => (
                      <tr key={r.key} onClick={() => open("outlets", r.key)}>
                        <td>{r.key}</td>
                        <td>{r.city}</td>
                        <td>{money(r.sales)}</td>
                        <td>{r.stock.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
