import axios from "axios";
import { isIndexSymbol as isIndexSymbolFromConfig } from "../config/symbols";

/* ========== Utility Functions ========== */

/**
 * Check if an error is a canceled/aborted request
 * These are expected when requests are aborted (component unmount, navigation, etc.)
 */
export function isCanceledError(error: any): boolean {
  return (
    error?.name === 'AbortError' ||
    error?.name === 'CanceledError' ||
    error?.code === 'ERR_CANCELED' ||
    error?.message === 'canceled'
  );
}

/* ========== Configurable API base ========== */
const getApiUrl = () => {
  // Check for environment variable first
  if ((import.meta as any).env?.VITE_API_URL) {
    return (import.meta as any).env.VITE_API_URL;
  }
  
  // Determine if we're in development by checking the hostname
  const isDevelopment = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  
  if (isDevelopment) {
    return "http://localhost:5000/api";
  }
  
  // Production - use the deployed API based on current domain
  const protocol = window.location.protocol;
  const hostname = window.location.hostname;
  return `${protocol}//${hostname}/api`;
};

const API_URL = getApiUrl();

const api = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 60000, // 60 seconds timeout to accommodate large candle requests
});

// React Query optimized interceptors
api.interceptors.request.use((config) => {
  const token =
    localStorage.getItem("userToken") || localStorage.getItem("adminToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  
  // Add cache control for better React Query integration
  config.headers['Cache-Control'] = 'no-cache';
  config.headers['Pragma'] = 'no-cache';
  
  return config;
});

// Enhanced response interceptor for React Query compatibility
api.interceptors.response.use(
  (response) => {
    // Add metadata for React Query
    (response as typeof response & { meta: { timestamp: number; source: string } }).meta = {
      timestamp: Date.now(),
      source: 'api'
    };
    return response;
  },
  (error: unknown) => {
    const apiError = error as ApiError;
    
    // Enhanced error handling for React Query
    if (apiError.code === 'NETWORK_ERROR' || apiError.message?.includes('Network Error')) {
      apiError.isNetworkError = true;
    }
    
    if (apiError.code === 'ECONNABORTED' || apiError.message?.includes('timeout')) {
      apiError.isTimeoutError = true;
    }
    
    // Check if error is a canceled request (expected behavior)
    const isCanceled = isCanceledError(apiError);
    
    // Add retry metadata for React Query
    apiError.meta = {
      timestamp: Date.now(),
      source: 'api',
      retryable: !apiError.isNetworkError && !apiError.isTimeoutError && !isCanceled
    };
    
    // Only log non-canceled errors in development
    // Canceled errors are expected when requests are aborted (component unmount, navigation, etc.)
    if (import.meta.env.DEV && !isCanceled) {
      if (apiError.isNetworkError) {
        console.warn("Network error - API server may be unavailable");
      } else if (apiError.isTimeoutError) {
        console.warn("Request timeout - server may be slow");
      } else {
        console.error("API Error:", apiError.message);
      }
    }
    
    return Promise.reject(apiError);
  }
);

interface SignUpData {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  [key: string]: unknown;
}

export const authAPI = {
  userSignUp: async (data: SignUpData) =>
    (await api.post("/auth/user/register", data)).data,
  userSignIn: async (email: string, password: string) =>
    (await api.post("/auth/user/login", { email, password })).data,
  adminSignIn: async (email: string, password: string) =>
    (await api.post("/auth/admin/login", { email, password })).data,
};

/* ===== Order Types ===== */
export interface CreateOrderData {
  symbol: string;
  orderType: "Buy" | "Sell";
  volume: number;
  openPrice: number;
  currentPrice: number;
  requiredMargin: number;
  stopLoss?: number;
  takeProfit?: number;
}

export interface Order {
  _id: string;
  userId: string;
  orderId: string;
  name: string;
  date: string;
  symbol: string;
  orderType: "Buy" | "Sell";
  volume: number;
  openPrice: number;
  currentPrice: number;
  requiredMargin: number;
  contractSize?: number;
  leverage?: number;
  stopLoss?: number;
  takeProfit?: number;
  profit: number;
  fee?: number;
  status: "open" | "closed" | "pending";
  createdAt: string;
  updatedAt: string;
}

export const orderAPI = {
  createOrder: async (data: CreateOrderData) =>
    (await api.post("/orders/create", data)).data,
  getMyOrders: async (status?: "open" | "closed" | "pending", orderType?: "Buy" | "Sell") => {
    const params: any = {};
    if (status) params.status = status;
    if (orderType) params.orderType = orderType;
    return (await api.get("/orders/my", { params })).data;
  },
  getOrder: async (orderId: string) =>
    (await api.get(`/orders/${orderId}`)).data,
  closeOrder: async (orderId: string, closePrice?: number) =>
    (await api.patch(`/orders/${orderId}/close`, closePrice != null ? { closePrice } : {})).data,
};

export interface SymbolDetails {
  symbol: string;
  name: string;
  category: string;
  spread: number;
  leverage: number;
  minVolume: number;
  maxVolume: number;
  contractSize: number;
}

export const marketAPI = {
  getSymbolDetails: async (symbol: string): Promise<SymbolDetails> =>
    (await api.get(`/market/symbol/${encodeURIComponent(symbol)}`)).data,
};

// Export the api instance for use in hooks
export { api };

/* ===== Types ===== */
interface ApiError extends Error {
  code?: string;
  isNetworkError?: boolean;
  isTimeoutError?: boolean;
  meta?: {
    timestamp: number;
    source: string;
    retryable: boolean;
  };
  response?: {
    data?: unknown;
    status?: number;
  };
}
export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface SymbolPrice {
  symbol: string;
  price: number;
  timestamp: number;
  source: "candle" | "realtime";
}

export interface UnifiedMarketData {
  primarySymbol: string;
  candles: Candle[];
  currentPrice: number;
  priceList: SymbolPrice[];
  interval: string;
  lastUpdated: number;
}

export interface PriceUpdate {
  symbol: string;
  price: number;
  timestamp: number;
}

export type IntervalKey =
  | "1"
  | "5"
  | "30"
  | "60"
  | "120"
  | "240"
  | "D"
 ;

/* ===== helpers (internal) ===== */
function toEpochSec(t?: unknown): number {
  if (t == null) return Math.floor(Date.now() / 1000);

  if (typeof t === "number") {
    return t > 1e12 ? Math.floor(t / 1000) : Math.floor(t);
  }

  if (typeof t === "string") {
    const asNum = Number(t);
    if (!Number.isNaN(asNum)) {
      return asNum > 1e12 ? Math.floor(asNum / 1000) : Math.floor(asNum);
    }
    const parsed = Date.parse(t);
    if (!Number.isNaN(parsed)) return Math.floor(parsed / 1000);
  }

  return Math.floor(Date.now() / 1000);
}

/* ===== New Consistent Market Data API ===== */

/**
 * JSON API for initial data load
 */
export async function fetchMarketData(
  symbol: string,
  symbolsForPrices: string[] = [],
  interval: IntervalKey = "5",
): Promise<UnifiedMarketData> {
  const params = {
    symbol,
    symbols: symbolsForPrices.join(","),
    interval,
  };

  const { data } = await api.get("/market/data", { params });
  return data;
}

/**
 * Streaming API for real-time updates
 */
type MarketStreamHandlers = {
  onBootstrap?: (data: UnifiedMarketData) => void;
  onPriceUpdate?: (update: PriceUpdate) => void;
  onError?: (err: any) => void;
};

export function connectMarketStream(
  symbol: string,
  symbolsForPrices: string[] = [],
  interval: IntervalKey = "5",
  limit = 600,
  handlers: MarketStreamHandlers = {}
): () => void {
  const qs = new URLSearchParams({
    symbol,
    symbols: symbolsForPrices.join(","),
    interval,
    limit: String(limit),
    stream: "1",
  });

  // const url = `${API_URL}/market/data?${qs.toString()}`;
  
  // try {
  //   const es = new EventSource(url);

  //   let bootstrapData: UnifiedMarketData | null = null;
    
  //   es.onmessage = (ev) => {
  //     try {
  //       const msg = JSON.parse(ev.data);

  //       if (msg?.type === "bootstrap") {
  //         bootstrapData = msg.data;
  //         handlers.onBootstrap?.(msg.data);
  //       } else if (msg?.type === "prices") {
  //         // ULTRA PLAN: Prices sent separately - process immediately
  //         if (msg.data?.priceList && Array.isArray(msg.data.priceList)) {
  //           // Update bootstrap data if it exists
  //           if (bootstrapData) {
  //             bootstrapData.priceList = msg.data.priceList;
  //             handlers.onBootstrap?.(bootstrapData);
  //           } else {
  //             // Create new bootstrap data if it doesn't exist
  //             const newBootstrap: UnifiedMarketData = {
  //               primarySymbol: msg.data.symbol || "",
  //               candles: [],
  //               currentPrice: 0,
  //               priceList: msg.data.priceList,
  //               interval: "5",
  //               lastUpdated: Date.now(),
  //             };
  //             handlers.onBootstrap?.(newBootstrap);
  //           }
  //           if (import.meta.env.DEV) {
  //             console.log(`SSE: Received ${msg.data.priceList.length} prices`);
  //           }
  //         }
  //       } else if (msg?.type === "current_price") {
  //         // Current price update - merge with bootstrap data
  //         if (bootstrapData && msg.data?.price !== undefined) {
  //           bootstrapData.currentPrice = msg.data.price;
  //           handlers.onBootstrap?.(bootstrapData);
  //         }
  //       } else if (msg?.type === "candles") {
  //         // Candles sent separately - merge with bootstrap data
  //         if (bootstrapData && msg.data?.candles) {
  //           bootstrapData.candles = msg.data.candles;
  //           handlers.onBootstrap?.(bootstrapData);
  //         }
  //       } else if (msg?.type === "price_update") {
  //         // Live price updates from WebSocket
  //         const price = Number(msg.price);
  //         if (price > 0 && msg.symbol) {
  //           handlers.onPriceUpdate?.({
  //             symbol: msg.symbol,
  //             price: price,
  //             timestamp: toEpochSec(msg.timestamp || Date.now()),
  //           });
  //         }
  //       }
  //     } catch (e) {
  //       handlers.onError?.(e);
  //     }
  //   };

  //   es.onopen = () => {
  //     // Connection established
  //   };

  //   es.onerror = (e) => {
  //     // Don't close immediately - EventSource will auto-reconnect
  //     // Only handle if it's a real error (not just connection state change)
  //     if (es.readyState === EventSource.CLOSED) {
  //       if (import.meta.env.DEV) {
  //         console.error("SSE: EventSource connection closed");
  //       }
  //       handlers.onError?.(e);
  //       es.close();
  //     }
  //   };

  //   return () => {
  //     es.close();
  //   };
  // } catch (error) {
  //   if (import.meta.env.DEV) {
  //     console.warn("Failed to create EventSource");
  //   }
  //   handlers.onError?.(error);
    // NO FALLBACK - return empty cleanup function
  return () => {};
// }
}

/* ===== Simple helper kept for UI logic ===== */
export const isIndexSymbol = isIndexSymbolFromConfig;
