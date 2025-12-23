import React, { useEffect, useMemo, useRef, useState } from "react";
import { Archive, CalendarDays } from "lucide-react";
import { orderAPI, type Order } from "@/services/api";

const ICON_BG_DARK = "#122032";
const ICON_BG_LIGHT = "#E5E7EB";
const CTA_CYAN = "#1CD4F2";
const INPUT_BG_DARK = "#0B1220";
const INPUT_BG_LIGHT = "#F8FAFC";
const BORDER_SOFT_DARK = "rgba(255,255,255,0.10)";
const BORDER_SOFT_LIGHT = "rgba(0,0,0,0.12)";

function formatDDMMYYYY(d: Date) {
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
}
function toInputValue(d: Date) {
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${yyyy}-${mm}-${dd}`;
}

/** Bare input with a calendar icon on the right, adapts to theme */
function DateInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const isDark =
    typeof document !== "undefined"
      ? document.documentElement.classList.contains("dark")
      : true;

  const ref = useRef<HTMLInputElement | null>(null);
  const open = () => {
    const el = ref.current;
    if (!el) return;
    // @ts-ignore
    if (typeof el.showPicker === "function") el.showPicker();
    else {
      el.focus();
      el.click();
    }
  };
  return (
    <div
      className="relative flex items-center h-9 w-full rounded"
      style={{
        backgroundColor: isDark ? INPUT_BG_DARK : INPUT_BG_LIGHT,
        border: `1px solid ${isDark ? BORDER_SOFT_DARK : BORDER_SOFT_LIGHT}`,
      }}
    >
      <input
        ref={ref}
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`flex-1 h-full rounded text-sm outline-none border-none bg-transparent pl-3 pr-9 ${
          isDark ? "[color-scheme:dark]" : "[color-scheme:light]"
        } [&::-webkit-calendar-picker-indicator]:opacity-0
                   [&::-webkit-calendar-picker-indicator]:pointer-events-none`}
        style={{
          color: isDark ? "#fff" : "#111827",
        }}
      />
      <button
        type="button"
        onClick={open}
        className={`absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded ${
          isDark ? "hover:bg-white/10" : "hover:bg-black/10"
        }`}
        aria-label="Open calendar"
      >
        <CalendarDays
          className={`w-4 h-4 ${isDark ? "text-white" : "text-gray-700"}`}
        />
      </button>
    </div>
  );
}

export default function ClosedPositions() {
  const isDark =
    typeof document !== "undefined"
      ? document.documentElement.classList.contains("dark")
      : true;

  const today = useMemo(() => new Date(), []);
  const [from, setFrom] = useState<string>(toInputValue(today));
  const [to, setTo] = useState<string>(toInputValue(today));
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const headingBorder = isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.12)";
  const headingText = isDark ? "text-white/90" : "text-gray-800";
  const labelText = isDark ? "text-white/75" : "text-gray-600";
  const helperText = isDark ? "text-white/60" : "text-gray-500";
  const iconBg = isDark ? ICON_BG_DARK : ICON_BG_LIGHT;
  const titleClass = isDark ? "text-white" : "text-gray-900";
  const panelBg = isDark ? "#0E1626" : "#FFFFFF";
  const border = isDark ? BORDER_SOFT_DARK : BORDER_SOFT_LIGHT;
  const textPrimary = isDark ? "text-white/90" : "text-gray-800";
  const textSecondary = isDark ? "text-white/85" : "text-gray-700";

  // Fetch closed orders (trade history)
  useEffect(() => {
    const fetchOrders = async (showLoading = true) => {
      try {
        if (showLoading) {
          setLoading(true);
        }
        const response = await orderAPI.getMyOrders("closed");
        setOrders(response.orders || []);
      } catch (error) {
        console.error("Failed to fetch closed orders:", error);
        // Only clear on initial failure, keep existing data on background errors
        if (showLoading) {
          setOrders([]);
        }
      } finally {
        if (showLoading) {
          setLoading(false);
        }
      }
    };

    // Initial load with loading state
    fetchOrders(true);

    // Silent background refresh
    const interval = setInterval(() => fetchOrders(false), 5000);
    return () => clearInterval(interval);
  }, []);

  const filteredOrders = useMemo(() => {
    if (!searchQuery.trim()) return orders;
    const query = searchQuery.toLowerCase();
    return orders.filter(
      (order) =>
        order.orderId.toLowerCase().includes(query) ||
        order.symbol.toLowerCase().includes(query) ||
        order.name.toLowerCase().includes(query)
    );
  }, [orders, searchQuery]);

  // ✅ Format date in UTC timezone
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, "0");
    const day = String(date.getUTCDate()).padStart(2, "0");
    const hours = String(date.getUTCHours()).padStart(2, "0");
    const minutes = String(date.getUTCMinutes()).padStart(2, "0");
    const seconds = String(date.getUTCSeconds()).padStart(2, "0");
    return `${day}/${month}/${year} ${hours}:${minutes}:${seconds} UTC`;
  };

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);

  return (
    <div className="py-6 px-3 sm:px-4 md:px-6">
      {/* Header bar */}
      <div
        className="h-11 rounded-sm bg-transparent flex items-center px-4"
        style={{ border: `2px solid ${headingBorder}` }}
      >
        <span className={`text-md ${headingText}`}>Closed Positions</span>
      </div>

      {/* Filters - desktop grid */}
      <div className="mt-4 hidden md:grid grid-cols-[1fr,1fr,max-content] grid-rows-[auto,auto,auto] gap-x-4 gap-y-2 items-center">
        {/* row 1: labels */}
        <div className={`text-xs ${labelText}`}>To</div>
        <div className={`text-xs ${labelText}`}>From</div>
        <div />

        {/* row 2: inputs + button */}
        <div className="row-start-2">
          <DateInput value={to} onChange={setTo} />
        </div>
        <div className="row-start-2">
          <DateInput value={from} onChange={setFrom} />
        </div>
        <button
          className="row-start-2 h-9 px-4 rounded text-sm font-semibold"
          style={{ backgroundColor: CTA_CYAN, color: "#06121C" }}
          onClick={() => {}}
        >
          Search
        </button>

        {/* row 3: helper text */}
        <div className={`text-[10px] ${helperText}`}>
          {to ? formatDDMMYYYY(new Date(to)) : ""}
        </div>
        <div className={`text-[10px] ${helperText}`}>
          {from ? formatDDMMYYYY(new Date(from)) : ""}
        </div>
        <div />
      </div>

      {/* Filters - mobile stacked layout */}
      <div className="mt-4 space-y-3 md:hidden">
        <div className="flex flex-col gap-1">
          <span className={`text-xs ${labelText}`}>To</span>
          <DateInput value={to} onChange={setTo} />
          <span className={`text-[10px] ${helperText}`}>
            {to ? formatDDMMYYYY(new Date(to)) : ""}
          </span>
        </div>

        <div className="flex flex-col gap-1">
          <span className={`text-xs ${labelText}`}>From</span>
          <DateInput value={from} onChange={setFrom} />
          <span className={`text-[10px] ${helperText}`}>
            {from ? formatDDMMYYYY(new Date(from)) : ""}
          </span>
        </div>

        <button
          className="w-full h-9 px-4 rounded text-sm font-semibold"
          style={{ backgroundColor: CTA_CYAN, color: "#06121C" }}
          onClick={() => {}}
        >
          Search
        </button>
      </div>

      {/* Closed positions based on orders */}
      {!loading && filteredOrders.length === 0 ? (
        <div className="min-h-[50vh] flex items-center justify-center">
          <div className="text-center max-w-md mx-auto">
            <div
              className="w-14 h-14 rounded-full mx-auto flex items-center justify-center"
              style={{ backgroundColor: iconBg }}
            >
              <Archive
                className={`w-5 h-5 ${isDark ? "text-cyan-400" : "text-cyan-600"}`}
              />
            </div>
            <h3 className={`mt-6 font-semibold ${titleClass}`}>
              You Dont Have Any Closed Position Yet
            </h3>
          </div>
        </div>
      ) : (
        <div
          className="mt-6 w-full rounded p-3"
          style={{ background: panelBg, border: `1px solid ${border}` }}
        >
          {/* Search */}
          <div className="mb-3 flex justify-between items-center gap-3 flex-wrap">
            <div className={`text-xs ${helperText}`}>
              Showing your closed orders (trade history)
            </div>
            <input
              placeholder="Search by Order ID, Symbol, or Name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full sm:w-80 h-8 rounded-md px-3 text-xs outline-none border"
              style={{
                background: isDark ? INPUT_BG_DARK : INPUT_BG_LIGHT,
                borderColor: border,
                color: isDark ? "#fff" : "#111827",
              }}
            />
          </div>

          {/* Desktop table */}
          <div className="hidden md:block max-h-[60vh] overflow-y-auto overflow-x-auto rounded-md">
            <table
              className="text-sm whitespace-nowrap w-full"
              style={{ borderCollapse: "separate", borderSpacing: 0 }}
            >
              <thead
                className="sticky top-0 z-10"
                style={{
                  background: isDark ? "#0F192C" : "#F3F4F6",
                  borderBottom: `2px solid ${border}`,
                }}
              >
                <tr className={textPrimary}>
                  <th
                    className="text-left text-xs font-semibold uppercase tracking-wider px-4 py-3 border-r"
                    style={{ borderColor: border }}
                  >
                    Order ID
                  </th>
                  <th
                    className="text-left text-xs font-semibold uppercase tracking-wider px-4 py-3 border-r"
                    style={{ borderColor: border }}
                  >
                    Date
                  </th>
                  <th
                    className="text-left text-xs font-semibold uppercase tracking-wider px-4 py-3 border-r"
                    style={{ borderColor: border }}
                  >
                    Symbol
                  </th>
                  <th
                    className="text-left text-xs font-semibold uppercase tracking-wider px-4 py-3 border-r"
                    style={{ borderColor: border }}
                  >
                    Type
                  </th>
                  <th
                    className="text-left text-xs font-semibold uppercase tracking-wider px-4 py-3 border-r"
                    style={{ borderColor: border }}
                  >
                    Volume
                  </th>
                  <th
                    className="text-left text-xs font-semibold uppercase tracking-wider px-4 py-3 border-r"
                    style={{ borderColor: border }}
                  >
                    Open
                  </th>
                  <th
                    className="text-left text-xs font-semibold uppercase tracking-wider px-4 py-3 border-r"
                    style={{ borderColor: border }}
                  >
                    Close
                  </th>
                  <th
                    className="text-left text-xs font-semibold uppercase tracking-wider px-4 py-3 border-r"
                    style={{ borderColor: border }}
                  >
                    Profit
                  </th>
                  <th
                    className="text-left text-xs font-semibold uppercase tracking-wider px-4 py-3 border-r"
                    style={{ borderColor: border }}
                  >
                    Fee
                  </th>
                  <th
                    className="text-left text-xs font-semibold uppercase tracking-wider px-4 py-3"
                    style={{ borderColor: border }}
                  >
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className={textSecondary}>
                {loading ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="py-10 text-center text-xs"
                      style={{
                        color: helperText,
                        borderTop: `1px solid ${border}`,
                      }}
                    >
                      Loading closed positions...
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order, index) => (
                    <tr
                      key={order._id}
                      className="transition-colors"
                      style={{
                        borderTop:
                          index > 0 ? `1px solid ${border}` : "none",
                        backgroundColor: "transparent",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = isDark
                          ? "rgba(255,255,255,0.03)"
                          : "rgba(0,0,0,0.02)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor =
                          "transparent";
                      }}
                    >
                      <td
                        className="px-4 py-3 border-r"
                        style={{ borderColor: border }}
                      >
                        {order.orderId}
                      </td>
                      <td
                        className="px-4 py-3 border-r"
                        style={{ borderColor: border }}
                      >
                        {formatDate(order.date)}
                      </td>
                      <td
                        className="px-4 py-3 border-r font-medium"
                        style={{ borderColor: border }}
                      >
                        {order.symbol}
                      </td>
                      <td
                        className="px-4 py-3 border-r"
                        style={{ borderColor: border }}
                      >
                        <span
                          className="px-2.5 py-1 rounded text-xs font-semibold inline-block"
                          style={{
                            backgroundColor:
                              order.orderType === "Buy"
                                ? "rgba(34, 197, 94, 0.15)"
                                : "rgba(239, 68, 68, 0.15)",
                            color:
                              order.orderType === "Buy"
                                ? "#22c55e"
                                : "#ef4444",
                            border: `1px solid ${
                              order.orderType === "Buy"
                                ? "rgba(34, 197, 94, 0.3)"
                                : "rgba(239, 68, 68, 0.3)"
                            }`,
                          }}
                        >
                          {order.orderType}
                        </span>
                      </td>
                      <td
                        className="px-4 py-3 border-r"
                        style={{ borderColor: border }}
                      >
                        {order.volume}
                      </td>
                      <td
                        className="px-4 py-3 border-r font-mono"
                        style={{ borderColor: border }}
                      >
                        {formatCurrency(order.openPrice)}
                      </td>
                      <td
                        className="px-4 py-3 border-r font-mono"
                        style={{ borderColor: border }}
                      >
                        {formatCurrency(order.currentPrice)}
                      </td>
                      <td
                        className="px-4 py-3 border-r font-mono font-semibold"
                        style={{
                          borderColor: border,
                          color:
                            order.profit > 0 ? "#22c55e" : "#ef4444",
                        }}
                      >
                        {order.profit > 0 ? "+" : ""}
                        {formatCurrency(Math.abs(order.profit))}
                      </td>
                      <td
                        className="px-4 py-3 border-r font-mono"
                        style={{ borderColor: border, color: "#ef4444" }}
                      >
                        -{ formatCurrency(order.fee || 0)}
                      </td>
                      <td className="px-4 py-3" style={{ borderColor: border }}>
                        <span
                          className="px-2.5 py-1 rounded text-xs font-semibold inline-block"
                          style={{
                            backgroundColor: "rgba(107, 114, 128, 0.15)",
                            color: "#6b7280",
                            border: "1px solid rgba(107, 114, 128, 0.3)",
                          }}
                        >
                          Closed
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-3 max-h-[60vh] overflow-y-auto">
            {loading ? (
              <div className={`py-10 text-center ${helperText}`}>
                Loading closed positions...
              </div>
            ) : (
              filteredOrders.map((order) => (
                <div
                  key={order._id}
                  className="rounded-md p-3"
                  style={{
                    background: isDark ? "#0B1220" : "#F9FAFB",
                    border: `1px solid ${border}`,
                  }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-semibold ${textPrimary}`}>
                        {order.orderId}
                      </span>
                      <span
                        className="px-2 py-0.5 rounded text-xs font-semibold"
                        style={{
                          backgroundColor:
                            order.orderType === "Buy"
                              ? "rgba(34, 197, 94, 0.2)"
                              : "rgba(239, 68, 68, 0.2)",
                          color:
                            order.orderType === "Buy"
                              ? "#22c55e"
                              : "#ef4444",
                        }}
                      >
                        {order.orderType}
                      </span>
                    </div>
                    <span
                      className="px-2 py-0.5 rounded text-xs font-semibold"
                      style={{
                        backgroundColor: "rgba(107, 114, 128, 0.2)",
                        color: "#6b7280",
                      }}
                    >
                      Closed
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className={helperText}>Symbol:</span>
                      <span className={`ml-1 ${textSecondary}`}>
                        {order.symbol}
                      </span>
                    </div>
                    <div>
                      <span className={helperText}>Volume:</span>
                      <span className={`ml-1 ${textSecondary}`}>
                        {order.volume}
                      </span>
                    </div>
                    <div>
                      <span className={helperText}>Open:</span>
                      <span className={`ml-1 ${textSecondary}`}>
                        {formatCurrency(order.openPrice)}
                      </span>
                    </div>
                    <div>
                      <span className={helperText}>Close:</span>
                      <span className={`ml-1 ${textSecondary}`}>
                        {formatCurrency(order.currentPrice)}
                      </span>
                    </div>
                    <div>
                      <span className={helperText}>Profit:</span>
                      <span
                        className="ml-1 font-semibold"
                        style={{
                          color:
                            order.profit > 0 ? "#22c55e" : "#ef4444",
                        }}
                      >
                        {order.profit > 0 ? "+" : ""}
                        {formatCurrency(Math.abs(order.profit))}
                      </span>
                    </div>
                    <div>
                      <span className={helperText}>Fee:</span>
                      <span
                        className="ml-1 font-semibold"
                        style={{ color: "#ef4444" }}
                      >
                        -{formatCurrency(order.fee || 0)}
                      </span>
                    </div>
                    <div>
                      <span className={helperText}>Date:</span>
                      <span className={`ml-1 ${textSecondary}`}>
                        {formatDate(order.date)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
