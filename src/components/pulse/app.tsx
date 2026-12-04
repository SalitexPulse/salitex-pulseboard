import { useEffect, useState } from "react";
import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { useQueryClient, dehydrate, hydrate } from "@tanstack/react-query";
import {
  ShoppingBag,
  TrendingUp,
  Megaphone,
  Package,
  Truck,
  MessageCircle,
  FileSpreadsheet,
  Settings,
  LogOut,
  LayoutDashboard,
  ShieldCheck,
  Scissors,
  Warehouse,
  Coins,
  Bell,
  Ellipsis,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { BrandMark } from "./brand";
import { ReportChip } from "./report-gate";
import {
  getMe,
  getSavedOwner,
  logout as apiLogout,
  clearDeviceData,
  devices,
  faceIdHint,
  passkeysEnabled,
  type Owner,
} from "@/data/api";
import { pulseQuery, ownerQuery, lowCover } from "@/data/queries";
import { usePulse, useOwner, useLayers } from "./hooks";
import { Freshness } from "./freshness";
import { Login, OfflineFirst, biometricAvailable, BiometricPrompt } from "./auth";
import { Today, SectionScreen, Attention } from "./screens";
import { Details } from "./details";
import { registerPulsePwa } from "@/lib/pulse/pwa";
const ecommerceNav = [
  { name: "Today", to: "/", tone: "rose", icon: LayoutDashboard },
  { name: "Sales", to: "/sales", tone: "rose", icon: TrendingUp },
  { name: "Ads", to: "/ads", tone: "indigo", icon: Megaphone },
  { name: "Collections", to: "/bestsellers", tone: "saffron", icon: ShoppingBag },
  { name: "Stock", to: "/stock", tone: "plum", icon: Package },
  { name: "Fulfilment", to: "/fulfilment", tone: "emerald", icon: Truck },
  { name: "Complaints", to: "/complaints", tone: "rose", icon: MessageCircle },
  { name: "Reports", to: "/reports", tone: "rose", icon: FileSpreadsheet },
] as const;
const businessNav = [
  { name: "Overview", to: "/", tone: "rose", icon: LayoutDashboard },
  { name: "Fabric", to: "/fabric", tone: "saffron", icon: Scissors },
  { name: "Warehouse", to: "/warehouse", tone: "emerald", icon: Warehouse },
  { name: "Alerts", to: "/alerts", tone: "rose", icon: Bell },
  { name: "Capital", to: "/capital", tone: "indigo", icon: Coins },
] as const;
export function PulseApp({ screen = "today" }: { screen?: string }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const { data, dataUpdatedAt } = usePulse();
  const { data: ownerData } = useOwner();
  const { prefetch, open } = useLayers();
  const [owner, setOwner] = useState<Owner | null>(null);
  const [ready, setReady] = useState(false);
  const [online, setOnline] = useState(true);
  const [biometric, setBiometric] = useState(false);
  const [more, setMore] = useState(false);
  const [railOpen, setRailOpen] = useState(false);
  const [time, setTime] = useState<Date | null>(null);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => {
    setTime(new Date());
    setOnline(navigator.onLine);
    try {
      setRailOpen(localStorage.getItem("pulse-rail") === "open");
    } catch {
      /* storage may be unavailable */
    }
    let alive = true;
    void getMe().then((person) => {
      if (!alive) return;
      if (person) {
        try {
          const cached = JSON.parse(localStorage.getItem("pulse-cache") || "null") as {
            owner?: string;
            state?: Parameters<typeof hydrate>[1];
          } | null;
          if (cached?.owner === person.name && cached.state) hydrate(queryClient, cached.state);
        } catch {
          /* corrupted cache can be replaced */
        }
      } else {
        clearDeviceData();
        queryClient.clear();
      }
      setOwner(person);
      setReady(true);
    });
    const signedOut = () => {
      queryClient.clear();
      setOwner(null);
      setMore(false);
    };
    window.addEventListener("pulse:signed-out", signedOut);
    const saveCache = () => {
      const who = getSavedOwner();
      if (!who) return;
      try {
        localStorage.setItem(
          "pulse-cache",
          JSON.stringify({ owner: who.name, state: dehydrate(queryClient) }),
        );
      } catch {
        /* storage may be unavailable */
      }
    };
    const unsubscribe = queryClient.getQueryCache().subscribe(saveCache);
    let wasOffline = !navigator.onLine;
    const updateOnline = () => {
      const connected = navigator.onLine;
      setOnline(connected);
      if (connected && wasOffline) {
        wasOffline = false;
        void queryClient.invalidateQueries({ queryKey: pulseQuery.queryKey });
        void queryClient.invalidateQueries({ queryKey: ownerQuery.queryKey });
        toast.success("Back online · numbers updated");
      }
    };
    const offline = () => {
      wasOffline = true;
      setOnline(false);
    };
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", offline);
    // some phones miss the "online" event: check every 10 s and run the same reconnect handler
    const retry = setInterval(updateOnline, 10000);
    void registerPulsePwa().catch((error) => {
      console.warn("Offline mode could not be installed:", error);
    });
    return () => {
      alive = false;
      unsubscribe();
      window.removeEventListener("pulse:signed-out", signedOut);
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", offline);
      clearInterval(retry);
    };
  }, [queryClient]);
  const toggleRail = () =>
    setRailOpen((open) => {
      try {
        localStorage.setItem("pulse-rail", open ? "closed" : "open");
      } catch {
        /* private storage */
      }
      return !open;
    });
  const warm = () => {
    if (owner?.view === "business") void queryClient.prefetchQuery(ownerQuery);
    else void queryClient.prefetchQuery(pulseQuery);
    const nav = owner?.view === "business" ? businessNav : ecommerceNav;
    for (const item of nav) void router.preloadRoute({ to: item.to }).catch(() => {});
    void router.preloadRoute({ to: "/settings" }).catch(() => {});
  };
  useEffect(() => {
    if (owner) warm();
  }, [owner?.name]);
  const signedIn = (person: Owner) => {
    setOwner(person);
    void router.navigate({ to: "/" });
    void Promise.all([biometricAvailable(), passkeysEnabled()]).then(([device, server]) => {
      if (
        device &&
        server &&
        !faceIdHint() &&
        !devices().some((d) => d.owner === person.name) &&
        !localStorage.getItem("pulse-no-biometric")
      )
        setBiometric(true);
    });
  };
  const logout = () => {
    void apiLogout();
    queryClient.clear();
    setOwner(null);
    setMore(false);
    void router.navigate({ to: "/", search: {} });
  };
  const allowed =
    owner?.view === "business"
      ? [
          "today",
          "overview",
          "fabric",
          "warehouse",
          "capital",
          "alerts",
          "finished",
          "process",
          "outlets",
          "settings",
        ]
      : [
          "today",
          "sales",
          "ads",
          "bestsellers",
          "stock",
          "fulfilment",
          "complaints",
          "reports",
          "settings",
        ];
  const activeScreen = allowed.includes(screen) ? screen : "today";
  const nav = owner?.view === "business" ? businessNav : ecommerceNav;
  const hour = time
    ? Number(
        new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Karachi",
          hour: "numeric",
          hour12: false,
        }).format(time),
      )
    : 9;
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const date = time
    ? time.toLocaleDateString("en-GB", {
        timeZone: "Asia/Karachi",
        weekday: "long",
        day: "numeric",
        month: "long",
      })
    : "Friday, 27 November";
  return (
    <>
      <div className="ambient" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
      {!ready ? null : !owner ? (
        !online ? (
          <OfflineFirst
            retry={() => {
              setOnline(navigator.onLine);
              if (!navigator.onLine) toast("Still offline");
            }}
          />
        ) : (
          <Login onLogin={signedIn} />
        )
      ) : (
        <div className="app-layout">
          <aside className="sidebar glass-strong">
            <div className="brand">
              <BrandMark size="md" />
            </div>
            <nav className="nav-list" aria-label="Main navigation">
              {nav.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  search={{}}
                  className={`nav-link ${item.tone}`}
                  activeOptions={{ exact: true }}
                  onPointerEnter={() => {
                    prefetch();
                    void router.preloadRoute({ to: item.to });
                  }}
                  onTouchStart={prefetch}
                >
                  <i className="nav-dot" />
                  {item.name}
                  {owner.view === "business" && item.name === "Alerts" && (
                    <span className="nav-badge">{ownerData.alerts.length}</span>
                  )}
                </Link>
              ))}
            </nav>
            <div className="sidebar-bottom">
              <Link to="/settings" search={{}} className="nav-link rose" onPointerEnter={prefetch}>
                <Settings size={14} />
                {owner.view === "business" ? "Your rules" : "Settings"}
              </Link>
              <div className="owner">
                <span className="avatar">{owner.name[0]}</span>
                <div>
                  {owner.name}
                  <small>{owner.view === "ecommerce" ? "E-commerce" : "Business owner"}</small>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="icon-button ml-auto"
                  aria-label="Log out"
                  title="Log out"
                  onClick={logout}
                >
                  <LogOut size={14} />
                </Button>
              </div>
            </div>
          </aside>
          <main className="main-area">
            <div className="mobile-top">
              <Link to="/" search={{}} className="mobile-logo" aria-label="Salitex Pulse, home">
                <BrandMark size="inline" />
              </Link>
              <div className="mobile-actions">
                <Link to="/settings" search={{}} aria-label="Settings">
                  <Settings size={18} />
                </Link>
                <Button
                  variant="ghost"
                  size="icon"
                  className="icon-button"
                  aria-label="Log out"
                  onClick={logout}
                >
                  <LogOut />
                </Button>
              </div>
            </div>
            <header className="greeting">
              <div>
                <h1>
                  {greeting}, <em>{owner.name}</em>
                </h1>
                <p>{date} · yesterday’s numbers</p>
              </div>
              <div className="header-chips">
                <Freshness
                  takenAt={owner.view === "business" ? ownerData.pulse.takenAt : dataUpdatedAt}
                  offline={!online}
                />
                {owner.view === "ecommerce" &&
                ["today", "sales", "ads", "bestsellers", "stock"].includes(activeScreen) ? (
                  <ReportChip />
                ) : activeScreen === "settings" ? null : (
                  <span className="chip sample-chip">SAMPLE DATA</span>
                )}
              </div>
            </header>
            {activeScreen === "today" && (
              <Button variant="ghost" className="mobile-attention" onClick={() => open("alerts")}>
                <span>
                  <i />
                  {owner.view === "ecommerce"
                    ? data.alerts.alerts.length
                    : ownerData.alerts.length}{" "}
                  things need attention
                </span>
                <span>Review →</span>
              </Button>
            )}
            <div
              className={
                activeScreen === "today"
                  ? "dashboard-columns"
                  : `section-layout ${railOpen ? "rail-is-open" : "rail-is-closed"}`
              }
            >
              <div key={activeScreen} className="anim-page min-w-0">
                <SectionScreen screen={activeScreen} owner={owner} />
              </div>
              <Attention
                owner={owner}
                screen={activeScreen}
                open={railOpen}
                onToggle={toggleRail}
              />
            </div>
          </main>
          <nav className="bottom-nav" aria-label="Mobile navigation">
            {nav.slice(0, 4).map((item) => (
              <Link
                key={item.to}
                to={item.to}
                search={{}}
                activeOptions={{ exact: true }}
                onTouchStart={prefetch}
              >
                <item.icon />
                {item.name}
              </Link>
            ))}
            <Button
              variant="ghost"
              size="sm"
              className="flex flex-col h-auto gap-1 px-3"
              aria-label="More pages"
              onClick={() => setMore((v) => !v)}
            >
              <Ellipsis />
              More
            </Button>
          </nav>
          {more && (
            <div className="auth-sheet" onClick={() => setMore(false)}>
              <div className="auth-sheet-card" onClick={(e) => e.stopPropagation()}>
                <h2 className="mb-5">More from Pulse</h2>
                {nav.slice(4).map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    search={{}}
                    className={`nav-link ${item.tone}`}
                    onClick={() => setMore(false)}
                  >
                    <item.icon size={16} />
                    {item.name}
                  </Link>
                ))}
                <Link
                  to="/settings"
                  search={{}}
                  className="nav-link rose"
                  onClick={() => setMore(false)}
                >
                  <Settings size={16} />
                  {owner.view === "business" ? "Your rules" : "Settings"}
                </Link>
                <Button variant="link" onClick={() => setMore(false)}>
                  Close
                </Button>
              </div>
            </div>
          )}
          <Details owner={owner} />
          {biometric && <BiometricPrompt onClose={() => setBiometric(false)} />}
        </div>
      )}
    </>
  );
}
