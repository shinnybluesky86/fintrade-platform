import type React from "react";
import { useState, useEffect, useMemo } from "react";
import { orderAPI, type Order } from "@/services/api";
import { marketConnector } from "@/services/marketConnector";
import { symbolsGroups } from "@/config/symbols";

type Tab = "open" | "pending" | "history";

type Props = {
  isDark?: boolean;
};

const CYAN = "#1CD4F2";

// Get category for a symbol
function getSymbolCategory(symbol: string): string {
  if (symbol.startsWith("I:")) return "Index";
  
  for (const group of symbolsGroups) {
    if (group.symbols.some((s) => s.name === symbol)) {
      return group.name;
    }
  }
  
  // Fallback: infer from symbol format
  if (symbol.includes("/")) return "Forex";
  if (symbol.includes("XAU") || symbol.includes("XAG") || symbol.includes("WTI") || symbol.includes("XBR")) return "Commodities";
  return "Forex"; // Default
}

// Calculate profit/loss for an order
function calculateProfitLoss(
  entryPrice: number,
  currentPrice: number,
  contractSize: number,
  volume: number,
  orderType: "Buy" | "Sell"
): number {
  if (orderType === "Buy") {
    return (currentPrice - entryPrice) * contractSize * volume;
  } else {
    // Sell
    return (entryPrice - currentPrice) * contractSize * volume;
  }
}

const OrdersTable: React.FC<Props> = ({ isDark }) => {
  const [activeTab, setActiveTab] = useState<Tab>("open");
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [realtimePrices, setRealtimePrices] = useState<Record<string, number>>({});

  // Resolve theme
  const dark =
    typeof isDark === "boolean"
      ? isDark
      : document.documentElement.classList.contains("dark");

  // Theme-aware tokens
  const PANEL_BG = dark ? "#0E1626" : "#FFFFFF";
  const INPUT_BG = dark ? "#0B1220" : "#F9FAFB";
  const BORDER = dark ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.10)";
  const HEADER_BG = dark ? "#0F192C" : "#F3F4F6";
  const TEXT_PRIMARY = dark ? "text-white/90" : "text-gray-800";
  const TEXT_SECONDARY = dark ? "text-white/85" : "text-gray-700";
  const TEXT_MUTED = dark ? "text-white/60" : "text-gray-500";
  const CHIP_INACTIVE_BG = dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
  const CHIP_INACTIVE_TEXT = dark ? "rgba(255,255,255,0.92)" : "#111827";
  const INPUT_TEXT = dark ? "#fff" : "#111827";

  // Subscribe to real-time prices from marketConnector (same source as chart)
  useEffect(() => {
    const unsubscribe = marketConnector.subscribeToPrices((prices) => {
      setRealtimePrices(prices);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // When orders change, ensure we're subscribed to categories that have open orders
  useEffect(() => {
    if (orders.length === 0) return;

    // Get unique categories from open orders
    const openOrders = orders.filter((o) => o.status === "open");
    if (openOrders.length === 0) return;

    const categories = new Set<string>();
    openOrders.forEach((order) => {
      const category = getSymbolCategory(order.symbol);
      categories.add(category);
    });

    // Subscribe to the first category found (marketConnector supports one category at a time)
    // If orders span multiple categories, we'll subscribe to the most common one
    // The WebSocket will provide prices for all symbols in that category
    const categoryArray = Array.from(categories);
    if (categoryArray.length > 0) {
      const primaryCategory = categoryArray[0];
      const firstSymbol = openOrders.find((o) => getSymbolCategory(o.symbol) === primaryCategory)?.symbol || openOrders[0].symbol;
      
      marketConnector.setActiveSymbol(firstSymbol, primaryCategory).catch(() => {
        // Ignore errors - connector will handle retries
      });
    }
  }, [orders]);

  // Fetch orders based on active tab
  useEffect(() => {
    const fetchOrders = async (showLoading = true) => {
      try {
        if (showLoading) {
          setLoading(true);
        }
        let status: "open" | "closed" | "pending" | undefined;
        
        if (activeTab === "open") {
          status = "open";
        } else if (activeTab === "pending") {
          status = "pending";
        } else if (activeTab === "history") {
          status = "closed";
        }

        const response = await orderAPI.getMyOrders(status);
        setOrders(response.orders || []);
      } catch (error) {
        console.error("Failed to fetch orders:", error);
        setOrders([]);
      } finally {
        if (showLoading) {
          setLoading(false);
        }
        setIsInitialLoad(false);
      }
    };

    // Show loading on initial load or when tab changes
    fetchOrders(true);
    
    // Refresh every 5 seconds without showing loading
    const interval = setInterval(() => fetchOrders(false), 5000);
    return () => clearInterval(interval);
  }, [activeTab]);

  // Enhance orders with real-time prices and recalculate profit
  const enhancedOrders = useMemo(() => {
    return orders.map((order) => {
      // For closed orders, use saved values from database (don't recalculate)
      if (order.status === "closed") {
        return {
          ...order,
          // Use saved currentPrice and profit from database
          currentPrice: order.currentPrice || order.openPrice,
          profit: order.profit || 0,
        };
      }
      
      // For open orders, use real-time price if available, otherwise fall back to backend price
      const currentPrice = realtimePrices[order.symbol] || order.currentPrice || order.openPrice;
      
      // Recalculate profit using real-time price for open orders only
      const profit = calculateProfitLoss(
        order.openPrice,
        currentPrice,
        order.contractSize || 100000,
        order.volume,
        order.orderType
      );

      return {
        ...order,
        currentPrice,
        profit,
      };
    });
  }, [orders, realtimePrices]);

  // Filter orders by search query
  const filteredOrders = useMemo(() => {
    if (!searchQuery.trim()) return enhancedOrders;
    const query = searchQuery.toLowerCase();
    return enhancedOrders.filter(
      (order) =>
        order.orderId.toLowerCase().includes(query) ||
        order.symbol.toLowerCase().includes(query) ||
        order.name.toLowerCase().includes(query)
    );
  }, [enhancedOrders, searchQuery]);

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

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  const handleCloseOrder = async (order: Order) => {
    try {
      // Use the latest currentPrice we are displaying
      await orderAPI.closeOrder(order.orderId, order.currentPrice);
      // Refresh orders after closing
      const status =
        activeTab === "open"
          ? "open"
          : activeTab === "pending"
            ? "pending"
            : "closed";
      const response = await orderAPI.getMyOrders(status);
      setOrders(response.orders || []);
    } catch (error) {
      console.error("Failed to close order:", error);
      alert("Failed to close order. Please try again.");
    }
  };

  const EmptyRow = ({ text }: { text: string }) => (
    <tr>
      <td
        colSpan={13}
        className={`py-10 text-center ${TEXT_MUTED}`}
        style={{ borderTop: `1px solid ${BORDER}` }}
      >
        {text}
      </td>
    </tr>
  );

  const renderTableContent = () => {
    if (loading) {
      return <EmptyRow text="Loading positions..." />;
    }

    if (filteredOrders.length === 0) {
      if (activeTab === "open") return <EmptyRow text="No open orders found" />;
      if (activeTab === "pending") return <EmptyRow text="No pending orders found" />;
      return <EmptyRow text="No trade history found" />;
    }

    return filteredOrders.map((order, index) => (
      <tr
        key={order._id}
        className="transition-colors"
        style={{
          borderTop: index > 0 ? `1px solid ${BORDER}` : "none",
          backgroundColor: dark ? "transparent" : "transparent",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = dark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = "transparent";
        }}
      >
        <Td border={BORDER} style={{ padding: "14px 16px" }}>{order.orderId}</Td>
        <Td border={BORDER} style={{ padding: "14px 16px" }}>{formatDate(order.date)}</Td>
        <Td border={BORDER} style={{ padding: "14px 16px", fontWeight: "500" }}>{order.symbol}</Td>
        <Td border={BORDER} style={{ padding: "14px 16px" }}>
          <span
            className="px-2.5 py-1 rounded text-xs font-semibold inline-block"
            style={{
              backgroundColor: order.orderType === "Buy" ? "rgba(34, 197, 94, 0.15)" : "rgba(239, 68, 68, 0.15)",
              color: order.orderType === "Buy" ? "#22c55e" : "#ef4444",
              border: `1px solid ${order.orderType === "Buy" ? "rgba(34, 197, 94, 0.3)" : "rgba(239, 68, 68, 0.3)"}`,
            }}
          >
            {order.orderType}
          </span>
        </Td>
        <Td border={BORDER} style={{ padding: "14px 16px" }}>{order.volume}</Td>
        <Td border={BORDER} style={{ padding: "14px 16px", fontFamily: "monospace" }}>{formatCurrency(order.openPrice)}</Td>
        <Td border={BORDER} style={{ padding: "14px 16px", fontFamily: "monospace" }}>{formatCurrency(order.currentPrice)}</Td>
        <Td border={BORDER} style={{ padding: "14px 16px", fontFamily: "monospace" }}>${formatCurrency(order.requiredMargin)}</Td>
        <Td border={BORDER} style={{ padding: "14px 16px", fontFamily: "monospace" }}>{order.stopLoss ? formatCurrency(order.stopLoss) : <span className={TEXT_MUTED}>-</span>}</Td>
        <Td border={BORDER} style={{ padding: "14px 16px", fontFamily: "monospace" }}>{order.takeProfit ? formatCurrency(order.takeProfit) : <span className={TEXT_MUTED}>-</span>}</Td>
        <Td
          border={BORDER}
          style={{
            padding: "14px 16px",
            color: order.profit > 0 ? "#22c55e" : "#ef4444",
            fontWeight: "600",
            fontFamily: "monospace",
          }}
        >
          ${formatCurrency(order.profit)}
        </Td>
        <Td border={BORDER} style={{ padding: "14px 16px" }}>
          <span
            className="px-2.5 py-1 rounded text-xs font-semibold inline-block"
            style={{
              backgroundColor:
                order.status === "open"
                  ? "rgba(34, 197, 94, 0.15)"
                  : order.status === "closed"
                    ? "rgba(107, 114, 128, 0.15)"
                    : "rgba(251, 191, 36, 0.15)",
              color:
                order.status === "open"
                  ? "#22c55e"
                  : order.status === "closed"
                    ? "#6b7280"
                    : "#fbbf24",
              border: `1px solid ${
                order.status === "open"
                  ? "rgba(34, 197, 94, 0.3)"
                  : order.status === "closed"
                    ? "rgba(107, 114, 128, 0.3)"
                    : "rgba(251, 191, 36, 0.3)"
              }`,
            }}
          >
            {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
          </span>
        </Td>
        <Td border={BORDER} style={{ padding: "14px 16px" }}>
          {order.status === "open" && (
            <button
              onClick={() => handleCloseOrder(order)}
              className="px-3 py-1.5 rounded text-xs font-semibold transition-all hover:scale-105 active:scale-95"
              style={{
                backgroundColor: "#ef4444",
                color: "#fff",
                boxShadow: "0 2px 4px rgba(239, 68, 68, 0.2)",
              }}
            >
              Close
            </button>
          )}
        </Td>
      </tr>
    ));
  };

  return (
    <div
      className="w-full rounded p-3"
      style={{ background: PANEL_BG, border: `1px solid ${BORDER}` }}
    >
      {/* Tabs + Search */}
      <div className="flex flex-wrap items-center gap-2 mb-3">
        {[
          { key: "open", label: "Open Orders" },
          { key: "pending", label: "Pending Orders" },
          { key: "history", label: "History" },
        ].map((t) => {
          const k = t.key as Tab;
          const active = activeTab === k;
          return (
            <button
              key={t.key}
              onClick={() => setActiveTab(k)}
              className="h-8 px-3 rounded-full text-xs font-semibold border"
              style={{
                background: active ? CYAN : CHIP_INACTIVE_BG,
                borderColor: BORDER,
                color: active ? "#06121C" : CHIP_INACTIVE_TEXT,
              }}
            >
              {t.label}
            </button>
          );
        })}

        <div className="ml-auto w-full sm:w-52">
          <input
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-8 rounded-md px-3 text-xs outline-none border"
            style={{
              background: INPUT_BG,
              borderColor: BORDER,
              color: INPUT_TEXT,
            }}
          />
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block max-h-[36rem] overflow-y-auto overflow-x-auto rounded-md">
        <table className="text-sm whitespace-nowrap w-full" style={{ borderCollapse: "separate", borderSpacing: 0 }}>
          <thead
            className="sticky top-0 z-10"
            style={{
              background: HEADER_BG,
              borderBottom: `2px solid ${BORDER}`,
            }}
          >
            <tr className={TEXT_PRIMARY}>
              <Th border={BORDER} style={{ minWidth: "90px", padding: "12px 16px" }}>Order ID</Th>
              <Th border={BORDER} style={{ minWidth: "140px", padding: "12px 16px" }}>Date</Th>
              <Th border={BORDER} style={{ minWidth: "90px", padding: "12px 16px" }}>Symbol</Th>
              <Th border={BORDER} style={{ minWidth: "70px", padding: "12px 16px" }}>Type</Th>
              <Th border={BORDER} style={{ minWidth: "80px", padding: "12px 16px" }}>Volume</Th>
              <Th border={BORDER} style={{ minWidth: "90px", padding: "12px 16px" }}>Open</Th>
              <Th border={BORDER} style={{ minWidth: "90px", padding: "12px 16px" }}>Current</Th>
              <Th border={BORDER} style={{ minWidth: "100px", padding: "12px 16px" }}>Req. Margin</Th>
              <Th border={BORDER} style={{ minWidth: "80px", padding: "12px 16px" }}>SL</Th>
              <Th border={BORDER} style={{ minWidth: "80px", padding: "12px 16px" }}>TP</Th>
              <Th border={BORDER} style={{ minWidth: "90px", padding: "12px 16px" }}>Profit</Th>
              <Th border={BORDER} style={{ minWidth: "80px", padding: "12px 16px" }}>Status</Th>
              <Th border={BORDER} style={{ minWidth: "80px", padding: "12px 16px" }}>Close</Th>
            </tr>
          </thead>

          <tbody className={TEXT_SECONDARY}>{renderTableContent()}</tbody>
        </table>
      </div>

      {/* Mobile Card View */}
      <div className="md:hidden space-y-3 max-h-[36rem] overflow-y-auto">
        {loading ? (
          <div className={`py-10 text-center ${TEXT_MUTED}`}>Loading positions...</div>
        ) : filteredOrders.length === 0 ? (
          <div className={`py-10 text-center ${TEXT_MUTED}`}>
            {activeTab === "open" && "No open orders found"}
            {activeTab === "pending" && "No pending orders found"}
            {activeTab === "history" && "No trade history found"}
          </div>
        ) : (
          filteredOrders.map((order) => (
            <div
              key={order._id}
              className="rounded-md p-3"
              style={{
                background: dark ? "#0B1220" : "#F9FAFB",
                border: `1px solid ${BORDER}`,
              }}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-semibold ${TEXT_PRIMARY}`}>
                    {order.orderId}
                  </span>
                  <span
                    className="px-2 py-0.5 rounded text-xs font-semibold"
                    style={{
                      backgroundColor: order.orderType === "Buy" ? "rgba(34, 197, 94, 0.2)" : "rgba(239, 68, 68, 0.2)",
                      color: order.orderType === "Buy" ? "#22c55e" : "#ef4444",
                    }}
                  >
                    {order.orderType}
                  </span>
                </div>
                <span
                  className="px-2 py-0.5 rounded text-xs font-semibold"
                  style={{
                    backgroundColor:
                      order.status === "open"
                        ? "rgba(34, 197, 94, 0.2)"
                        : order.status === "closed"
                          ? "rgba(107, 114, 128, 0.2)"
                          : "rgba(251, 191, 36, 0.2)",
                    color:
                      order.status === "open"
                        ? "#22c55e"
                        : order.status === "closed"
                          ? "#6b7280"
                          : "#fbbf24",
                  }}
                >
                  {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className={TEXT_MUTED}>Symbol:</span>
                  <span className={`ml-1 ${TEXT_SECONDARY}`}>{order.symbol}</span>
                </div>
                <div>
                  <span className={TEXT_MUTED}>Volume:</span>
                  <span className={`ml-1 ${TEXT_SECONDARY}`}>{order.volume}</span>
                </div>
                <div>
                  <span className={TEXT_MUTED}>Open:</span>
                  <span className={`ml-1 ${TEXT_SECONDARY}`}>{formatCurrency(order.openPrice)}</span>
                </div>
                <div>
                  <span className={TEXT_MUTED}>Current:</span>
                  <span className={`ml-1 ${TEXT_SECONDARY}`}>{formatCurrency(order.currentPrice)}</span>
                </div>
                <div>
                  <span className={TEXT_MUTED}>Margin:</span>
                  <span className={`ml-1 ${TEXT_SECONDARY}`}>${formatCurrency(order.requiredMargin)}</span>
                </div>
                <div>
                  <span className={TEXT_MUTED}>Profit:</span>
                  <span
                    className="ml-1 font-semibold"
                    style={{
                      color: order.profit > 0 ? "#22c55e" : "#ef4444",
                    }}
                  >
                    ${formatCurrency(order.profit)}
                  </span>
                </div>
                {order.stopLoss && (
                  <div>
                    <span className={TEXT_MUTED}>SL:</span>
                    <span className={`ml-1 ${TEXT_SECONDARY}`}>{formatCurrency(order.stopLoss)}</span>
                  </div>
                )}
                {order.takeProfit && (
                  <div>
                    <span className={TEXT_MUTED}>TP:</span>
                    <span className={`ml-1 ${TEXT_SECONDARY}`}>{formatCurrency(order.takeProfit)}</span>
                  </div>
                )}
                <div>
                  <span className={TEXT_MUTED}>Date:</span>
                  <span className={`ml-1 ${TEXT_SECONDARY}`}>{formatDate(order.date)}</span>
                </div>
              </div>

              {order.status === "open" && (
                <div className="mt-3 pt-3" style={{ borderTop: `1px solid ${BORDER}` }}>
                  <button
                    onClick={() => handleCloseOrder(order)}
                    className="w-full px-3 py-2 rounded text-xs font-semibold hover:opacity-80 transition-opacity"
                    style={{
                      backgroundColor: "#ef4444",
                      color: "#fff",
                    }}
                  >
                    Close Order
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

/* --- tiny helper for consistent header cells --- */
function Th({
  children,
  className = "",
  border,
  style,
}: {
  children: React.ReactNode;
  className?: string;
  border: string;
  style?: React.CSSProperties;
}) {
  return (
    <th
      className={`text-left font-semibold text-xs uppercase tracking-wider ${className}`}
      style={{ 
        borderRight: `1px solid ${border}`, 
        ...style,
        padding: style?.padding || "12px 16px",
      }}
    >
      {children}
    </th>
  );
}

function Td({
  children,
  className = "",
  border,
  style,
}: {
  children: React.ReactNode;
  className?: string;
  border: string;
  style?: React.CSSProperties;
}) {
  return (
    <td
      className={`${className}`}
      style={{ 
        borderRight: `1px solid ${border}`, 
        ...style,
        padding: style?.padding || "14px 16px",
      }}
    >
      {children}
    </td>
  );
}

export default OrdersTable;
