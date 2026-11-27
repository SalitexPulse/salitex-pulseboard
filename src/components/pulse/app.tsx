import { useEffect, useState } from "react";
import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { useQueryClient, dehydrate, hydrate } from "@tanstack/react-query";
import {
  ShoppingBag,
  Megaphone,
  Package,
  Truck,
  MessageCircle,
  FileSpreadsheet,
  Settings,
  LogOut,
  LayoutDashboard,
  ShieldCheck,
  WifiOff,
  Layers,
  Scissors,
  Clock,
  Store,
  Ellipsis,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import logo from "@/assets/salitex-logo.svg.asset.json";
import { getSavedOwner, saveOwner, devices, type Owner } from "@/data/api";
import { pulseQuery } from "@/data/queries";
import { usePulse, useLayers } from "./hooks";
import { Login, OfflineFirst, biometricAvailable, BiometricPrompt } from "./auth";
import { Today, SectionScreen, Attention } from "./screens";
import { Details } from "./details";
import { registerPulsePwa } from "@/lib/pulse/pwa";
const ecommerceNav = [
  { name: "Today", to: "/", tone: "rose", icon: LayoutDashboard },
  { name: "Ads", to: "/ads", tone: "indigo", icon: Megaphone },
  { name: "Best-sellers", to: "/bestsellers", tone: "saffron", icon: ShoppingBag },
  { name: "Stock", to: "/stock", tone: "saffron", icon: Package },
  { name: "Fulfilment", to: "/fulfilment", tone: "emerald", icon: Truck },
  { name: "Complaints", to: "/complaints", tone: "rose", icon: MessageCircle },
  { name: "Reports", to: "/reports", tone: "rose", icon: FileSpreadsheet },
] as const;
const businessNav = [
  { name: "Overview", to: "/", tone: "rose", icon: LayoutDashboard },
  { name: "Fabric age", to: "/fabric", tone: "saffron", icon: Scissors },
  { name: "Finished goods", to: "/finished", tone: "saffron", icon: Layers },
  { name: "Process speed", to: "/process", tone: "indigo", icon: Clock },
  { name: "Outlets", to: "/outlets", tone: "emerald", icon: Store },
] as const;
export function PulseApp({ screen = "today" }: { screen?: string }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const { data, dataUpdatedAt } = usePulse();
  const { prefetch, open } = useLayers();
  const [owner, setOwner] = useState<Owner | null>(null);
  const [ready, setReady] = useState(false);
  const [online, setOnline] = useState(true);
  const [biometric, setBiometric] = useState(false);
  const [more, setMore] = useState(false);
  const [time, setTime] = useState<Date | null>(null);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => {
    setTime(new Date());
    setOnline(navigator.onLine);
    try {
      const cached = localStorage.getItem("pulse-cache");
      if (cached) hydrate(queryClient, JSON.parse(cached));
    } catch {
      /* corrupted cache can be replaced */
    }
    setOwner(getSavedOwner());
    setReady(true);
    const unsubscribe = queryClient.getQueryCache().subscribe(() => {
      try {
        localStorage.setItem("pulse-cache", JSON.stringify(dehydrate(queryClient)));
      } catch {
        /* storage may be unavailable */
      }
    });
    try {
      localStorage.setItem("pulse-cache", JSON.stringify(dehydrate(queryClient)));
    } catch {
      /* private storage */
    }
    const updateOnline = () => {
      const connected = navigator.onLine;
      setOnline(connected);
      if (connected) {
        void queryClient.invalidateQueries({ queryKey: pulseQuery.queryKey });
        toast.success("Back online · numbers updated");
      }
    };
    const offline = () => setOnline(false);
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", offline);
    const retry = setInterval(() => {
      if (!navigator.onLine) return;
      setOnline(true);
    }, 10000);
    void registerPulsePwa().catch(() => {
      /* offline installation may be unavailable in this browser */
    });
    return () => {
      unsubscribe();
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", offline);
      clearInterval(retry);
    };
  }, [queryClient]);
  const warm = () => {
    void queryClient.prefetchQuery(pulseQuery);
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
    void biometricAvailable().then((available) => {
      if (
        available &&
        !devices().some((d) => d.owner === person.name) &&
        !localStorage.getItem("pulse-no-biometric")
      )
        setBiometric(true);
    });
  };
  const logout = () => {
    saveOwner(null);
    setOwner(null);
    setMore(false);
    void router.navigate({ to: "/", search: {} });
  };
  const allowed =
    owner?.view === "business"
      ? ["today", "overview", "fabric", "finished", "process", "outlets", "settings"]
      : ["today", "ads", "bestsellers", "stock", "fulfilment", "complaints", "reports", "settings"];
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
  const lastUpdate = new Date(dataUpdatedAt || Date.now()).toLocaleTimeString("en", {
    hour: "numeric",
    minute: "2-digit",
  });
  return (
    <>
      <div className="ambient" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
      {!ready ? (
        <div className="auth-page">
          <div className="auth-card">
            <img className="auth-logo" src={logo.url} alt="Salitex" />
            <div className="auth-pulse">Pulse</div>
          </div>
        </div>
      ) : !owner ? (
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
          <aside className="sidebar">
            <div className="brand">
              <img src={logo.url} alt="Salitex" />
              <div className="pulse">Pulse</div>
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
                  {item.name === "Best-sellers" && (
                    <span className="nav-badge">{data.bestsellers.low}</span>
                  )}
                </Link>
              ))}
            </nav>
            <div className="sidebar-bottom">
              <Link to="/settings" search={{}} className="nav-link rose" onPointerEnter={prefetch}>
                <Settings size={14} />
                Settings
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
              <Link to="/" search={{}} className="mobile-logo">
                <img src={logo.url} alt="Salitex" />
                <em>Pulse</em>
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
            {!online && (
              <div className="offline-pill">
                <WifiOff size={13} />
                Offline · numbers from {lastUpdate}
              </div>
            )}
            <header className="greeting">
              <div>
                <h1>
                  {greeting}, <em>{owner.name}</em>
                </h1>
                <p>{date} · yesterday’s numbers</p>
              </div>
              <div className="header-chips">
                <span className="chip">
                  <i className="status-dot" />
                  Updated{" "}
                  {Math.max(0, Math.floor((Date.now() - dataUpdatedAt) / 60000)) < 1
                    ? "just now"
                    : `${Math.floor((Date.now() - dataUpdatedAt) / 60000)} min ago`}
                </span>
                <span className="chip sample-chip">SAMPLE DATA</span>
              </div>
            </header>
            <Button
              variant="ghost"
              className="mobile-attention"
              onClick={() => open(owner.view === "ecommerce" ? "alerts" : "fabric")}
            >
              <span>
                <i />
                {owner.view === "ecommerce" ? data.alerts.alerts.length : 2} things need attention
              </span>
              <span>Review →</span>
            </Button>
            <div className={activeScreen === "today" ? "dashboard-columns" : "section-layout"}>
              <SectionScreen screen={activeScreen} owner={owner} />
              <Attention owner={owner} />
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
              className="flex flex-col h-auto gap-1 text-[8px] px-3"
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
                  Settings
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
