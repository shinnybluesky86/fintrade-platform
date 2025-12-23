import { Router, type Request, type Response } from "express";
import axios from "axios";
import WebSocket from "ws";
import { getPrice, getCandles } from "../services/dataProxy";

const router = Router();

const TWELVE_KEY = process.env.TWELVE_KEY || "";
const POLYGON_KEY = process.env.POLYGON_KEY || "";
const FMP_API_KEY = process.env.FMP_API_KEY || "";

// ========== TYPES ==========
interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

interface SymbolPrice {
  symbol: string;
  price: number;
  timestamp: number;
  source: "candle" | "realtime" | "fast_feed";
}

interface UnifiedMarketData {
  primarySymbol: string;
  candles: Candle[];
  currentPrice: number;
  priceList: SymbolPrice[];
  interval: string;
  lastUpdated: number;
}

// ========== OPTIMIZED CONFIG & UTILS ==========
const isIndex = (s: string) => s.startsWith("I:");

// Faster interval mapping for real-time data
function tdInterval(i: string) {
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

// ========== FASTEST DATA SOURCES ==========

// 1. Twelve Data Real-time Quotes (Fastest for Forex/Crypto)
// Uses centralized getPrice function with caching and request deduplication
// async function getTwelveDataRealtime(symbols: string[]): Promise<Record<string, number>> {
//   try {
//     const prices: Record<string, number> = {};
    
//     // Fetch prices in parallel using the centralized function
//     const pricePromises = symbols.map(async (symbol) => {
//       try {
//         const price = await getPrice(symbol);
//         if (price > 0) {
//           prices[symbol] = price;
//         }
//       } catch (error) {
//         console.error(`Error fetching price for ${symbol}:`, error);
//       }
//     });
    
//     await Promise.allSettled(pricePromises);
//     return prices;
//   } catch (error) {
//     console.error("Twelve Data realtime error:", error);
//     return {};
//   }
// }

// 2. FMP API (Fastest for US Stocks)
async function getFMPRealtime(symbols: string[]): Promise<Record<string, number>> {
  try {
    const symbolStr = symbols.join(",");
    const response = await axios.get(
      `https://financialmodelingprep.com/api/v3/quote-short/${symbolStr}?apikey=${FMP_API_KEY}`,
      { timeout: 1500 } // Even faster timeout
    );
    
    const prices: Record<string, number> = {};
    response.data.forEach((item: any) => {
      if (item.price) {
        prices[item.symbol] = Number(item.price);
      }
    });
    return prices;
  } catch (error) {
    console.error("FMP realtime error:", error);
    return {};
  }
}

// 3. Yahoo Finance (Fastest for International Markets)
async function getYahooRealtime(symbols: string[]): Promise<Record<string, number>> {
  try {
    const symbolStr = symbols.join(",");
    const response = await axios.get(
      `https://query1.finance.yahoo.com/v8/finance/chart/${symbolStr}`,
      { timeout: 2000 }
    );
    
    const prices: Record<string, number> = {};
    Object.entries(response.data.chart.result).forEach(([index, result]: [string, any]) => {
      const symbol = result.meta.symbol;
      const price = result.meta.regularMarketPrice;
      if (price) {
        prices[symbol] = Number(price);
      }
    });
    return prices;
  } catch (error) {
    console.error("Yahoo realtime error:", error);
    return {};
  }
}

// ========== OPTIMIZED UNIFIED MARKET DATA ==========
async function getUnifiedMarketData(
  primarySymbol: string,
  priceSymbols: string[],
  interval: string,
  limit: number
): Promise<UnifiedMarketData> {
  try {
    // 1. Get chart data (historical candles) using centralized function with caching and deduplication
    const cachedCandles = await getCandles(primarySymbol, interval, limit);
    const candles: Candle[] = cachedCandles.map(c => ({
      time: c.time,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    }));

    // 2. Get FASTEST real-time prices from multiple sources
    const [twelvePrices, fmpPrices, yahooPrices] = await Promise.allSettled([
      getTwelveDataRealtime(priceSymbols),
      getFMPRealtime(priceSymbols.filter(s => !s.includes('/'))), // FMP doesn't support forex pairs
      getYahooRealtime(priceSymbols)
    ]);

    // 3. Merge prices with priority: Twelve Data > FMP > Yahoo
    const allPrices: Record<string, number> = {};
    
    // Add Yahoo prices first (lowest priority)
    if (yahooPrices.status === 'fulfilled') {
      Object.assign(allPrices, yahooPrices.value);
    }
    
    // Override with FMP prices (medium priority)
    if (fmpPrices.status === 'fulfilled') {
      Object.assign(allPrices, fmpPrices.value);
    }
    
    // Override with Twelve Data prices (highest priority)
    if (twelvePrices.status === 'fulfilled') {
      Object.assign(allPrices, twelvePrices.value);
    }

    // 4. Create price list with source tracking
    const priceList: SymbolPrice[] = priceSymbols.map(symbol => ({
      symbol,
      price: allPrices[symbol] || candles[candles.length - 1]?.close || 0,
      timestamp: Date.now(),
      source: allPrices[symbol] ? "fast_feed" : "candle"
    }));

    return {
      primarySymbol,
      candles,
      currentPrice: candles[candles.length - 1]?.close || 0,
      priceList,
      interval,
      lastUpdated: Date.now()
    };
  } catch (error: any) {
    console.error("Unified market data error:", error.message);
    throw error;
  }
}

// ========== OPTIMIZED STREAMING ENDPOINT ==========
router.get("/data", async (req: Request, res: Response) => {
  const symbol = String(req.query.symbol || "").trim();
  const symbols = String(req.query.symbols || "").trim();
  const interval = String(req.query.interval || "5");
  const limit = Number(req.query.limit || 100);
  const stream = req.query.stream === "1";

  const priceSymbols = symbols
    ? symbols.split(",").map((s) => s.trim())
    : [symbol];

  if (!symbol) {
    return res.status(400).json({ error: "Primary symbol is required" });
  }

  // OPTIMIZED STREAMING MODE (SSE) - Like Arabic Investing.com
  if (stream) {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("Access-Control-Allow-Origin", "*");
    (res as any).flushHeaders?.();

    const send = (obj: any) => res.write(`data: ${JSON.stringify(obj)}\n\n`);

    try {
      // Send initial data FAST
      const marketData = await getUnifiedMarketData(
        symbol,
        priceSymbols,
        interval,
        limit
      );
      send({ type: "bootstrap", data: marketData });

      // OPTIMIZED WebSocket connections for fastest updates
      let td: WebSocket | null = null;
      let poly: WebSocket | null = null;

      const tdSymbols = priceSymbols.filter((s) => !isIndex(s));
      if (tdSymbols.length) {
        // Use the FASTEST Twelve Data WebSocket endpoint
        const url = `wss://ws.twelvedata.com/v1/quotes/price?apikey=${TWELVE_KEY}`;
        td = new WebSocket(url, {
          handshakeTimeout: 5000, // Faster connection
          perMessageDeflate: false // Disable compression for speed
        });
        
        td.on("open", () => {
          console.log("🚀 Twelve Data WebSocket connected - FAST MODE");
          td?.send(
            JSON.stringify({
              action: "subscribe",
              params: { 
                symbols: tdSymbols.join(","),
                // Request fastest update frequency
                interval: "1s" // 1 second updates like Arabic Investing.com
              },
            })
          );
        });
        
        td.on("message", (buf) => {
          try {
            const msg = JSON.parse(buf.toString());
            if (msg?.event === "price") {
              send({
                type: "price_update",
                symbol: msg.symbol,
                price: Number(msg.price),
                timestamp: msg.timestamp,
                source: "fast_feed"
              });
            }
          } catch {}
        });

        td.on("error", (error) => {
          console.error("Twelve Data WebSocket error:", error);
        });
      }

      // Polygon for index symbols
      const idxSymbols = priceSymbols.filter(isIndex);
      if (idxSymbols.length) {
        poly = new WebSocket("wss://socket.massive.com/indices", {
          handshakeTimeout: 5000,
          perMessageDeflate: false
        });
        
        let authCompleted = false;
        
        poly.on("open", () => {
          console.log("🚀 Massive WebSocket connected - FAST MODE");
          // Send authentication first
          poly?.send(JSON.stringify({ action: "auth", params: POLYGON_KEY }));
        });
        
        // Handle authentication response before subscribing
        poly.on("message", (buf) => {
          try {
            const msg = JSON.parse(buf.toString());
            const messages = Array.isArray(msg) ? msg : [msg];
            
            messages.forEach((m: any) => {
              // Check for auth success
              if (m.ev === "status" && m.status === "auth_success" && !authCompleted) {
                console.log(`✅ Massive WebSocket authenticated successfully: ${m.message || 'authenticated'}`);
                authCompleted = true;
                
                // Subscribe immediately after auth success
                // Massive indices use "A.*" format for aggregates-per-second
                const params = idxSymbols.map((s) => `A.${s}`).join(",");
                console.log(`📡 Massive subscribing to indices (aggregates-per-second): ${params}`);
                poly?.send(JSON.stringify({ action: "subscribe", params }));
              } else if (m.ev === "status" && m.status === "auth_failed") {
                console.error(`❌ Massive WebSocket authentication failed: ${m.message || 'Invalid API key'}`);
              }
            });
          } catch (e) {
            // Continue to main handler
          }
        });
        
        // Handle price updates (after auth is complete)
        poly.on("message", (buf) => {
          if (!authCompleted) return; // Wait for auth to complete
          
          try {
            const arr = JSON.parse(buf.toString());
            // Massive indices aggregates format: { ev: "A", sym: "I:SPX", c: price, o: open, h: high, l: low, s: start, e: end }
            // Handle both array and single message
            const messages = Array.isArray(arr) ? arr : [arr];
            messages.forEach((m: any) => {
              // Skip status messages (handled above)
              if (m.ev === "status") return;
              
              // Handle aggregates-per-second (A) events for indices
              if (m.ev === "A" && m.sym && m.c !== undefined) {
                send({
                  type: "price_update",
                  symbol: m.sym, // Use m.sym (e.g., "I:SPX"), not m.T
                  price: Number(m.c), // Use close price (c) from aggregates
                  timestamp: String(m.e || Date.now()), // Use end timestamp
                  source: "fast_feed"
                });
              }
            });
          } catch (e) {
            console.error("Massive WebSocket parse error:", e);
          }
        });
      }

      // FASTER keep-alive (like Arabic Investing.com)
      const hb = setInterval(() => res.write(":hb\n\n"), 15000); // 15s instead of 25s

      // Cleanup on disconnect
      req.on("close", () => {
        clearInterval(hb);
        td?.close();
        poly?.close();
      });

    } catch (error: any) {
      send({ type: "error", message: "Failed to initialize market data" });
    }

    return;
  }

  // JSON MODE (single request) - Also optimized
  try {
    const marketData = await getUnifiedMarketData(
      symbol,
      priceSymbols,
      interval,
      limit
    );
    return res.json(marketData);
  } catch (error: any) {
    console.error("Market data error:", error.message);
    return res.status(500).json({
      error: "Failed to fetch market data",
      details: error.message,
    });
  }
});

// ========== NEW: ULTRA-FAST PRICE ENDPOINT ==========
router.get("/fast-prices", async (req: Request, res: Response) => {
  const symbols = String(req.query.symbols || "").trim();
  
  if (!symbols) {
    return res.status(400).json({ error: "Symbols parameter is required" });
  }

  const symbolList = symbols.split(",").map(s => s.trim());
  
  try {
    // Get prices from ALL sources simultaneously for maximum speed
    const [twelvePrices, fmpPrices, yahooPrices] = await Promise.allSettled([
      getTwelveDataRealtime(symbolList),
      getFMPRealtime(symbolList.filter(s => !s.includes('/'))),
      getYahooRealtime(symbolList)
    ]);

    // Merge with priority (like Arabic Investing.com)
    const allPrices: Record<string, number> = {};
    
    if (yahooPrices.status === 'fulfilled') {
      Object.assign(allPrices, yahooPrices.value);
    }
    if (fmpPrices.status === 'fulfilled') {
      Object.assign(allPrices, fmpPrices.value);
    }
    if (twelvePrices.status === 'fulfilled') {
      Object.assign(allPrices, twelvePrices.value);
    }

    return res.json({
      prices: allPrices,
      timestamp: Date.now(),
      source: "multi_feed",
      symbols: symbolList
    });
  } catch (error: any) {
    return res.status(500).json({
      error: "Failed to fetch fast prices",
      details: error.message
    });
  }
});

export default router;
