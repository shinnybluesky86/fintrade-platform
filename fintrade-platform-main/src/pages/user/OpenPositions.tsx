import type React from "react";
import { useState, useEffect, useMemo } from "react";
import { ArrowUpDown } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { orderAPI, type Order } from "@/services/api";
import { marketConnector } from "@/services/marketConnector";
import { symbolsGroups } from "@/config/symbols";

const ICON_BG_DARK = "#122032";
const ICON_BG_LIGHT = "#E5E7EB";
const CTA_CYAN = "#1CD4F2";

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

export default function OrderPositions() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [realtimePrices, setRealtimePrices] = useState<Record<string, number>>({});

  const isDark =
    typeof document !== "undefined"
      ? document.documentElement.classList.contains("dark")
      : true;

  const iconBg = isDark ? ICON_BG_DARK : ICON_BG_LIGHT;
  const headingTextClass = isDark ? "text-white/90" : "text-gray-800";
  const headingBorder = isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.12)";
  const titleClass = isDark ? "text-white" : "text-gray-900";
  const subtitleClass = isDark ? "text-white/70" : "text-gray-600";
  const panelBg = isDark ? "#0E1626" : "#FFFFFF";
  const border = isDark ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.10)";
  const headerBg = isDark ? "#0F192C" : "#F3F4F6";
  const textPrimary = isDark ? "text-white/90" : "text-gray-800";
  const textSecondary = isDark ? "text-white/85" : "text-gray-700";

  // Subscribe to real-time prices from marketConnector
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

  // Fetch open orders
  useEffect(() => {
    const fetchOrders = async (showLoading = true) => {
      try {
        if (showLoading) {
          setLoading(true);
        }
        const response = await orderAPI.getMyOrders("open");
        setOrders(response.orders || []);
      } catch (error) {
        console.error("Failed to fetch orders:", error);
        // On hard failure, only clear on initial load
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
    
    // Silent refresh every 5 seconds
    const interval = setInterval(() => fetchOrders(false), 5000);
    return () => clearInterval(interval);
  }, []);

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

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  const handleCloseOrder = async (order: Order) => {
    try {
      // Use the latest currentPrice we are displaying to the user
      await orderAPI.closeOrder(order.orderId, order.currentPrice);
      // Refresh orders after closing
      const response = await orderAPI.getMyOrders("open");
      setOrders(response.orders || []);
    } catch (error) {
      console.error("Failed to close order:", error);
      alert("Failed to close order. Please try again.");
    }
  };

  return (
    <div className="px-3 sm:px-4 md:px-6 py-6">
      {/* Top heading bar */}
      <div
        className="h-11 rounded-sm bg-transparent flex items-center px-4 mb-4"
        style={{ border: `2px solid ${headingBorder}` }}
      >
        <span className={`text-md ${headingTextClass}`}>Opened Positions</span>
      </div>

      {!loading && filteredOrders.length === 0 ? (
        /* Empty state */
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="text-center max-w-md mx-auto">
            <div
              className="w-14 h-14 rounded-full mx-auto flex items-center justify-center"
              style={{ backgroundColor: iconBg }}
            >
              <ArrowUpDown
                className={`w-5 h-5 ${isDark ? "text-cyan-400" : "text-cyan-600"}`}
              />
            </div>

            <h3 className={`mt-6 font-semibold ${titleClass}`}>
              You Don&apos;t Have Any Open Positions
            </h3>

            <p className={`mt-2 text-xs leading-relaxed ${subtitleClass}`}>
              Go to the Screen by Clicking the Buy or Sell
              <br />
              Button in the Markets Screen
            </p>

            <button
              onClick={() => navigate("/trade")}
              className="mt-4 h-8 px-4 rounded text-sm font-semibold"
              style={{ backgroundColor: CTA_CYAN, color: "#06121C" }}
            >
              Start Trading Now
            </button>
          </div>
        </div>
      ) : filteredOrders.length > 0 ? (
        /* Orders table */
        <div
          className="w-full rounded p-3"
          style={{ background: panelBg, border: `1px solid ${border}` }}
        >
          {/* Search */}
          <div className="mb-3">
            <input
              placeholder="Search by Order ID, Symbol, or Name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full sm:w-80 h-8 rounded-md px-3 text-xs outline-none border"
              style={{
                background: isDark ? "#0B1220" : "#F9FAFB",
                borderColor: border,
                color: isDark ? "#fff" : "#111827",
              }}
            />
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block max-h-[60vh] overflow-y-auto overflow-x-auto rounded-md">
            <table className="text-sm whitespace-nowrap w-full" style={{ borderCollapse: "separate", borderSpacing: 0 }}>
              <thead
                className="sticky top-0 z-10"
                style={{
                  background: headerBg,
                  borderBottom: `2px solid ${border}`,
                }}
              >
                <tr className={textPrimary}>
                  <Th border={border} style={{ minWidth: "90px", padding: "12px 16px" }}>Order ID</Th>
                  <Th border={border} style={{ minWidth: "140px", padding: "12px 16px" }}>Date</Th>
                  <Th border={border} style={{ minWidth: "90px", padding: "12px 16px" }}>Symbol</Th>
                  <Th border={border} style={{ minWidth: "70px", padding: "12px 16px" }}>Type</Th>
                  <Th border={border} style={{ minWidth: "80px", padding: "12px 16px" }}>Volume</Th>
                  <Th border={border} style={{ minWidth: "90px", padding: "12px 16px" }}>Open</Th>
                  <Th border={border} style={{ minWidth: "90px", padding: "12px 16px" }}>Current</Th>
                  <Th border={border} style={{ minWidth: "100px", padding: "12px 16px" }}>Req. Margin</Th>
                  <Th border={border} style={{ minWidth: "80px", padding: "12px 16px" }}>SL</Th>
                  <Th border={border} style={{ minWidth: "80px", padding: "12px 16px" }}>TP</Th>
                  <Th border={border} style={{ minWidth: "90px", padding: "12px 16px" }}>Profit</Th>
                  <Th border={border} style={{ minWidth: "80px", padding: "12px 16px" }}>Close</Th>
                </tr>
              </thead>
              <tbody className={textSecondary}>
                {filteredOrders.map((order, index) => (
                  <tr
                    key={order._id}
                    className="transition-colors"
                    style={{
                      borderTop: index > 0 ? `1px solid ${border}` : "none",
                      backgroundColor: "transparent",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = "transparent";
                    }}
                  >
                    <Td border={border} style={{ padding: "14px 16px" }}>{order.orderId}</Td>
                    <Td border={border} style={{ padding: "14px 16px" }}>{formatDate(order.date)}</Td>
                    <Td border={border} style={{ padding: "14px 16px", fontWeight: "500" }}>{order.symbol}</Td>
                    <Td border={border} style={{ padding: "14px 16px" }}>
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
                    <Td border={border} style={{ padding: "14px 16px" }}>{order.volume}</Td>
                    <Td border={border} style={{ padding: "14px 16px", fontFamily: "monospace" }}>{formatCurrency(order.openPrice)}</Td>
                    <Td border={border} style={{ padding: "14px 16px", fontFamily: "monospace" }}>{formatCurrency(order.currentPrice)}</Td>
                    <Td border={border} style={{ padding: "14px 16px", fontFamily: "monospace" }}>${formatCurrency(order.requiredMargin)}</Td>
                    <Td border={border} style={{ padding: "14px 16px", fontFamily: "monospace" }}>{order.stopLoss ? formatCurrency(order.stopLoss) : <span className={subtitleClass}>-</span>}</Td>
                    <Td border={border} style={{ padding: "14px 16px", fontFamily: "monospace" }}>{order.takeProfit ? formatCurrency(order.takeProfit) : <span className={subtitleClass}>-</span>}</Td>
                    <Td
                      border={border}
                      style={{
                        padding: "14px 16px",
                        color: order.profit > 0 ? "#22c55e" : "#ef4444",
                        fontWeight: "600",
                        fontFamily: "monospace",
                      }}
                    >
                      ${formatCurrency(order.profit)}
                    </Td>
                    <Td border={border} style={{ padding: "14px 16px" }}>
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
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="md:hidden space-y-3 max-h-[60vh] overflow-y-auto">
            {filteredOrders.map((order) => (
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
                        backgroundColor: order.orderType === "Buy" ? "rgba(34, 197, 94, 0.2)" : "rgba(239, 68, 68, 0.2)",
                        color: order.orderType === "Buy" ? "#22c55e" : "#ef4444",
                      }}
                    >
                      {order.orderType}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className={subtitleClass}>Symbol:</span>
                    <span className={`ml-1 ${textSecondary}`}>{order.symbol}</span>
                  </div>
                  <div>
                    <span className={subtitleClass}>Volume:</span>
                    <span className={`ml-1 ${textSecondary}`}>{order.volume}</span>
                  </div>
                  <div>
                    <span className={subtitleClass}>Open:</span>
                    <span className={`ml-1 ${textSecondary}`}>{formatCurrency(order.openPrice)}</span>
                  </div>
                  <div>
                    <span className={subtitleClass}>Current:</span>
                    <span className={`ml-1 ${textSecondary}`}>{formatCurrency(order.currentPrice)}</span>
                  </div>
                  <div>
                    <span className={subtitleClass}>Margin:</span>
                    <span className={`ml-1 ${textSecondary}`}>${formatCurrency(order.requiredMargin)}</span>
                  </div>
                  <div>
                    <span className={subtitleClass}>Profit:</span>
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
                      <span className={subtitleClass}>SL:</span>
                      <span className={`ml-1 ${textSecondary}`}>{formatCurrency(order.stopLoss)}</span>
                    </div>
                  )}
                  {order.takeProfit && (
                    <div>
                      <span className={subtitleClass}>TP:</span>
                      <span className={`ml-1 ${textSecondary}`}>{formatCurrency(order.takeProfit)}</span>
                    </div>
                  )}
                  <div>
                    <span className={subtitleClass}>Date:</span>
                    <span className={`ml-1 ${textSecondary}`}>{formatDate(order.date)}</span>
                  </div>
                </div>

                <div className="mt-3 pt-3" style={{ borderTop: `1px solid ${border}` }}>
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
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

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
