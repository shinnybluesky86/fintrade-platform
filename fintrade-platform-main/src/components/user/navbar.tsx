import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Bell, Menu, Search, CircleAlert } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { orderAPI, type Order } from "@/services/api";
import { marketConnector } from "@/services/marketConnector";

interface NavbarProps {
  theme: "light" | "dark";
  toggleTheme: () => void;
  onOpenSidebar?: () => void;
  heightPx?: number;
  // NEW (optional to keep backwards-compat):
  onOpenNotifications?: () => void;
}

type AccountType = "live" | "demo";
type Account = {
  mongoId: string;
  accountId: string;
  id: string;
  type: AccountType;
  currency: "USD" | "EUR";
  balance: number;
  credit: number;
  equity: number;
  freeMargin: number;
  verified?: boolean;
};

type AccountStats = {
  usedMargin: number;
  profitOrLoss: number;
  marginPercentage: number;
  freeMargin: number;
  availableBalance?: number;
  equity: number;
};

// Get API base URL from environment variable
const getApiBase = () => {
  // Check for environment variable first
  if (import.meta.env.VITE_API_URL) {
    // Remove /api suffix if present since we append it in the fetch calls
    return import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '');
  }
  
  // Check if we're in development mode
  if (import.meta.env.DEV) {
    return "http://localhost:5000";
  }
  
  // Production - use the deployed API
  return "https://daimondrock-ai.com";
};

const API_BASE = getApiBase();
const NAV_BG = "#0E1626";
const BRAND_CYAN = "#1CD4F2";
const INPUT_SURFACE = "#0B1220";

const SEGMENT_TRACK = "rgba(255,255,255,0.10)";
const SEGMENT_BORDER = "rgba(255,255,255,0.15)";
const DEMO_ACTIVE = "rgba(108,117,125,0.70)";

const fmt = (n: number) =>
  Number(n || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const DiamondLogo = () => (
  <div className="relative w-7 h-7">
    <div
      className="absolute inset-0 rotate-45 rounded-sm"
      style={{ backgroundColor: BRAND_CYAN }}
    />
  </div>
);

const Navbar: React.FC<NavbarProps> = ({
  theme,
  toggleTheme,
  onOpenSidebar,
  onOpenNotifications,
  heightPx = 56,
}) => {
  const isDark = theme === "dark";

  const navigate = useNavigate();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [currentId, setCurrentId] = useState<string>("");
  const [accountStats, setAccountStats] = useState<AccountStats | null>(null);
  const [openOrders, setOpenOrders] = useState<Order[]>([]);
  const [realtimePrices, setRealtimePrices] = useState<Record<string, number>>(
    {}
  );

  const [acctOpen] = useState(false);
  const acctPopRef = useRef<HTMLDivElement | null>(null);

  // Fetch account stats for the current account
  const fetchAccountStats = async (accountMongoId: string) => {
    try {
      const token = localStorage.getItem("userToken");
      if (!token) return;

      const res = await fetch(`${API_BASE}/api/accounts/stats/${accountMongoId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
          "Cache-Control": "no-cache",
        },
        cache: "no-store",
      });

      if (res.ok) {
        const data = await res.json();
        if (data.success && data.stats) {
          setAccountStats(data.stats);
        }
      }
    } catch (err) {
      console.error("Failed to fetch account stats:", err);
    }
  };

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const token = localStorage.getItem("userToken");
        if (!token) return;
        const res = await fetch(`${API_BASE}/api/accounts/my-accounts`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
            "Cache-Control": "no-cache",
          },
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`my-accounts ${res.status}`);
        const data = await res.json();
        if (!alive) return;

        const list: Account[] = (data.accounts ?? []).map((a: any) => ({
          mongoId: a.mongoId ?? a._id ?? "",
          accountId: a.accountId,
          id: a.accountId,
          type: a.type,
          currency: a.currency,
          balance: a.balance,
          credit: a.credit,
          equity: a.equity,
          freeMargin: a.freeMargin ?? a.equity ?? 0,
          verified: a.verified,
        }));
        setAccounts(list);

        try {
          const r = await fetch(`${API_BASE}/api/accounts/current`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
          });
          if (r.ok) {
            const j = await r.json();
            const found =
              j?.account &&
              list.find(
                (x) =>
                  x.mongoId === j.account.mongoId ||
                  x.accountId === j.account.accountId
              );
            if (found) {
              setCurrentId(found.id);
              localStorage.setItem("currentAccountMongoId", found.mongoId);
              localStorage.setItem("currentAccountId", found.accountId);
              // Fetch stats for the current account
              fetchAccountStats(found.mongoId);
              return;
            }
          }
        } catch {}

        const lsId = localStorage.getItem("currentAccountId");
        const ls = lsId && list.find((x) => x.accountId === lsId);
        const demo = list.find((x) => x.type === "demo");
        const selected = ls || demo || list[0];
        if (selected) {
          setCurrentId(selected.id);
          localStorage.setItem("currentAccountMongoId", selected.mongoId);
          localStorage.setItem("currentAccountId", selected.accountId);
          // Fetch stats for the selected account
          fetchAccountStats(selected.mongoId);
        }
      } catch {}
    })();
    return () => {
      alive = false;
    };
  }, []);

  // Subscribe to real-time prices (shared with OpenPositions)
  useEffect(() => {
    const unsubscribe = marketConnector.subscribeToPrices((prices) => {
      setRealtimePrices({ ...prices });
    });
    return () => {
      unsubscribe();
    };
  }, []);

  // Fetch open orders periodically so we can compute live P&L for navbar
  useEffect(() => {
    let alive = true;

    const fetchOpenOrders = async () => {
      try {
        const res = await orderAPI.getMyOrders("open");
        if (!alive) return;
        setOpenOrders(res.orders || []);
      } catch (err) {
        if (import.meta.env.DEV) {
          console.error("Navbar: failed to fetch open orders", err);
        }
      }
    };

    fetchOpenOrders();
    const interval = setInterval(fetchOpenOrders, 5000);

    return () => {
      alive = false;
      clearInterval(interval);
    };
  }, []);

  const current = useMemo(
    () => accounts.find((a) => a.id === currentId) ?? accounts[0],
    [accounts, currentId]
  );

  // Calculate total floating P&L from open orders using real-time prices,
  // mirroring the logic in OpenPositions so navbar matches the orders table.
  const totalFloatingPL = useMemo(() => {
    if (!openOrders.length) return 0;

    return openOrders.reduce((sum, order) => {
      const currentPrice =
        realtimePrices[order.symbol] ??
        order.currentPrice ??
        order.openPrice;

      const contractSize = order.contractSize || 100000;
      const volume = order.volume || 0;

      if (!contractSize || !volume) return sum;

      const pl =
        order.orderType === "Buy"
          ? (currentPrice - order.openPrice) * contractSize * volume
          : (order.openPrice - currentPrice) * contractSize * volume;

      return sum + pl;
    }, 0);
  }, [openOrders, realtimePrices]);

  // ✅ CRITICAL FIX: Calculate equity in real-time from floating P&L instead of waiting for API
  // Equity = Balance + Floating Profit/Loss, should update live as prices change
  const realTimeEquity = useMemo(() => {
    if (!current) return 0;
    // Use floating P&L that updates in real-time with WebSocket prices
    return (current.balance || 0) + totalFloatingPL;
  }, [current, totalFloatingPL]);

  // ✅ FIX: Equity updates in real-time via WebSocket prices (no polling needed for display)
  // The realTimeEquity calculated above already updates instantly with price changes
  // We still poll backend every 2 seconds to sync database, but UI shows real-time equity immediately
  useEffect(() => {
    if (!current?.mongoId) return;

    const interval = setInterval(() => {
      fetchAccountStats(current.mongoId);
    }, 2000); // Poll every 2 seconds for database sync (UI already shows real-time equity)

    return () => clearInterval(interval);
  }, [current?.mongoId]);

  const selectAccount = async (id: string) => {
    const selected = accounts.find((a) => a.id === id);
    if (!selected) return;
    setCurrentId(id);
    try {
      const token = localStorage.getItem("userToken");
      if (token) {
        await fetch(`${API_BASE}/api/accounts/current`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ accountId: selected.mongoId }),
        });
      }
    } catch {}
    localStorage.setItem("currentAccountMongoId", selected.mongoId);
    localStorage.setItem("currentAccountId", selected.accountId);
    // Fetch stats for the newly selected account
    fetchAccountStats(selected.mongoId);
    window.dispatchEvent(
      new StorageEvent("storage", { key: "currentAccountId" })
    );
  };

  const switchByType = async (type: AccountType) => {
    const found = accounts.find((a) => a.type === type);
    if (found) await selectAccount(found.id);
  };

  const isDemo = current?.type === "demo";
  const isLive = current?.type === "live";

  return (
    <header
      className={`w-full ${isDark ? "border-white/10" : "border-black/10"}`}
      style={{
        backgroundColor: isDark ? NAV_BG : "#FFFFFF",
        minHeight: `${heightPx}px`,
      }}
    >
      <div
        className={`w-full flex flex-col lg:flex-row lg:items-center px-2 sm:px-3 lg:px-4 py-1.5 lg:py-0 ${
          isDark ? "text-white" : "text-gray-900"
        }`}
      >
        {/* Row 1: Logo, Menu, Alarm (mobile) / Full navbar (desktop) */}
        <div className="flex items-center justify-between lg:justify-start w-full lg:w-auto">
          {/* left */}
          <div className="flex items-center gap-2 lg:gap-3 flex-shrink-0">
            <button
              className={`p-2 rounded ${isDark ? "hover:bg-white/5" : "hover:bg-black/5"} xl:hidden`}
              aria-label="Open menu"
              onClick={onOpenSidebar}
            >
              <Menu className={`w-5 h-5 ${isDark ? "" : "text-gray-700"}`} />
            </button>

            <DiamondLogo />
            <span className="font-bold tracking-wide mr-1 lg:mr-2 text-sm lg:text-base">FIN.TRADE</span>

            {/* Demo/Real button - desktop only */}
            <div
              className="hidden lg:flex items-center rounded-full h-8 p-[2px]"
              style={{
                backgroundColor: isDark ? SEGMENT_TRACK : "rgba(0,0,0,0.06)",
                border: `1px solid ${isDark ? SEGMENT_BORDER : "rgba(0,0,0,0.12)"}`,
              }}
            >
              <button
                onClick={() => switchByType("demo")}
                className="h-7 px-3 rounded-full text-xs font-semibold transition"
                style={{
                  backgroundColor: isDemo
                    ? isDark
                      ? DEMO_ACTIVE
                      : "#E5E7EB"
                    : "transparent",
                  color: isDemo
                    ? isDark
                      ? "#FFFFFF"
                      : "#0B1220"
                    : isDark
                      ? "rgba(255,255,255,0.90)"
                      : "#111827",
                }}
                title="Switch to Demo"
                disabled={!accounts.some((a) => a.type === "demo")}
              >
                Demo
              </button>
              <button
                onClick={() => switchByType("live")}
                className="h-7 px-3 rounded-full text-xs font-semibold transition"
                style={{
                  backgroundColor: isLive ? BRAND_CYAN : "transparent",
                  color: isLive
                    ? "#06121C"
                    : isDark
                      ? "rgba(255,255,255,0.90)"
                      : "#111827",
                }}
                title="Switch to Real"
                disabled={!accounts.some((a) => a.type === "live")}
              >
                Real
              </button>
            </div>
          </div>

          {/* Desktop: right stats */}
          <div className="hidden lg:flex flex-1 items-center justify-end gap-4 mr-2">
            <Stat
              // Show static available balance (balance - usedMargin) if provided by stats.
              value={`$ ${fmt(
                accountStats?.availableBalance ??
                  (current
                    ? Math.max(
                        (current.balance ?? 0) - (accountStats?.usedMargin ?? 0),
                        0
                      )
                    : 0)
              )}`}
              label="Available"
              isDark={isDark}
            />
            <Divider isDark={isDark} />
            <Stat
              value={`$ ${fmt(realTimeEquity)}`}
              label="Equity"
              isDark={isDark}
            />
            <Divider isDark={isDark} />
            <Stat
              value={`$ ${fmt(accountStats?.usedMargin ?? 0)}`}
              label="Mt. Margin"
              isDark={isDark}
            />
            <Divider isDark={isDark} />
            <Stat
              value={`$ ${fmt(
                openOrders.length ? totalFloatingPL : accountStats?.profitOrLoss ?? 0
              )}`}
              label="Profit or Loss"
              isDark={isDark}
            />
            <Divider isDark={isDark} />
            <Stat
              value={`${fmt(accountStats?.marginPercentage ?? 0)}%`}
              label="Margin"
              isDark={isDark}
            />
          </div>

          {/* notifications — click opens drawer */}
          <button
            type="button"
            className={`relative p-2 rounded ${isDark ? "hover:bg-white/5" : "hover:bg-black/5"} flex-shrink-0`}
            aria-label="Notifications"
            title="Notifications"
            onClick={onOpenNotifications}
          >
            <Bell
              className={`w-5 h-5 ${isDark ? "text-white/85" : "text-gray-700"}`}
            />
            <span
              className="absolute -top-0.5 -right-0.5 block w-2.5 h-2.5 rounded-full"
              style={{
                backgroundColor: BRAND_CYAN,
                boxShadow: `0 0 0 2px ${isDark ? "#0E1626" : "#FFFFFF"} inset`,
              }}
            />
          </button>
        </div>

        {/* Row 2: Demo/Real button + Stats (mobile only) */}
        <div className="flex lg:hidden items-center gap-2 mt-1.5 px-2 overflow-x-auto scrollbar-hide">
          {/* Demo/Real button - mobile */}
          <div
            className="flex items-center rounded-full h-8 p-[2px] flex-shrink-0"
            style={{
              backgroundColor: isDark ? SEGMENT_TRACK : "rgba(0,0,0,0.06)",
              border: `1px solid ${isDark ? SEGMENT_BORDER : "rgba(0,0,0,0.12)"}`,
            }}
          >
            <button
              onClick={() => switchByType("demo")}
              className="h-7 px-3 rounded-full text-xs font-semibold transition"
              style={{
                backgroundColor: isDemo
                  ? isDark
                    ? DEMO_ACTIVE
                    : "#E5E7EB"
                  : "transparent",
                color: isDemo
                  ? isDark
                    ? "#FFFFFF"
                    : "#0B1220"
                  : isDark
                    ? "rgba(255,255,255,0.90)"
                    : "#111827",
              }}
              title="Switch to Demo"
              disabled={!accounts.some((a) => a.type === "demo")}
            >
              Demo
            </button>
            <button
              onClick={() => switchByType("live")}
              className="h-7 px-3 rounded-full text-xs font-semibold transition"
              style={{
                backgroundColor: isLive ? BRAND_CYAN : "transparent",
                color: isLive
                  ? "#06121C"
                  : isDark
                    ? "rgba(255,255,255,0.90)"
                    : "#111827",
              }}
              title="Switch to Real"
              disabled={!accounts.some((a) => a.type === "live")}
            >
              Real
            </button>
          </div>

          {/* Mobile: right stats - scrollable */}
          <div className="flex items-center gap-2 min-w-max">
            <Stat
              // Show static available balance (balance - usedMargin) if provided by stats.
              value={`$ ${fmt(
                accountStats?.availableBalance ??
                  (current
                    ? Math.max(
                        (current.balance ?? 0) - (accountStats?.usedMargin ?? 0),
                        0
                      )
                    : 0)
              )}`}
              label="Available"
              isDark={isDark}
            />
            <Divider isDark={isDark} />
            <Stat
              value={`$ ${fmt(realTimeEquity)}`}
              label="Equity"
              isDark={isDark}
            />
            <Divider isDark={isDark} />
            <Stat
              value={`$ ${fmt(accountStats?.usedMargin ?? 0)}`}
              label="Mt. Margin"
              isDark={isDark}
            />
            <Divider isDark={isDark} />
            <Stat
              value={`$ ${fmt(
                openOrders.length ? totalFloatingPL : accountStats?.profitOrLoss ?? 0
              )}`}
              label="Profit or Loss"
              isDark={isDark}
            />
            <Divider isDark={isDark} />
            <Stat
              value={`${fmt(accountStats?.marginPercentage ?? 0)}%`}
              label="Margin"
              isDark={isDark}
            />
          </div>
        </div>
      </div>

      {acctOpen && createPortal(<div ref={acctPopRef} />, document.body)}
    </header>
  );
};

function Stat({
  value,
  label,
  isDark,
}: {
  value: string;
  label: string;
  isDark: boolean;
}) {
  return (
    <div className="min-w-[80px] lg:min-w-[96px]">
      <div className="text-xs lg:text-sm font-semibold">{value}</div>
      <div
        className={`flex items-center gap-1 text-[10px] lg:text-[11px] ${isDark ? "text-white/70" : "text-gray-500"}`}
      >
        <CircleAlert className="w-3 h-3 lg:w-3.5 lg:h-3.5" />
        <span className="leading-none">{label}</span>
      </div>
    </div>
  );
}
function Divider({ isDark }: { isDark: boolean }) {
  return (
    <div
      className={`w-px h-6 lg:h-7 ${isDark ? "bg-white/15" : "bg-black/10"} rounded flex-shrink-0`}
    />
  );
}
export default Navbar;
