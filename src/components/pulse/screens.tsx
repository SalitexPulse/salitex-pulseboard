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
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { downloadReport, type Owner } from "@/data/api";
import { business } from "@/data/business";
import { label, money, lowCover } from "@/data/queries";
import { excel } from "@/lib/pulse/export";
import { usePulse, useLayers, useReport } from "./hooks";
import {
  Card,
  Stat,
  Ring,
  Spark,
  SalesChart,
  Journey,
  BestTable,
  BarList,
  DetailLink,
  DraftStock,
} from "./visuals";
import { Security } from "./auth";
import { RailShell } from "./rail";
import { BasitTargets } from "./targets";
import { AdsDaily, CampaignRoas } from "./ads";
import { OwnerAttention, OwnerScreen } from "./owner";
import {
  ReportToday,
  ReportSales,
  ReportAdsTop,
  ReportCollections,
  ReportStock,
  RailChannels,
  SourceChip,
  adsDays,
} from "./report-ui";
import { useQuery } from "@tanstack/react-query";
import { reportAlerts, reportQuery } from "@/data/report";
import { ReportGate, REPORT_SCREENS } from "./report-gate";
const DEPARTMENT_CARD: Record<string, string> = {
  ads: "ads",
  bestsellers: "bestsellers",
  stock: "stock",
  fulfilment: "fulfilment",
  complaints: "complaints",
};
type AttentionProps = {
  owner: Owner;
  screen?: string | undefined;
  open?: boolean | undefined;
  onToggle?: (() => void) | undefined;
};
/** The right column. Each owner gets only their own alerts. */
export function Attention(props: AttentionProps) {
  return props.owner.view === "business" ? (
    <OwnerAttention
      screen={props.screen ?? "today"}
      open={props.open ?? false}
      onToggle={props.onToggle ?? (() => {})}
    />
  ) : (
    <BasitAttention screen={props.screen} open={props.open} onToggle={props.onToggle} />
  );
}
function BasitAttention({
  screen = "today",
  open: railOpen = true,
  onToggle,
}: Omit<AttentionProps, "owner">) {
  const { data: report } = useQuery(reportQuery);
  const { open } = useLayers();
  const mine = DEPARTMENT_CARD[screen];
  // this department's alerts first, then red before amber; built from Rasheed's report
  const alerts = [...(report ? reportAlerts(report) : [])].sort(
    (a, b) =>
      Number(b.card === mine) - Number(a.card === mine) ||
      Number(b.severity === "red") - Number(a.severity === "red"),
  );
  const isToday = screen === "today";
  return (
    <RailShell
      count={alerts.length}
      screen={screen}
      railOpen={railOpen}
      onToggle={onToggle}
      alerts={
        <>
          {alerts.slice(0, isToday ? 5 : 8).map((a) => (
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
      }
      secondary={
        <>
          <div className="channels-title">
            <h3>Channels</h3>
            <small>sales, November</small>
          </div>
          {report ? <RailChannels /> : null}
          <div className="reports-stage">
            <div className="reports-teaser glass-strong">
              <small>Daily reports</small>
              <h3>11 of 11 ready</h3>
              <p>Yesterday’s numbers · ready to review</p>
              <Button size="sm" className="pulse-button" onClick={() => open("reports")}>
                <Download size={12} />
                Download Excel
              </Button>
            </div>
          </div>
        </>
      }
    />
  );
}
export function Today() {
  return <ReportToday />;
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
/** Each owner gets only their own screens (and only their own data). */
export function SectionScreen({ screen, owner }: { screen: string; owner: Owner }) {
  return owner.view === "business" ? (
    <OwnerScreen screen={screen} />
  ) : (
    <BasitScreen screen={screen} />
  );
}
function BasitScreen({ screen }: { screen: string }) {
  return REPORT_SCREENS.includes(screen) ? (
    <ReportGate>
      <BasitScreenBody screen={screen} />
    </ReportGate>
  ) : (
    <BasitScreenBody screen={screen} />
  );
}
function BasitScreenBody({ screen }: { screen: string }) {
  const { data } = usePulse();
  const { open } = useLayers();
  const { data: report } = useQuery(reportQuery);
  if (screen === "today") return <Today />;
  const titles: Record<string, string> = {
    sales: "Sales",
    ads: "Ads & marketing",
    bestsellers: "Collections",
    stock: "Stock, at a glance",
    fulfilment: "Orders & delivery",
    complaints: "Customer care",
    reports: "Daily reports",
    settings: "Your settings",
  };
  const tones: Record<string, string> = {
    sales: "rose",
    ads: "indigo",
    bestsellers: "saffron",
    stock: "plum",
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
        {screen !== "settings" && (
          <span className="chip">
            <Clock size={11} />{" "}
            {screen === "fulfilment" || screen === "complaints"
              ? "Last 30 days"
              : screen === "reports"
                ? "26 Nov 2026"
                : "1–27 Nov 2026"}
          </span>
        )}
      </div>
      <div className="section-stack">
        {screen === "sales" && <ReportSales />}
        {screen === "ads" && (
          <>
            <ReportAdsTop />
            <Card
              title="Ad cost every day"
              tone="indigo"
              meta={`Target ${data.settings.settings.adCostTargetPct}% · Rasheed's report`}
            >
              <AdsDaily
                ads={adsDays(report!, data.settings.settings.adCostTargetPct)}
                onClick={() => open("ads")}
              />
            </Card>
            <Card
              title="Campaign performance"
              tone="indigo"
              meta="ROAS · SAMPLE, not in Rasheed's report"
            >
              <CampaignRoas rows={data.ads.byCampaign} onClick={(key) => open("ads", key)} />
            </Card>
          </>
        )}
        {screen === "bestsellers" && (
          <>
            <ReportCollections />
            <Card
              title="30 designs to watch"
              tone="saffron"
              meta={`SAMPLE · 14-day sales · red under ${data.settings.settings.coverRedDays} days`}
            >
              <BestTable rows={data.bestsellers.rows} onRow={(code) => open("bestsellers", code)} />
            </Card>
          </>
        )}
        {screen === "stock" && (
          <>
            <ReportStock />
            <DraftStock />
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
          <div className="settings-col">
            <section className="glass-card settings-card" aria-label="Account">
              <Security />
            </section>
            <BasitTargets />
          </div>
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
