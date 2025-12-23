import { Router, type Request, type Response } from "express";
import axios from "axios";
import type WebSocket from "ws";
import { getCandles, getPrice, wsPool, fetchBatchPrices, getCachedPrice, setCachedPrice } from "../services/dataProxy";
import { toAllTickSymbol } from "../services/alltick.symbols";
import { CONFIG } from "../config/keys";
import { priceWebSocketService } from "../services/priceWebSocket";
import { alltickWebSocketService } from "../services/alltickWebSocket";
import { symbolsGroups } from "../config/symbols";

// Determine which WebSocket service to use
const USE_ALLTICK = process.env.USE_ALLTICK !== 'false';
import Symbol from "../models/Symbol.js";

// Type for candles (returned by fetchCandles - without cachedAt)
interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

const router = Router();

// API KEYS - ENABLED but NO CODE SHOULD USE THEM
const TWELVE_KEY = (process.env.TWELVE_KEY || "").trim();
const POLYGON_KEY = (process.env.POLYGON_KEY || "").trim();

// Cache handled by data proxy

// Market data APIs enabled (AllTick)

// ========== TYPES ==========

interface SymbolPrice {
  symbol: string;
  price: number;
  timestamp: number;
  source: "candle" | "realtime";
}

interface UnifiedMarketData {
  primarySymbol: string;
  candles: Candle[];
  currentPrice: number;
  priceList: SymbolPrice[];
  interval: string;
  lastUpdated: number;
}

// ========== CONFIG & UTILS ==========
const isIndex = (s: string) => s.startsWith("I:");

// Families to include for Index category
const INDEX_FAMILIES = [
  "Standard & Poor's",
  "S&P",
  "Societe Generale",
  "MSCI",
  "FTSE",
  "FTSE Russell",
  "Morningstar",
  "Cboe",
  "Cboe Global Indices",
  "Cboe Streaming Market Indices Cryptocurrency",
  "Nasdaq",
  "Dow Jones",
];

async function fetchPolygonIndexTickers(families: string[] = INDEX_FAMILIES, maxCount = 300): Promise<string[]> {
  // POLYGON/MASSIVE DISABLED - Return empty array
  console.warn(`⚠️ Polygon/Massive is disabled - cannot fetch index tickers`);
  return [];
  // DISABLED CODE BELOW:
  /*
  const out: string[] = [];
  if (!POLYGON_KEY) return out;
  let url = "https://api.massive.com/v3/reference/tickers";
  let cursor: string | null = null;

  try {
    while (out.length < maxCount) {
      const { data } = await axios.get(url, {
        params: {
          market: "indices",
          active: "true",
          order: "asc",
          limit: 100,
          sort: "ticker",
          apiKey: POLYGON_KEY,
          cursor: cursor || undefined,
        },
        timeout: 60000, // 60 seconds - no limits, server needs to be fast
      });

      const results: any[] = data?.results || [];
      results.forEach((r) => {
        const publisher = (r.publisher || r.source_feed || r.name || "").toString();
        const match = families.some((f) => publisher.includes(f));
        if (match && typeof r.ticker === "string" && r.ticker.startsWith("I:")) {
          out.push(r.ticker);
        }
      });

      if (out.length >= maxCount) break;
      const next = data?.next_url as string | undefined;
      if (!next) break;
      // Extract cursor from next_url
      const nextUrl = new URL(next);
      cursor = nextUrl.searchParams.get("cursor");
    }
  } catch (e) {
    console.warn("Failed to fetch Polygon index tickers:", e instanceof Error ? e.message : e);
  }

  // Ensure uniqueness and cap
  return Array.from(new Set(out)).slice(0, maxCount);
  */
}

// ========== SYMBOL MAPPING ==========
// Map our internal symbols to Twelve Data format
function translateSymbolToTwelveData(symbol: string): string {
  // If index, return as-is (will use Polygon/Massive)
  if (isIndex(symbol)) return symbol;

  // Commodity mapping - Twelve Data format
  // Twelve Data uses slash format for commodities (same as forex)
  const commodityMap: Record<string, string> = {
    "XAU/USD": "XAU/USD", // Gold - keep slash format
    "XAG/USD": "XAG/USD", // Silver - keep slash format
    "XBR/USD": "XBR/USD", // Brent Oil - keep slash format
    "WTI/USD": "WTI/USD", // WTI Oil - keep slash format
    "NG/USD": "NG/USD", // Natural Gas - keep slash format
    "XPT/USD": "XPT/USD", // Platinum - keep slash format
    "XG/USD": "XG/USD", // Copper - keep slash format
    // For futures contracts, use Twelve Data format if available
    // If not available, we'll need to skip these or use alternative sources
    "W_1": "W_1", // Wheat - try as-is first
    "KC1": "KC1", // Coffee - try as-is first
    "CT1": "CT1", // Cotton - try as-is first
    "SB1": "SB1", // Sugar - try as-is first
    "CORN": "CORN", // Corn - try as-is first
    "LMAHDS03": "LMAHDS03", // Lumber - try as-is first
  };

  // Check commodity map first
  if (commodityMap[symbol]) {
    return commodityMap[symbol];
  }

  // For Forex: Keep the slash format (EUR/USD → EUR/USD)
  // Twelve Data requires forex pairs with slashes
  if (symbol.includes("/") && symbol.match(/^[A-Z]{3}\/[A-Z]{3}$/)) {
    return symbol; // Keep forex pairs as-is (EUR/USD, GBP/USD, etc.)
  }

  // For Crypto: Twelve Data uses slash format for major cryptos (BTC/USD, ETH/USD)
  // Some cryptos might not be supported, but we'll try the slash format first
  // Extended crypto symbols that Twelve Data supports
  const supportedCryptos = [
    'BTC', 'ETH', 'LTC', 'XRP', 'BNB', 'SOL', 'ADA', 'DOGE', 'DOT', 'TRX',
    'AVAX', 'LINK', 'XLM', 'BCH', 'XMR', 'AAVE', 'NEAR', 'ICP', 'APT', 'UNI',
    'ALGO', 'ETC', 'USDC', 'WBTC', 'SUI', 'HBAR', 'SHIB', 'PEPE', 'WBT',
    'DYDX', 'RUNE', 'GALA', 'MANTA', 'DYM', 'ALTCOM', 'IMX', 'SAND', 'LDO',
    'TAO', 'CAKE', 'CHZ', 'ROSE', 'STORJ', 'EGLD', 'CKB', 'LUNAt', 'AXS',
    'BONK', 'CRV', 'EOS', 'DAI', 'LPT', 'CRO', 'TON', 'LEOu'
  ];

  if (symbol.includes('/')) {
    const parts = symbol.split('/');
    const baseCrypto = parts[0];
    const quote = parts[1] || 'USD';

    // Handle special cases
    // LEOu/USD -> LEO/USD (Twelve Data might use LEO instead of LEOu)
    if (baseCrypto === 'LEOu') {
      return 'LEO/USD';
    }

    // WBT/USDT -> WBT/USD (Twelve Data uses USD, not USDT)
    if (baseCrypto === 'WBT' && quote === 'USDT') {
      return 'WBT/USD';
    }

    // BONK/USDT -> BONK/USD
    if (baseCrypto === 'BONK' && quote === 'USDT') {
      return 'BONK/USD';
    }

    // LUNAt/USD -> LUNA/USD
    if (baseCrypto === 'LUNAt') {
      return 'LUNA/USD';
    }

    // ALTCOM/USD -> ALT/USD (might need adjustment)
    if (baseCrypto === 'ALTCOM') {
      return 'ALT/USD';
    }

    // If base crypto is in supported list, keep slash format
    if (baseCrypto && supportedCryptos.includes(baseCrypto)) {
      // Normalize quote currency to USD for consistency
      return `${baseCrypto}/USD`;
    }
  }

  // For other cryptos or unknown formats: Remove slashes (BTC/USD → BTCUSD)
  // This is a fallback - many altcoins may not be supported by Twelve Data
  if (symbol.includes("/")) {
    return symbol.replace(/\//g, "");
  }

  // For Stocks: Use as-is (TSLA, AAPL, etc. - Twelve Data accepts these directly)
  return symbol;
}

function tdInterval(i: string): string {
  const intervals: { [key: string]: string } = {
    "1": "1min",
    "5": "5min",
    "15": "15min",
    "30": "30min",
    "60": "1h",
    "120": "2h",
    "240": "4h",
    D: "1day",
    W: "1week",
    M: "1month",
  };
  return intervals[i] || "5min";
}

function polygonRangeParams(i: string) {
  const params: { [key: string]: any } = {
    "1": { multiplier: 1, timespan: "minute" as const, lookbackDays: 2 },
    "5": { multiplier: 5, timespan: "minute" as const, lookbackDays: 7 },
    "15": { multiplier: 15, timespan: "minute" as const, lookbackDays: 14 },
    "30": { multiplier: 30, timespan: "minute" as const, lookbackDays: 30 },
    "60": { multiplier: 1, timespan: "hour" as const, lookbackDays: 60 },
    "120": { multiplier: 2, timespan: "hour" as const, lookbackDays: 120 },
    "240": { multiplier: 4, timespan: "hour" as const, lookbackDays: 180 },
    W: { multiplier: 1, timespan: "week" as const, lookbackDays: 365 * 3 },
    M: { multiplier: 1, timespan: "month" as const, lookbackDays: 365 * 8 },
    D: { multiplier: 1, timespan: "day" as const, lookbackDays: 365 * 2 },
  };
  return params[i] || params["5"];
}

function toISO(daysAgo: number) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

// ========== CORE DATA FETCHING - SINGLE SOURCE ==========

/**
 * Fetch candles using DATA PROXY SERVICE (smart caching + rate limiting)
 */
async function fetchCandles(
  symbol: string,
  interval: string,
  limit: number
): Promise<Candle[]> {
  try {
    // Use data proxy service - handles caching and rate limiting
    const candles = await getCandles(symbol, interval, limit);
    return candles.map(c => ({
      time: c.time,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    }));
  } catch (error: any) {
    console.error(`❌ Failed to fetch candles for ${symbol}:`, error.message);
    return [];
  }
}

/**
 * Fetch current price using DATA PROXY SERVICE (smart caching + rate limiting)
 */
async function fetchCurrentPrice(symbol: string, useCache = true): Promise<number> {
  // Check local cache first to prevent duplicate API calls
  if (useCache) {
    const cached = getCachedPrice(symbol);
    if (cached !== null && cached > 0) {
      return cached;
    }
  }

  try {
    // Use data proxy service - handles caching and rate limiting
    const price = await getPrice(symbol);

    // Update local cache
    if (price > 0) {
      setCachedPrice(symbol, price);
    }

    return price;
  } catch (error: any) {
    // For index symbols, don't log errors (expected behavior)
    if (symbol.startsWith('I:')) {
      return 0; // Silently return 0 for indices
    }

    // Log error but don't throw - return 0 to allow partial results
    console.error(`❌ Failed to fetch price for ${symbol}:`, error.message);

    // If it's an API key error, log it prominently but still return 0
    if (error.message?.includes('AllTick API key') || error.message?.includes('ALLTICK_KEY')) {
      console.error(`❌ CRITICAL: ALLTICK_KEY is not configured! Prices will not work.`);
    }

    return 0;
  }
}

// ========== SHARED BATCH PRICE FETCHING ==========
/**
 * Fetch prices for multiple symbols using batch API
 * Shared function used by both /data and /prices endpoints
 */
async function fetchBatchPricesForSymbols(symbols: string[], category?: string): Promise<Record<string, number>> {
  if (symbols.length === 0) {
    return {};
  }

  // Determine batch size based on API
  // AllTick: 60 requests per minute (sequential processing)
  // Twelve Data: 100 symbols per batch
  const MAX_BATCH_SIZE = 100;

  const chunks: string[][] = [];
  for (let i = 0; i < symbols.length; i += MAX_BATCH_SIZE) {
    chunks.push(symbols.slice(i, i + MAX_BATCH_SIZE));
  }


  const batchPromises = chunks.map((chunk, index) =>
    fetchBatchPrices(chunk, category).catch((error) => {
      console.error(`❌ Error fetching batch ${index + 1}/${chunks.length}:`, error.message);
      return {};
    })
  );

  const batchResults = await Promise.all(batchPromises);
  const batchPrices: Record<string, number> = {};
  batchResults.forEach((result) => {
    Object.assign(batchPrices, result);
  });

  return batchPrices;
}

// ========== UNIFIED MARKET DATA - USING DATA PROXY ==========
async function getUnifiedMarketData(
  primarySymbol: string,
  priceSymbols: string[],
  interval: string,
  limit: number
): Promise<UnifiedMarketData> {
  // Use data proxy service for all data fetching (handles caching + rate limiting)

  // 1. Fetch candles for primary symbol - respect the requested limit from frontend
  // Only use 5000 for 5Y timeframe specifically (when limit is very large for historical data)
  // For normal timeframes (1D, 5D, etc.), use the exact limit requested
  const candleLimit = limit; // Only override for 5Y weekly data
  let primaryCandles: Candle[] = [];
  try {
    primaryCandles = await getCandles(primarySymbol, interval, candleLimit);
  } catch (error: any) {
    console.error(`❌ Failed to fetch candles for ${primarySymbol}:`, error.message);
    // Continue with empty candles array - don't crash
  }

  // 2. Get current price for primary symbol (handles weekend freezing)
  let currentPrice = 0;
  try {
    currentPrice = await fetchCurrentPrice(primarySymbol);
  } catch (error: any) {
    console.error(`❌ Failed to fetch current price for ${primarySymbol}:`, error.message);
    // Continue with price 0 - don't crash
  }

  // 3. Fetch prices for all symbols using shared batch function
  // This handles weekend freezing automatically
  let priceList: SymbolPrice[] = [];

  if (priceSymbols.length > 0) {
    try {
      // Try to determine category from primary symbol
      const { getSymbolMetadata } = await import("../config/symbols");
      const metadata = getSymbolMetadata(primarySymbol);
      const category = metadata.category;

      const batchPrices = await fetchBatchPricesForSymbols(priceSymbols, category);

      // Map results to SymbolPrice format
      const timestamp = Date.now();
      priceList = priceSymbols.map((symbol) => {
        const price = batchPrices[symbol] || 0;
        return {
          symbol,
          price,
          timestamp,
          source: price > 0 ? "realtime" as const : "candle" as const,
        };
      });
    } catch (error: any) {
      console.error(`❌ Failed to fetch batch prices:`, error.message);
      // Return price 0 for all symbols on error - don't crash
      const timestamp = Date.now();
      priceList = priceSymbols.map((symbol) => ({
        symbol,
        price: 0,
        timestamp,
        source: "candle" as const,
      }));
    }
  }

  return {
    primarySymbol,
    candles: primaryCandles,
    currentPrice,
    priceList,
    interval,
    lastUpdated: Date.now(),
  };
}

// ========== ENDPOINTS ==========

/**
 * GET /api/market/symbols
 * Returns a list of all available trading symbols with pagination and filtering
 */
router.get("/symbols", async (req: Request, res: Response) => {
  const page = Number.parseInt(req.query.page as string) || 1;
  const limit = Number.parseInt(req.query.limit as string) || 100;
  const skip = (page - 1) * limit;
  const category = req.query.category as string || undefined;
  const enabled = req.query.enabled !== 'false'; // Default to true if not specified

  try {
    const query: any = {};
    if (category) query.category = category;
    if (enabled !== undefined) query.enabled = enabled;

    const [symbols, total] = await Promise.all([
      Symbol.find(query)
        .select('symbol name category spread enabled minVolume maxVolume leverage contractSize')
        .sort({ category: 1, symbol: 1 })
        .skip(skip)
        .limit(limit),
      Symbol.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: symbols,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error: any) {
    console.error('Error fetching symbols from DB, falling back to static config:', error.message);
    
    // Fallback to static symbols
    let allSymbols: any[] = [];
    symbolsGroups.forEach((group: any) => {
      if (!category || group.name === category) {
        group.symbols.forEach((s: any) => {
          allSymbols.push({
            symbol: s.name,
            name: s.displayName,
            category: group.name,
            spread: 0.0001, // Default spread
            enabled: true
          });
        });
      }
    });

    // Pagination for static list
    const total = allSymbols.length;
    const paginatedSymbols = allSymbols.slice(skip, skip + limit);

    res.json({
      success: true,
      data: paginatedSymbols,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  }
});

/**
 * GET /api/market/data
 * Main endpoint for market data - SINGLE SOURCE (Twelve Data or Polygon)
 */
router.get("/data", async (req: Request, res: Response) => {
  const symbol = String(req.query.symbol || "").trim();
  const symbols = String(req.query.symbols || "").trim();
  const interval = String(req.query.interval || "5");
  // const limit = Number(req.query.limit || 600); // No limit cap
  let limit = 0;
  switch (interval) {
    case "1":
      limit = 1440; // 1 minute for 1 day
      break;
    case "5":
      limit = 1440; // Keep current or use 5 min
      break;
    case "30":
      limit = 1440;
      break;
    case "60":
      limit = 2160;
      break;
    case "120":
      limit = 2160;
      break;
    case "240":
      limit = 2160;
      break;
    case "D":
      limit = 1825; // Daily for longer timeframes
      break;
    default:
      limit = 1440;
  }

  if (!symbol) {
    return res.status(400).json({
      error: "Symbol parameter is required",
    });
  }

  let symbolList = symbols ? symbols.split(",").map((s) => s.trim()) : [];
  // AUTO indices list: fetch from Polygon reference if requested
  if (!symbolList.length && (req.query.auto === "indices" || symbols === "AUTO_INDICES")) {
    const indices = await fetchPolygonIndexTickers();
    symbolList = indices;
    // Set primary symbol if not provided
    if (!symbol && indices.length) {
      (req as any).query.symbol = indices[0];
    }
  }

  // No limit on symbols - processes all symbols in parallel

  // ========== STREAMING MODE (WebSocket) ==========
  // if (stream) {
  //   res.setHeader("Content-Type", "text/event-stream");
  //   res.setHeader("Cache-Control", "no-cache, no-transform");
  //   res.setHeader("Connection", "keep-alive");
  //   res.setHeader("Access-Control-Allow-Origin", "*");
  //   (res as any).flushHeaders?.();

  //   const send = (obj: any) => {
  //     try {
  //       res.write(`data: ${JSON.stringify(obj)}\n\n`);
  //     } catch (error) {
  //       // Connection closed, ignore
  //     }
  //   };

  //   try {
  //     // Send initial bootstrap IMMEDIATELY (don't wait for ANY data)
  //     // This prevents timeout errors - all data will be sent separately
  //     const initialBootstrap = {
  //       primarySymbol: symbol,
  //       candles: [], // Empty initially - will be sent separately
  //       currentPrice: 0, // Will be updated when fetched
  //       priceList: [], // Empty initially - will be sent separately
  //       interval,
  //       lastUpdated: Date.now(),
  //     };

  //     // Send bootstrap immediately (within milliseconds)
  //     send({ type: "bootstrap", data: initialBootstrap });
  //     console.log(`📊 Initial bootstrap sent for ${symbol} (empty - data loading...)`);

  //     // ULTRA PLAN: Fetch prices in background using shared batch function (non-blocking, with timeout)
  //     Promise.race([
  //       (async () => {
  //         if (symbolList.length === 0) {
  //           return [];
  //         }

  //         // Use shared batch price fetching function
  //         const batchPrices = await fetchBatchPricesForSymbols(symbolList);

  //         // Map results to SymbolPrice format
  //         const timestamp = Date.now();
  //         const priceList: SymbolPrice[] = symbolList.map((sym) => {
  //           const price = batchPrices[sym] || 0;
  //           return {
  //             symbol: sym,
  //             price,
  //             timestamp,
  //             source: price > 0 ? "realtime" as const : "candle" as const,
  //           };
  //         });

  //         return priceList;
  //       })(),
  //       new Promise((_, reject) => setTimeout(() => reject(new Error('Price fetch timeout')), 30000)) // ULTRA PLAN: 30s timeout
  //     ]).then((priceList) => {
  //       // Send price update
  //       const validPrices = (priceList as SymbolPrice[]).filter(p => p.price > 0);
  //       send({ type: "prices", data: { priceList, symbol } });
  //       console.log(`📊 Prices sent for ${symbol}: ${validPrices.length}/${(priceList as SymbolPrice[]).length} valid prices`);
  //     }).catch((error) => {
  //       console.error(`❌ Failed to fetch prices for ${symbol}:`, error.message);
  //       // Send empty prices on error
  //       send({ type: "prices", data: { priceList: [], symbol } });
  //     });

  //     // Get primary symbol price separately
  //     Promise.race([
  //       fetchCurrentPrice(symbol),
  //       new Promise((_, reject) => setTimeout(() => reject(new Error('Price timeout')), 10000))
  //     ]).then((currentPrice) => {
  //       send({ type: "current_price", data: { symbol, price: currentPrice } });
  //     }).catch(() => {
  //       // Ignore errors - price will be 0
  //     });

  //     // Fetch candles in background (non-blocking, with timeout)
  //     Promise.race([
  //       getUnifiedMarketData(symbol, symbolList, interval, limit),
  //       new Promise<UnifiedMarketData>((_, reject) => setTimeout(() => reject(new Error('Candles timeout')), 60000)) // 60s timeout
  //     ]).then((marketData: UnifiedMarketData) => {
  //       console.log(`📊 Full data for ${symbol}: ${marketData.priceList.length} prices, ${marketData.candles.length} candles`);
  //       // Send candles update
  //       send({ type: "candles", data: { candles: marketData.candles, symbol: marketData.primarySymbol } });
  //     }).catch((error) => {
  //       console.error(`❌ Failed to fetch candles for ${symbol}:`, error.message);
  //       // Send empty candles on error
  //       send({ type: "candles", data: { candles: [], symbol } });
  //     });

  //     // ULTRA PLAN: Use data proxy WebSocket pool for live updates - subscribe to ALL symbols
  //     const streamSend = send;
  //     const streamSymbolList = symbolList.length > 0 ? symbolList : [symbol];
  //     const streamId = `market_stream_${Date.now()}_${Math.random()}`;

  //     // ULTRA PLAN: Subscribe to WebSocket updates via data proxy for ALL symbols
  //     // This will broadcast live prices to all clients (FinTrade + external projects)
  //     wsPool.addSubscriber(streamId, streamSend, streamSymbolList);
  //     console.log(`✅ ULTRA PLAN: Subscribed to live WebSocket updates for ${streamSymbolList.length} symbols`);

  //     // OLD DISABLED CODE BELOW:
  //     /*
  //     if (tdSymbols.length) {
  //       tdConnection = wsConnectionPool.getTwelveDataConnection(tdSymbols);
  //       if (tdConnection) {
  //         tdConnection.subscribers.add(streamId);
  //         tdConnection.sendCallbacks.set(streamId, streamSend);
  //         if (!(tdConnection.ws as any)._hasMessageHandler) {
  //           (tdConnection.ws as any)._hasMessageHandler = true;
  //           tdConnection.ws.on("message", (buf: any) => {
  //             // ... WebSocket message handling code ...
  //           });
  //         }
  //       }
  //     }
  //     */

  //     // ALL API CALLS REMOVED - No WebSocket connections for indices
  //     const idxSymbols = symbolList.filter(isIndex);
  //     console.log(`⚠️ API calls removed - WebSocket connections disabled`);
  //     // polyConnection = null; // DISABLED - Polygon WebSocket not used

  //     // DISABLED CODE BELOW:
  //     /*
  //     if (idxSymbols.length) {
  //       polyConnection = wsConnectionPool.getPolygonConnection(idxSymbols);
  //       if (!polyConnection) {
  //         console.error(`❌ Failed to get Massive WebSocket connection for indices`);
  //       } else {
  //         console.log(`✅ Massive WebSocket connection obtained for indices`);
  //       }
  //       if (polyConnection) {
  //         polyConnection.subscribers.add(streamId);
  //         // Store this stream's send function for instant WebSocket updates
  //         polyConnection.sendCallbacks.set(streamId, streamSend);

  //         if (!(polyConnection.ws as any)._hasMessageHandler) {
  //           (polyConnection.ws as any)._hasMessageHandler = true;
  //           console.log(`📡 Setting up Massive WebSocket message handler`);
  //           polyConnection.ws.on("message", (buf: any) => {
  //             try {
  //               const arr = JSON.parse(Buffer.from(buf).toString());

  //               // Handle single message or array
  //               const messages = Array.isArray(arr) ? arr : [arr];

  //               messages.forEach((msg: any) => {
  //                 // Check for connection/status messages first (according to Massive.com format)
  //                 if (msg.ev === "status") {
  //                   if (msg.status === "connected") {
  //                     console.log(`✅ Massive WebSocket status: ${msg.message || 'Connected'}`);
  //                   } else if (msg.status === "auth_success") {
  //                     console.log(`✅ Massive WebSocket authenticated successfully: ${msg.message || 'authenticated'}`);
  //                     if (polyConnection) {
  //                       (polyConnection as any).authCompleted = true;

  //                       // Subscribe immediately after auth
  //                       if (!(polyConnection as any).subscriptionSent) {
  //                         // Massive indices use "A.*" format for aggregates-per-second
  //                         const params = Array.from(polyConnection.subscribedSymbols).map((t) => `A.${t}`).join(",");
  //                         console.log(`📡 Massive subscribing to indices (aggregates-per-second): ${params}`);
  //                         console.log(`📡 Subscribed symbols list:`, Array.from(polyConnection.subscribedSymbols));
  //                         polyConnection.ws.send(JSON.stringify({ action: "subscribe", params }));
  //                         (polyConnection as any).subscriptionSent = true;
  //                       }
  //                     }
  //                   } else if (msg.status === "auth_failed") {
  //                     console.error(`❌ Massive WebSocket authentication failed: ${msg.message || 'Invalid API key'}`);
  //                   }
  //                   return; // Don't process status messages as price updates
  //                 }
  //               });

  //               // Process price updates (only if authenticated)
  //               if (!polyConnection) {
  //                 return;
  //               }

  //               // Skip if not authenticated yet (wait for auth_success status message)
  //               const authCompleted = (polyConnection as any).authCompleted;
  //               if (!authCompleted) {
  //                 return; // Wait for authentication to complete
  //               }

  //           if (Array.isArray(arr)) {
  //             arr.forEach((m: any) => {
  //               // Skip status/auth messages (they're handled above)
  //               if (m.ev === "status") {
  //                 return;
  //               }

  //               // Handle Massive index aggregates (ev === "A" for aggregates-per-second)
  //               // According to Massive docs: https://massive.com/docs/websocket/indices/aggregates-per-second
  //               // Response format: { ev: "A", sym: "I:SPX", op: 3985.67, o: 3985.67, c: 3985.67, h: 3985.67, l: 3985.67, s: timestamp, e: timestamp }
  //               if (m.ev === "A") {
  //                     polyConnection!.lastActivity = Date.now();
  //                     if (!(wsConnectionPool as any).polyLog || Date.now() - (wsConnectionPool as any).polyLog > 10000) {
  //                       console.log(`📨 Massive aggregate ${m.sym}: c=${m.c}, o=${m.o}, h=${m.h}, l=${m.l}`);
  //                       (wsConnectionPool as any).polyLog = Date.now();
  //                     }

  //                     // Massive sends ticker as m.sym (e.g., "I:SPX")
  //                     // Match against subscribed symbols (also "I:SPX")
  //                     let internalSymbol = m.sym;
  //                     if (m.sym && polyConnection!.subscribedSymbols.has(m.sym)) {
  //                       internalSymbol = m.sym;
  //                     } else {
  //                       // Try to find matching symbol (handle variations)
  //                       const matched = Array.from(polyConnection!.subscribedSymbols).find(
  //                         (s) => s === m.sym || s.replace("I:", "") === m.sym?.replace("I:", "")
  //                       );
  //                       if (matched) {
  //                         internalSymbol = matched;
  //                       }
  //                     }

  //                     // Extract price from aggregate event
  //                     // Use close price (c) for aggregates - this is the current index value
  //                     const price = Number(m.c);

  //                     if (price > 0 && !isNaN(price) && internalSymbol) {
  //                       // Update cache
  //                       priceCache.set(internalSymbol, {
  //                         price: price,
  //                         timestamp: Date.now(),
  //                       });

  //                       // INSTANTLY broadcast to ALL active streams
  //                       const priceUpdate = {
  //                   type: "price_update",
  //                         symbol: internalSymbol,
  //                         price: price,
  //                         timestamp: Date.now(),
  //                       };

  //                       polyConnection!.sendCallbacks.forEach((sendFunc) => {
  //                         sendFunc(priceUpdate);
  //                       });
  //                     }
  //               }
  //             });
  //           }
  //             } catch (e) {
  //               console.error("Massive WebSocket message parse error:", e);
  //             }
  //           });
  //         }
  //         // Liveness watchdog: re-subscribe if no activity for 20s
  //         if (!(polyConnection as any)._watchdog) {
  //           (polyConnection as any)._watchdog = setInterval(() => {
  //             const now = Date.now();
  //             if (polyConnection && polyConnection.ws.readyState === WebSocket.OPEN) {
  //               if (now - polyConnection.lastActivity > 20000) {
  //                 const params = Array.from(polyConnection.subscribedSymbols).map((t) => `A.${t}`).join(",");
  //                 console.warn("⚠️ Massive WS idle >20s, re-subscribing (aggregates):", params);
  //                 try {
  //                   polyConnection.ws.send(JSON.stringify({ action: "subscribe", params }));
  //                 } catch (e) {
  //                   console.error(`❌ Failed to re-subscribe after idle:`, e);
  //                 }
  //                 polyConnection.lastActivity = now;
  //               }
  //             }
  //           }, 10000);
  //         }
  //       }
  //     }
  //     */

  //     // Keep-alive heartbeat
  //     const hb = setInterval(() => {
  //       try {
  //         res.write(":hb\n\n");
  //       } catch (error) {
  //         // Connection closed
  //         clearInterval(hb);
  //       }
  //     }, 15000);

  //     // Cleanup on disconnect
  //     req.on("close", () => {
  //       clearInterval(hb);
  //       // Remove subscriber from WebSocket pool
  //       wsPool.removeSubscriber(streamId);
  //       console.log(`🔌 Removed subscriber ${streamId} from WebSocket pool`);
  //     });
  //   } catch (error: any) {
  //     send({ type: "error", message: "Failed to initialize market data" });
  //   }

  //   return;
  // }

  // ========== JSON MODE (single request) ==========
  try {
    const marketData = await getUnifiedMarketData(symbol, symbolList, interval, limit);

    // Always return data, even if some symbols failed
    return res.json(marketData);
  } catch (error: any) {
    console.error("❌ [ERROR] Market data error:", error.message);
    console.error("❌ [ERROR] Full error:", error);
    if (error.stack) {
      console.error("❌ [ERROR] Stack trace:", error.stack);
    }

    // Provide more helpful error messages
    let errorMessage = error.message || "Failed to fetch market data";
    if (errorMessage.includes("TWELVE_KEY")) {
      errorMessage = "TWELVE_KEY environment variable is missing. Please set it in your .env file.";
    } else if (errorMessage.includes("POLYGON_KEY") || errorMessage.includes("Massive")) {
      errorMessage = "POLYGON_KEY (Massive API key) environment variable is missing. Please set it in your .env file.";
    } else if (errorMessage.includes("timeout")) {
      errorMessage = "Request timed out. Too many symbols requested. Please reduce the number of symbols.";
    }

    // Return error response - don't let it crash
    return res.status(500).json({
      error: "Failed to fetch market data",
      details: errorMessage,
      symbol: symbol,
      symbolCount: symbolList.length,
      timestamp: Date.now(),
    });
  }
});

/**
 * GET /api/market/indices
 * Returns a curated list of Polygon index tickers for the requested families
 * Families covered: S&P, Societe Generale, MSCI, FTSE Russell, Morningstar,
 * Cboe (CGI/CCCY), Nasdaq, Dow Jones
 */
router.get("/indices", async (_req: Request, res: Response) => {
  try {
    // POLYGON/MASSIVE DISABLED - Return empty array
    console.warn(`⚠️ Polygon/Massive is disabled - cannot fetch indices list`);
    res.json([]);
    return;
    // DISABLED CODE BELOW:
    /*
    const url = "https://api.massive.com/v3/reference/tickers";
    const { data } = await axios.get(url, {
      params: {
        market: "indices",
        active: "true",
        limit: 1000,
        apiKey: POLYGON_KEY,
      },
      timeout: 60000, // 60 seconds - no limits, server needs to be fast
    });

    const families = [
      "Standard & Poor's",
      "S&P",
      "Societe Generale",
      "MSCI",
      "FTSE",
      "FTSE Russell",
      "Morningstar",
      "Cboe",
      "Cboe Global Indices",
      "Cboe Streaming Market Indices Cryptocurrency",
      "Nasdaq",
      "Dow Jones",
    ];

    const items = (data?.results || [])
      .filter((r: any) => {
        const publisher = (r.publisher || r.name || "").toString();
        return families.some((fam) => publisher.includes(fam));
      })
      .map((r: any) => ({
        symbol: r.ticker, // Expect I:-prefixed, e.g., I:SPX
        name: r.name,
        publisher: r.publisher,
        locale: r.locale,
        market: r.market,
      }));

    return res.json({ status: "ok", count: items.length, data: items });
    */
  } catch (e: any) {
    return res.status(500).json({ status: "error", message: e.message || "Failed to fetch indices" });
  }
});

// ========== PRICE CACHE FOR REAL-TIME UPDATES ==========
// Note: Using the main priceCache defined at top of file (line 18)
// This section kept for reference but cache is managed globally

// ========== WEBSOCKET CONNECTION POOLING ==========
// Shared WebSocket connections to respect 3-connection limit
interface WebSocketConnection {
  ws: WebSocket;
  subscribers: Set<string>; // Track which SSE streams are using this connection
  subscribedSymbols: Set<string>; // Track which symbols are subscribed
  lastActivity: number;
  sendCallbacks: Map<string, (update: { type: string; symbol: string; price: number; timestamp: number }) => void>; // Store send functions for each stream
}

const wsConnectionPool = {
  twelveData: null as WebSocketConnection | null,
  polygon: null as WebSocketConnection | null,

  // Get or create shared Twelve Data connection
  getTwelveDataConnection(symbols: string[]): WebSocketConnection | null {
    // ALL API CALLS REMOVED - WebSocket disabled
    console.warn("⚠️ Twelve Data WebSocket is disabled - API calls removed");
    return null;
  },

  // Get or create shared Massive connection for indices
  getPolygonConnection(symbols: string[]): WebSocketConnection | null {
    // POLYGON/MASSIVE DISABLED - Return null
    console.warn(`⚠️ Polygon/Massive is disabled - cannot create WebSocket connection`);
    return null;
  },
};

// Removed duplicate getCachedPrice function - using the synchronous one defined at top of file (line 21)

/**
 * GET /api/market/test-price/:symbol
 * Test endpoint to verify data proxy is working
 */
router.get("/test-price/:symbol", async (req: Request, res: Response) => {
  const symbol = req.params.symbol;
  if (!symbol) {
    return res.status(400).json({ error: "Symbol parameter is required" });
  }
  try {
    const price = await fetchCurrentPrice(symbol);
    res.json({
      symbol,
      price,
      success: price > 0,
      message: price > 0 ? "Price fetched successfully" : "Failed to fetch price (check logs)",
    });
  } catch (error: any) {
    res.status(500).json({
      symbol,
      error: error.message,
      success: false,
    });
  }
});

/**
 * GET /api/market/test-all-symbols
 * Diagnostic endpoint to test all symbols and identify failures
 */
router.get("/test-all-symbols", async (_req: Request, res: Response) => {
  try {
    // Import symbols from config (relative path from backend/src/routes to src/config)
    const symbolsModule = await import("../../../src/config/symbols");
    const allSymbols = symbolsModule.allSymbols || [];

    const results: Array<{ symbol: string; price: number; success: boolean; error?: string }> = [];
    const testSymbols = allSymbols.slice(0, 50); // Test first 50 to avoid timeout


    for (const symbol of testSymbols) {
      try {
        const price = await fetchCurrentPrice(symbol);
        results.push({
          symbol,
          price,
          success: price > 0,
          error: price > 0 ? undefined : "Price is zero",
        });
      } catch (error: any) {
        results.push({
          symbol,
          price: 0,
          success: false,
          error: error.message || "Unknown error",
        });
      }

      // Small delay to avoid overwhelming
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    const successCount = results.filter(r => r.success).length;
    const failCount = results.length - successCount;

    res.json({
      total: results.length,
      successful: successCount,
      failed: failCount,
      results,
      summary: {
        successRate: `${((successCount / results.length) * 100).toFixed(1)}%`,
        failedSymbols: results.filter(r => !r.success).map(r => r.symbol),
      },
    });
  } catch (error: any) {
    res.status(500).json({
      error: error.message,
      success: false,
    });
  }
});

/**
 * GET /api/market/prices
 * Price-only endpoint - uses shared batch fetching function
 * Fetches symbols from static configuration (NO DATABASE)
 * Query params: category (optional) - filter by category (Forex, Crypto, Commodities, Index, Stocks)
 * Returns simplified format: { prices: { symbol: { price } }, errors?, summary }
 * 
 * NOTE: Chart data still uses MongoDB for historical candles via /api/market/data endpoint
 */
router.get("/prices", async (req: Request, res: Response) => {
  try {
    // Get category from query parameter (optional)
    const categoryParam = String(req.query.category || "").trim();
    const symbolsParam = String(req.query.symbols || "").trim();

    // Import static symbol configuration
    const { getSymbolsForCategory, getSymbolsMetadataForCategory, getSymbolMetadata } = await import("../config/symbols");

    // Get symbols from static configuration (NO DATABASE QUERY)
    const symbolList = symbolsParam
      ? symbolsParam.split(",").map((s) => s.trim()).filter(Boolean)
      : categoryParam
        ? getSymbolsForCategory(categoryParam)
        : getSymbolsForCategory("Forex"); // Default to Forex if no category
    const allowedSymbols = symbolList.filter(s => !!toAllTickSymbol(s));
    const finalSymbols = allowedSymbols.length > 0 ? allowedSymbols : [];

    // Get symbol metadata from static configuration
    const symbolMetadata = symbolsParam
      ? finalSymbols.reduce((acc, s) => {
          acc[s] = getSymbolMetadata(s);
          return acc;
        }, {} as Record<string, { name: string; category: string; spread: number }>)
      : (categoryParam
          ? getSymbolsMetadataForCategory(categoryParam)
          : getSymbolsMetadataForCategory("Forex"));

    // Automatically subscribe requested symbols to WebSocket for real-time updates
    // We do this BEFORE fetching the batch prices via HTTP to ensure the stream starts immediately
    // This optimization prevents the 5-second HTTP delay from blocking the WebSocket stream
    try {
      if (USE_ALLTICK) {
        alltickWebSocketService.subscribeSymbols(finalSymbols, categoryParam || 'Forex');
      } else {
        priceWebSocketService.subscribeSymbols(finalSymbols);
      }
    } catch (wsError) {
      // Don't fail the request if WebSocket subscription fails
      console.warn('⚠️ Failed to auto-subscribe symbols to WebSocket:', wsError);
    }

    // If no symbols found, return empty prices object
    if (finalSymbols.length === 0) {
      return res.json({
        prices: {},
        symbols: {},
        summary: {
          total: 0,
          successful: 0,
          failed: 0,
          elapsedMs: 0,
          successRate: "0%"
        }
      });
    }

    const startTime = Date.now();

    let batchPrices: Record<string, number> = {};
    if (finalSymbols.length === 1) {
      const symbol = finalSymbols[0];
      if (symbol) {
        try {
          const price = await getPrice(symbol);
          batchPrices[symbol] = price;
        } catch (error: any) {
          console.error(`❌ Error fetching price for ${symbol}:`, error.message);
          // Leave batchPrices empty for this symbol - will be handled in processing below
        }
      }
    } else {
      const categoryForFetch = categoryParam || undefined;
      batchPrices = await fetchBatchPricesForSymbols(finalSymbols, categoryForFetch);
    }

    const prices: Record<string, { price: number }> = {};
    const errors: Record<string, string> = {};

    // Process batch results (always include all symbols; use 0 when not available)
    finalSymbols.forEach((symbol) => {
      const price = batchPrices[symbol] || 0;
      prices[symbol] = { price };
      if (price <= 0 && !symbol.startsWith('I:')) {
        errors[symbol] = 'Price not available';
      }
    });

    // WebSocket subscription moved to top of route for optimization

    const elapsed = Date.now() - startTime;
    const successCount = Object.keys(prices).filter((s) => (prices[s]?.price ?? 0) > 0).length;
    const failCount = Math.max(0, finalSymbols.length - successCount);

    // Calculate number of batches (120 symbols per batch)
    const batchCount = Math.ceil(finalSymbols.length / 120);

    if (failCount > 0 && failCount <= 20) {
      console.warn(`⚠️ Failed symbols:`, Object.keys(errors).join(', '));
    }

    // Return results (partial is OK - allows failures for unsupported symbols like indices)
    // Include symbol metadata from database
    const response = {
      prices,
      symbols: symbolMetadata,
      errors: Object.keys(errors).length > 0 ? errors : undefined,
      summary: {
        total: finalSymbols.length,
        successful: successCount,
        failed: failCount,
        elapsedMs: elapsed,
        successRate: finalSymbols.length > 0 ? `${(successCount / finalSymbols.length * 100).toFixed(1)}%` : "0%",
        batches: batchCount > 1 ? batchCount : undefined
      }
    };

    return res.json(response);
  } catch (error: any) {
    console.error("❌ Error in /api/market/prices:", error);

    // Check for API key error
    if (error.message?.includes('TWELVE_KEY') || error.message?.includes('API key')) {
      return res.status(500).json({
        error: "API key not configured",
        message: "TWELVE_KEY environment variable is missing. Please set it in your .env file.",
        details: error.message,
      });
    }

    return res.status(500).json({
      error: "Failed to fetch prices",
      details: error.message,
    });
  }
});

/**
 * GET /api/market/symbol/:symbol
 * Get symbol details from database (leverage, spread, minVolume, maxVolume, etc.)
 */
router.get("/symbol/:symbol", async (req: Request, res: Response) => {
  try {
    // Decode the symbol parameter to handle URL-encoded symbols like "EUR%2FUSD" -> "EUR/USD"
    const symbolParam = req.params.symbol;
    if (!symbolParam) {
      return res.status(400).json({
        error: "Symbol parameter is required",
      });
    }
    const symbol = decodeURIComponent(symbolParam);

    const symbolDoc = await Symbol.findOne({ symbol, enabled: true })
      .select("symbol name category spread leverage minVolume maxVolume contractSize")
      .lean();

    if (!symbolDoc) {
      return res.status(404).json({
        error: "Symbol not found",
        message: `Symbol ${symbol} not found or disabled`,
      });
    }

    return res.json({
      symbol: symbolDoc.symbol,
      name: symbolDoc.name,
      category: symbolDoc.category,
      spread: symbolDoc.spread,
      leverage: symbolDoc.leverage,
      minVolume: symbolDoc.minVolume,
      maxVolume: symbolDoc.maxVolume,
      contractSize: symbolDoc.contractSize,
    });
  } catch (error: any) {
    console.error("❌ Error fetching symbol details:", error);
    return res.status(500).json({
      error: "Failed to fetch symbol details",
      details: error.message,
    });
  }
});

/**
 * GET /api/market/fast-prices
 * Fast price endpoint - TWELVE DATA ONLY (or Polygon for indices)
 */
router.get("/fast-prices", async (req: Request, res: Response) => {
  const symbols = String(req.query.symbols || "").trim();

  if (!symbols) {
    return res.status(400).json({ error: "Symbols parameter is required" });
  }

  const symbolList = symbols.split(",").map((s) => s.trim());

  try {
    const promises = symbolList.map(async (symbol) => {
      const price = await getCachedPrice(symbol);
      return { symbol, price };
    });

    const results = await Promise.allSettled(promises);
    const prices: Record<string, number> = {};

    results.forEach((result) => {
      if (result.status === "fulfilled" && result.value.price !== null && result.value.price > 0) {
        prices[result.value.symbol] = result.value.price;
      }
      // Skip symbols with price 0 or null (fetch failed)
    });

    return res.json({
      prices,
      timestamp: Date.now(),
      source: symbolList.length > 0 && symbolList[0] && isIndex(symbolList[0]) ? "polygon" : "twelve_data",
      symbols: symbolList,
      successful: Object.keys(prices).length,
      failed: symbolList.length - Object.keys(prices).length,
    });
  } catch (error: any) {
    return res.status(500).json({
      error: "Failed to fetch fast prices",
      details: error.message,
    });
  }
});

/**
 * GET /api/market/live-prices
 * Real-time price stream - TWELVE DATA ONLY (or Polygon for indices)
 */
router.get("/live-prices", async (req: Request, res: Response) => {
  const symbols = String(req.query.symbols || "").trim();

  if (!symbols) {
    return res.status(400).json({ error: "Symbols parameter is required" });
  }

  const symbolList = symbols.split(",").map((s) => s.trim());

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Access-Control-Allow-Origin", "*");
  (res as any).flushHeaders?.();

  const send = (obj: any) => res.write(`data: ${JSON.stringify(obj)}\n\n`);

  try {
    // API CALLS DISABLED - Only use cached prices
    const initialPrices: Record<string, number> = {};
    symbolList.forEach((symbol) => {
      const cachedPrice = getCachedPrice(symbol);
      if (cachedPrice !== null && cachedPrice > 0) {
        initialPrices[symbol] = cachedPrice;
      }
    });

    send({
      type: "initial",
      data: {
        prices: initialPrices,
        timestamp: Date.now(),
      },
    });

    // ALL API CALLS DISABLED - No real-time updates
    const updateInterval = null; // DISABLED - No polling
    console.warn("⚠️ Real-time price updates disabled - API calls not allowed");

    // DISABLED CODE BELOW:
    /*
    const updateInterval = setInterval(async () => {
      const prices: Record<string, number> = {};
      
      // Fetch fresh prices for all symbols (bypass cache)
      const pricePromises = symbolList.map(async (symbol) => {
        try {
          // Force fresh fetch, bypass cache for instant updates
          const price = await fetchCurrentPrice(symbol);
          return { symbol, price: price > 0 ? price : 0 };
        } catch (error) {
          // If fresh fetch fails, try cached as fallback
          const cachedPrice = await getCachedPrice(symbol);
          return { symbol, price: cachedPrice > 0 ? cachedPrice : 0 };
        }
      });

      const results = await Promise.allSettled(pricePromises);
      results.forEach((result) => {
        if (result.status === "fulfilled" && result.value.price > 0) {
          prices[result.value.symbol] = result.value.price;
          // Update cache with fresh price immediately
          priceCache.set(result.value.symbol, {
            price: result.value.price,
            timestamp: Date.now(),
          });
        }
      });

      // Only send if we have at least one price
      if (Object.keys(prices).length > 0) {
      send({ 
        type: "update", 
        data: { 
          prices, 
            timestamp: Date.now(),
          },
      });
        } 
    }, 500); // Update every 500ms for instant price changes

    req.on("close", () => {
      if (updateInterval) clearInterval(updateInterval);
    });
    */
  } catch (error: any) {
    send({ type: "error", message: "Failed to initialize live prices" });
  }
});

/**
 * GET /api/market/flag/:code
 * 
 * Fetch flag image from FlagCDN and proxy it
 * This avoids CORS issues and allows caching
 */
router.get("/flag/:code", async (req: Request, res: Response) => {
  const code = String(req.params.code || "").trim().toLowerCase();

  if (!code) {
    return res.status(400).json({
      error: "Flag code parameter is required",
      example: "/api/market/flag/gb"
    });
  }

  try {
    // FlagCDN URL
    const flagUrl = `https://flagcdn.com/w40/${code}.svg`;


    // Fetch the flag image directly from FlagCDN
    const imageResponse = await axios.get(flagUrl, {
      responseType: 'arraybuffer',
      timeout: 5000,
      headers: {
        'Accept': 'image/*',
        'User-Agent': 'Mozilla/5.0'
      },
      validateStatus: (status) => status < 500 // Accept 404 but not 500+
    });

    if (imageResponse.status === 404) {
      console.warn(`[Flag] Flag not found for code: ${code}`);
      return res.status(404).json({
        error: "Flag not found",
        code
      });
    }

    // Determine content type
    let contentType = 'image/svg+xml';
    if (imageResponse.headers['content-type']) {
      contentType = imageResponse.headers['content-type'];
    }

    // Set appropriate headers and send the image
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=604800'); // Cache for 7 days (flags rarely change)
    res.setHeader('Access-Control-Allow-Origin', '*'); // Allow CORS
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin'); // Allow embedding from any origin

    return res.send(Buffer.from(imageResponse.data));

  } catch (error: any) {
    // If it's a 404, return 404
    if (error.response?.status === 404) {
      console.warn(`[Flag] FlagCDN returned 404 for code: ${code}`);
      return res.status(404).json({
        error: "Flag not found",
        code
      });
    }

    console.error(`[Flag] Fetch error for ${code}:`, error.message);
    return res.status(500).json({
      error: "Failed to fetch flag",
      code,
      details: error.message
    });
  }
});

/**
 * GET /api/market/cryptologo/:coinName/:symbol
 * 
 * Fetch crypto logo from CryptoLogos CDN and proxy it
 * This avoids CORS issues and allows caching
 */
router.get("/cryptologo/:coinName/:symbol", async (req: Request, res: Response) => {
  const coinName = String(req.params.coinName || "").trim().toLowerCase();
  const symbol = String(req.params.symbol || "").trim().toLowerCase();

  if (!coinName || !symbol) {
    return res.status(400).json({
      error: "Coin name and symbol parameters are required",
      example: "/api/market/cryptologo/bitcoin/btc"
    });
  }

  try {
    // CryptoLogos CDN URL
    const logoUrl = `https://cryptologos.cc/logos/${coinName}-${symbol}-logo.svg`;


    // Fetch the logo image directly from CryptoLogos CDN
    const imageResponse = await axios.get(logoUrl, {
      responseType: 'arraybuffer',
      timeout: 5000,
      headers: {
        'Accept': 'image/*',
        'User-Agent': 'Mozilla/5.0'
      },
      validateStatus: (status) => status < 500 // Accept 404 but not 500+
    });

    if (imageResponse.status === 404) {
      console.warn(`[CryptoLogo] Logo not found for ${coinName}-${symbol}`);
      return res.status(404).json({
        error: "Logo not found",
        coinName,
        symbol
      });
    }

    // Determine content type
    let contentType = 'image/svg+xml';
    if (imageResponse.headers['content-type']) {
      contentType = imageResponse.headers['content-type'];
    }

    // Set appropriate headers and send the image
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=604800'); // Cache for 7 days
    res.setHeader('Access-Control-Allow-Origin', '*'); // Allow CORS
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin'); // Allow embedding from any origin

    return res.send(Buffer.from(imageResponse.data));

  } catch (error: any) {
    // If it's a 404, return 404
    if (error.response?.status === 404) {
      console.warn(`[CryptoLogo] CryptoLogos CDN returned 404 for ${coinName}-${symbol}`);
      return res.status(404).json({
        error: "Logo not found",
        coinName,
        symbol
      });
    }

    console.error(`[CryptoLogo] Fetch error for ${coinName}-${symbol}:`, error.message);
    return res.status(500).json({
      error: "Failed to fetch logo",
      coinName,
      symbol,
      details: error.message
    });
  }
});

/**
 * GET /api/market/charts/:symbol
 * ULTRA PLAN: Fetch chart data for all intervals (1min, 5min, 15min, 1h, 1day, 1month, 1year)
 * Returns candlestick data for all intervals in parallel
 */
router.get("/charts/:symbol", async (req: Request, res: Response) => {
  const symbol = String(req.params.symbol || "").trim();
  const intervals = String(req.query.intervals || "1min,5min,15min,1h,1day,1month,1year").trim();
  const limit = Number(req.query.limit || 1000);

  if (!symbol) {
    return res.status(400).json({ error: "Symbol parameter is required" });
  }

  const intervalList = intervals.split(",").map((i) => i.trim()).filter(Boolean);
  const validIntervals = ['1min', '5min', '15min', '30min', '1h', '2h', '4h', '1day', '1week', '1month', '1year'];
  const filteredIntervals = intervalList.filter(i => validIntervals.includes(i));

  if (filteredIntervals.length === 0) {
    return res.status(400).json({ error: "At least one valid interval is required", validIntervals });
  }

  try {
    const startTime = Date.now();

    // Map interval names to internal format
    const intervalMap: Record<string, string> = {
      '1min': '1',
      '5min': '5',
      '15min': '15',
      '30min': '30',
      '1h': '60',
      '2h': '120',
      '4h': '240',
      '1day': 'D',
      '1week': 'W',
      '1month': 'M',
      '1year': 'M', // Use monthly for year (12 months = 1 year)
    };

    // ULTRA PLAN: Fetch all intervals in parallel
    const chartPromises = filteredIntervals.map(async (interval) => {
      try {
        const internalInterval = intervalMap[interval] || interval;
        const candles = await fetchCandles(symbol, internalInterval, limit);
        return {
          interval,
          candles,
          success: candles.length > 0,
          error: candles.length > 0 ? undefined : 'No candles returned'
        };
      } catch (error: any) {
        const errorMsg = error.message || 'Unknown error';
        console.error(`❌ Failed to fetch ${interval} candles for ${symbol}:`, errorMsg);
        return {
          interval,
          candles: [],
          success: false,
          error: errorMsg
        };
      }
    });

    // Execute all interval requests in parallel
    const results = await Promise.allSettled(chartPromises);

    const charts: Record<string, Candle[]> = {};
    const errors: Record<string, string> = {};

    results.forEach((result) => {
      if (result.status === "fulfilled") {
        const { interval, candles, success, error } = result.value;
        if (success && candles.length > 0) {
          charts[interval] = candles;
        } else {
          errors[interval] = error || 'Failed to fetch';
        }
      }
    });

    const elapsed = Date.now() - startTime;
    const successCount = Object.keys(charts).length;


    return res.json({
      symbol,
      charts,
      errors: Object.keys(errors).length > 0 ? errors : undefined,
      summary: {
        total: filteredIntervals.length,
        successful: successCount,
        failed: filteredIntervals.length - successCount,
        elapsedMs: elapsed,
        intervals: Object.keys(charts)
      }
    });
  } catch (error: any) {
    console.error(`❌ Error fetching charts for ${symbol}:`, error);
    return res.status(500).json({
      error: "Failed to fetch chart data",
      symbol,
      details: error.message,
    });
  }
});

/**
 * GET /api/market/all-charts
 * ULTRA PLAN: Fetch chart data for ALL symbols and ALL intervals in parallel
 * WARNING: This will make 141 symbols × 7 intervals = 987 API calls at once!
 */
router.get("/all-charts", async (req: Request, res: Response) => {
  try {
    // Import all symbols
    const symbolsModule = await import("../../../src/config/symbols");
    const allSymbols = symbolsModule.allSymbols || [];

    const intervals = String(req.query.intervals || "1min,5min,15min,1h,1day,1month,1year").trim();
    const limit = Number(req.query.limit || 1000);

    const intervalList = intervals.split(",").map((i) => i.trim()).filter(Boolean);
    const validIntervals = ['1min', '5min', '15min', '30min', '1h', '2h', '4h', '1day', '1week', '1month', '1year'];
    const filteredIntervals = intervalList.filter(i => validIntervals.includes(i));

    if (filteredIntervals.length === 0) {
      return res.status(400).json({ error: "At least one valid interval is required", validIntervals });
    }

    const startTime = Date.now();

    const intervalMap: Record<string, string> = {
      '1min': '1', '5min': '5', '15min': '15', '30min': '30',
      '1h': '60', '2h': '120', '4h': '240',
      '1day': 'D', '1week': 'W', '1month': 'M', '1year': 'M',
    };

    // ULTRA PLAN: Fetch ALL symbols × ALL intervals in parallel
    const allPromises = allSymbols.flatMap(symbol =>
      filteredIntervals.map(async (interval) => {
        try {
          const internalInterval = intervalMap[interval] || interval;
          const candles = await fetchCandles(symbol, internalInterval, limit);
          return { symbol, interval, candles, success: candles.length > 0 };
        } catch (error: any) {
          return { symbol, interval, candles: [], success: false, error: error.message };
        }
      })
    );

    const results = await Promise.allSettled(allPromises);

    const charts: Record<string, Record<string, Candle[]>> = {};
    let successCount = 0;

    results.forEach((result) => {
      if (result.status === "fulfilled") {
        const { symbol, interval, candles, success } = result.value;
        if (success && candles.length > 0) {
          if (!charts[symbol]) charts[symbol] = {};
          charts[symbol][interval] = candles;
          successCount++;
        }
      }
    });

    const elapsed = Date.now() - startTime;
    const totalRequests = allSymbols.length * filteredIntervals.length;


    return res.json({
      charts,
      summary: {
        symbols: allSymbols.length,
        intervals: filteredIntervals.length,
        totalRequests,
        successful: successCount,
        failed: totalRequests - successCount,
        elapsedMs: elapsed,
        successRate: `${(successCount / totalRequests * 100).toFixed(1)}%`
      }
    });
  } catch (error: any) {
    console.error(`❌ Error fetching all charts:`, error);
    return res.status(500).json({
      error: "Failed to fetch all charts",
      details: error.message,
    });
  }
});

/**
 * GET /api/market/logo/:symbol
 * 
 * Fetch logo from Twelve Data API
 * Proxies the request to keep API key secure
 */
router.get("/logo/:symbol", async (req: Request, res: Response) => {
  const symbol = String(req.params.symbol || "").trim();

  if (!symbol) {
    return res.status(400).json({
      error: "Symbol parameter is required",
      example: "/api/market/logo/AAPL"
    });
  }

  // Check if API key is configured
  if (!CONFIG.twelveKey || CONFIG.twelveKey.trim() === '') {
    console.error(`❌ [Logo] TWELVE_KEY is not configured - cannot fetch logo for ${symbol}`);
    return res.status(500).json({
      error: "API key not configured",
      message: "TWELVE_KEY environment variable is missing. Please set it in your .env file.",
    });
  }

  try {
    // Twelve Data logo endpoint
    const logoUrl = `https://api.twelvedata.com/logo`;
    const params = {
      symbol: symbol,
      apikey: CONFIG.twelveKey,
    };


    // Fetch the logo image directly from Twelve Data
    const imageResponse = await axios.get(logoUrl, {
      params,
      responseType: 'arraybuffer',
      timeout: 10000,
      headers: {
        'Accept': 'image/*',
        'User-Agent': 'Mozilla/5.0'
      },
      validateStatus: (status) => status < 500 // Accept 404 but not 500+
    });

    if (imageResponse.status === 404) {
      console.warn(`[Logo] Logo not found for ${symbol}`);
      return res.status(404).json({
        error: "Logo not found",
        symbol
      });
    }

    // Determine content type
    let contentType = 'image/png'; // Default to PNG
    if (imageResponse.headers['content-type']) {
      contentType = imageResponse.headers['content-type'];
    }

    // Set appropriate headers and send the image
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=604800'); // Cache for 7 days
    res.setHeader('Access-Control-Allow-Origin', '*'); // Allow CORS

    return res.send(Buffer.from(imageResponse.data));

  } catch (error: any) {
    // If it's a 404, return 404
    if (error.response?.status === 404) {
      console.warn(`[Logo] Twelve Data returned 404 for ${symbol}`);
      return res.status(404).json({
        error: "Logo not found",
        symbol
      });
    }

    console.error(`[Logo] Fetch error for ${symbol}:`, error.message);
    return res.status(500).json({
      error: "Failed to fetch logo",
      symbol,
      details: error.message
    });
  }
});

export default router;
