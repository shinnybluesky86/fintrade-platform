import type React from "react";
import { useEffect, useState, useMemo } from "react";
import { useParams, Navigate } from "react-router-dom";
import { Search, ChevronDown } from "lucide-react";
import { useAdminHeader } from "@/components/admin/herocontext";
import axios from "axios";
import { marketConnector } from "@/services/marketConnector";
import { symbolsGroups } from "@/config/symbols";

type TimeFilter = "Today" | "Yesterday" | "This week" | "Last week" | "This Month" | "Last Month" | "All Time" | "By Date";

type OrderType = "Buy" | "Sell" | "All";

type OrderStatus = "open" | "closed";

type OpenOrder = {
  _id: string;
  id: string;
  orderId: string;
  name: string;
  symbol: string;
  orderType: "Buy" | "Sell";
  volume: number;
  openPrice: number;
  currentPrice: number;
  requiredMargin: number;
  contractSize?: number;
  stopLoss: number | null;
  takeProfit: number | null;
  profit: number;
  status: "Open" | "Pending" | "Closed";
  createdAt: string;
  accountId: string;
};

type ClosedOrder = {
  _id: string;
  id: string;
  orderId: string;
  name: string;
  symbol: string;
  orderType: "Buy" | "Sell";
  volume: number;
  openPrice: number;
  closePrice: number;
  closedType: "Closed" | "Cancelled";
  profit: number;
  openedAt: string;
  closedAt: string;
  accountId: string;
};

type Order = OpenOrder | ClosedOrder;

// Get Admin API base URL - dynamically detect dev vs production
const getAdminApiBase = () => {
  // Check for environment variable first
  if (import.meta.env.VITE_ADMIN_API_BASE) {
    return import.meta.env.VITE_ADMIN_API_BASE;
  }
  
  // Dynamically detect based on current hostname
  const isDevelopment = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  
  if (isDevelopment) {
    return "http://localhost:5002";
  }
  
  // Production - use the admin subdomain on the same domain
  const protocol = window.location.protocol;
  let hostname = window.location.hostname;
  // Remove www. prefix if present
  if (hostname.startsWith('www.')) {
    hostname = hostname.substring(4);
  }
  return `${protocol}//admin.${hostname}`;
};

const ADMIN_API_BASE = getAdminApiBase();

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

const Orders: React.FC = () => {
  const { status } = useParams<{ status: OrderStatus }>();
  const { setHero } = useAdminHeader();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [realtimePrices, setRealtimePrices] = useState<Record<string, number>>({});
  
  // Validate status parameter
  if (status && status !== "open" && status !== "closed") {
    return <Navigate to="/admin/manager-trading/orders/open" replace />;
  }

  const orderStatus = (status || "open") as OrderStatus;
  
  // Time filter state - default to "All Time" to show all orders
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("All Time");
  
  // Input states (for form inputs)
  const [inputFilters, setInputFilters] = useState({
    id: "",
    name: "",
    symbol: "",
    volume: "",
    orderType: "All" as OrderType,
  });

  // Applied filter states (used for actual filtering)
  const [appliedFilters, setAppliedFilters] = useState({
    id: "",
    name: "",
    symbol: "",
    volume: "",
    orderType: "All" as OrderType,
  });

  // Fetch orders from API
  const fetchOrders = async (showLoading = true) => {
    try {
      if (showLoading) {
        setLoading(true);
      }
      const token = localStorage.getItem("adminToken");
      
      if (!token) {
        console.error("No admin token found in localStorage");
        setOrders([]);
        if (showLoading) {
          setLoading(false);
        }
        return;
      }

      const apiUrl = `${ADMIN_API_BASE}/api/admin/orders`;
      console.log(`[Orders] Fetching ${orderStatus} orders from ${apiUrl}`);
      console.log(`[Orders] Admin API Base: ${ADMIN_API_BASE}`);
      console.log(`[Orders] Environment: ${import.meta.env.MODE}`);
      console.log(`[Orders] VITE_ADMIN_API_BASE: ${import.meta.env.VITE_ADMIN_API_BASE || 'not set'}`);
      
      const response = await axios.get(
        apiUrl,
        {
          params: {
            status: orderStatus,
          },
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      console.log(`Orders API response:`, {
        success: response.data.success,
        ordersCount: response.data.orders?.length || 0,
        total: response.data.total,
        message: response.data.message,
      });

      if (response.data.success) {
        const orders = response.data.orders || [];
        console.log(`Setting ${orders.length} ${orderStatus} orders`);
        setOrders(orders);
      } else {
        console.error("Failed to fetch orders:", response.data.message);
        setOrders([]);
      }
    } catch (error: any) {
      console.error("Error fetching orders:", {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        url: error.config?.url,
      });
      setOrders([]);
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  };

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
    if (orders.length === 0 || orderStatus !== "open") return;

    // Get unique categories from open orders
    // When orderStatus is "open", all orders should be OpenOrder type
    const openOrders = orders.filter((o): o is OpenOrder => {
      return orderStatus === "open" && (o as OpenOrder).status === "Open";
    });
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
  }, [orders, orderStatus]);

  // Initial fetch and auto-refresh for open orders
  useEffect(() => {
    // Initial load with loading indicator
    fetchOrders(true);

    // ✅ Auto-refresh open orders every 5 seconds to show real-time price updates
    // Don't show loading indicator for auto-refreshes
    if (orderStatus === "open") {
      const interval = setInterval(() => {
        fetchOrders(false); // Don't show loading on refresh
      }, 5000); // Refresh every 5 seconds

      return () => clearInterval(interval);
    }
  }, [orderStatus]);

  useEffect(() => {
    setHero({
      title: orderStatus === "open" ? "Open Orders" : "Closed Orders",
      subtitle: orderStatus === "open" 
        ? "Manage and monitor all open trading orders"
        : "View history of all closed trading orders",
    });
  }, [setHero, orderStatus]);

  // Time filter helper functions
  const getTimeRange = (filter: TimeFilter): { start: Date | null; end: Date | null } => {
    const now = new Date();
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);
    
    switch (filter) {
      case "Today": {
        const end = new Date(today);
        end.setHours(23, 59, 59, 999);
        return { start: today, end };
      }
      case "Yesterday": {
        const start = new Date(today);
        start.setDate(start.getDate() - 1);
        const end = new Date(start);
        end.setHours(23, 59, 59, 999);
        return { start, end };
      }
      case "This week": {
        const start = new Date(today);
        const day = start.getDay();
        const diff = start.getDate() - day + (day === 0 ? -6 : 1); // Monday
        start.setDate(diff);
        return { start, end: now };
      }
      case "Last week": {
        const start = new Date(today);
        const day = start.getDay();
        const diff = start.getDate() - day + (day === 0 ? -6 : 1) - 7; // Last Monday
        start.setDate(diff);
        const end = new Date(start);
        end.setDate(end.getDate() + 6);
        end.setHours(23, 59, 59, 999);
        return { start, end };
      }
      case "This Month": {
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        return { start, end: now };
      }
      case "Last Month": {
        const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
        return { start, end };
      }
      case "All Time":
        return { start: null, end: null };
      case "By Date":
        return { start: null, end: null }; // Will be handled by date picker
      default:
        return { start: null, end: null };
    }
  };

  // Enhance orders with real-time prices and recalculate profit (only for open orders)
  const enhancedOrders = useMemo(() => {
    if (orderStatus !== "open") {
      return orders;
    }

    return orders.map((order) => {
      if (orderStatus === "open") {
        const openOrder = order as OpenOrder;
        // Use real-time price if available, otherwise fall back to backend price
        const currentPrice = realtimePrices[openOrder.symbol] || openOrder.currentPrice || openOrder.openPrice;
        
        // Recalculate profit using real-time price
        const profit = calculateProfitLoss(
          openOrder.openPrice,
          currentPrice,
          openOrder.contractSize || 100000,
          openOrder.volume,
          openOrder.orderType
        );

        return {
          ...openOrder,
          currentPrice,
          profit,
        } as OpenOrder;
      }
      return order;
    });
  }, [orders, realtimePrices, orderStatus]);

  const filteredOrders = useMemo(() => {
    let filtered = [...enhancedOrders];

    // Time filter
    if (timeFilter !== "All Time" && timeFilter !== "By Date") {
      const { start, end } = getTimeRange(timeFilter);
      if (start && end) {
        filtered = filtered.filter((order) => {
          const orderDate = new Date(
            orderStatus === "open" 
              ? (order as OpenOrder).createdAt 
              : (order as ClosedOrder).closedAt
          );
          return orderDate >= start && orderDate <= end;
        });
      }
    }

    // ID filter
    if (appliedFilters.id) {
      filtered = filtered.filter(
        (order) =>
          order.id.toLowerCase().includes(appliedFilters.id.toLowerCase()) ||
          order.orderId.toLowerCase().includes(appliedFilters.id.toLowerCase())
      );
    }

    // Name filter
    if (appliedFilters.name) {
      filtered = filtered.filter((order) =>
        order.name.toLowerCase().includes(appliedFilters.name.toLowerCase())
      );
    }

    // Symbol filter
    if (appliedFilters.symbol) {
      filtered = filtered.filter((order) =>
        order.symbol.toLowerCase().includes(appliedFilters.symbol.toLowerCase())
      );
    }

    // Volume filter
    if (appliedFilters.volume) {
      const volume = Number.parseFloat(appliedFilters.volume);
      if (!isNaN(volume)) {
        filtered = filtered.filter((order) => order.volume === volume);
      }
    }

    // Order Type filter
    if (appliedFilters.orderType !== "All") {
      filtered = filtered.filter((order) => order.orderType === appliedFilters.orderType);
    }

    return filtered;
  }, [enhancedOrders, timeFilter, appliedFilters, orderStatus]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(value);
  };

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

  const timeFilters: TimeFilter[] = [
    "Today",
    "Yesterday",
    "This week",
    "Last week",
    "This Month",
    "Last Month",
    "All Time",
    "By Date",
  ];

  const handleSearch = () => {
    // Apply the input filters when search button is clicked
    setAppliedFilters({ ...inputFilters });
  };

  const isOpenOrder = (order: Order): order is OpenOrder => {
    return orderStatus === "open";
  };

  return (
    <div className="space-y-6">
      {/* Detailed Search and Filter Section */}
      <div className="bg-white rounded-lg shadow-sm p-4">
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              ID
            </label>
            <input
              type="text"
              placeholder="ID"
              value={inputFilters.id}
              onChange={(e) =>
                setInputFilters({ ...inputFilters, id: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Name
            </label>
            <input
              type="text"
              placeholder="Name"
              value={inputFilters.name}
              onChange={(e) =>
                setInputFilters({ ...inputFilters, name: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Symbol
            </label>
            <input
              type="text"
              placeholder="Symbol"
              value={inputFilters.symbol}
              onChange={(e) =>
                setInputFilters({ ...inputFilters, symbol: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Volume
            </label>
            <input
              type="text"
              placeholder="Volume"
              value={inputFilters.volume}
              onChange={(e) =>
                setInputFilters({ ...inputFilters, volume: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Order Type
            </label>
            <div className="relative">
              <select
                value={inputFilters.orderType}
                onChange={(e) =>
                  setInputFilters({
                    ...inputFilters,
                    orderType: e.target.value as OrderType,
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm appearance-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
              >
                <option value="All">Select One</option>
                <option value="Buy">Buy</option>
                <option value="Sell">Sell</option>
              </select>
              <ChevronDown className="absolute right-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>
          </div>
          <div className="flex items-end">
            <button
              onClick={handleSearch}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-md transition-colors"
            >
              <Search className="w-4 h-4" />
              <span>Search</span>
            </button>
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <p className="text-lg font-medium mb-2">No {orderStatus} orders found</p>
            <p className="text-sm text-gray-400">
              {timeFilter !== "All Time" 
                ? `Try changing the time filter to "All Time" to see all orders.`
                : "There are currently no orders with this status in the database."}
            </p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <p className="text-lg font-medium mb-2">No orders match the current filters</p>
            <p className="text-sm text-gray-400">
              Found {orders.length} {orderStatus} order{orders.length !== 1 ? 's' : ''}, but none match the selected filters.
              Try adjusting the time range or search filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-blue-600">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                    ID
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                    Order ID
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                    Name
                  </th>
                  {orderStatus === "open" ? (
                    <>
                      <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                        Date
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                        Symbol
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                        Order Type
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                        Volume
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                        Open Price
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                        Current Price
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                        Required Margin
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                        Stop Loss
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                        Take Profit
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                        Profit
                      </th>
                    </>
                  ) : (
                    <>
                      <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                        Open Date
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                        Closed Date
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                        Symbol
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                        Order Type
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                        Volume
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                        Open Price
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                        Closed Price
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                        Closed Type
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                        Profit
                      </th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredOrders.map((order) => (
                  <tr key={order._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                      {order.id}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                      {order.orderId}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                      {order.name}
                    </td>
                    {orderStatus === "open" && isOpenOrder(order) ? (
                      <>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                          {formatDate(order.createdAt)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                          {order.symbol}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-1 text-xs rounded-full ${
                              order.orderType === "Buy"
                                ? "bg-green-100 text-green-800"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {order.orderType}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                          {order.volume}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                          {order.openPrice ? order.openPrice.toFixed(5) : "-"}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                          {order.currentPrice ? order.currentPrice.toFixed(5) : "-"}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                          {formatCurrency(order.requiredMargin)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                          {order.stopLoss ? order.stopLoss.toFixed(5) : "-"}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                          {order.takeProfit ? order.takeProfit.toFixed(5) : "-"}
                        </td>
                        <td
                          className={`px-4 py-3 whitespace-nowrap text-sm font-medium ${
                            order.profit > 0 ? "text-green-600" : "text-red-600"
                          }`}
                        >
                          {formatCurrency(order.profit)}
                        </td>
                      </>
                    ) : orderStatus === "closed" ? (
                      <>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                          {formatDate((order as ClosedOrder).openedAt)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                          {formatDate((order as ClosedOrder).closedAt)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                          {order.symbol}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-1 text-xs rounded-full ${
                              order.orderType === "Buy"
                                ? "bg-green-100 text-green-800"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {order.orderType}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                          {order.volume}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                          {(order as ClosedOrder).openPrice ? (order as ClosedOrder).openPrice.toFixed(5) : "-"}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                          {(order as ClosedOrder).closePrice ? (order as ClosedOrder).closePrice.toFixed(5) : "-"}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-1 text-xs rounded-full ${
                              (order as ClosedOrder).closedType === "Closed"
                                ? "bg-blue-100 text-blue-800"
                                : "bg-gray-100 text-gray-800"
                            }`}
                          >
                            {(order as ClosedOrder).closedType}
                          </span>
                        </td>
                        <td
                          className={`px-4 py-3 whitespace-nowrap text-sm font-medium ${
                            order.profit > 0 ? "text-green-600" : "text-red-600"
                          }`}
                        >
                          {formatCurrency(order.profit)}
                        </td>
                      </>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Orders;

