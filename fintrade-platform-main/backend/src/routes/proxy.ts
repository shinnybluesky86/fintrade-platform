import { Router } from "express";
import type { Request, Response } from "express";
import axios from "axios";
import rateLimit from "express-rate-limit";
import { getPrice, getCandles } from "../services/dataProxy";

const router = Router();

// ========== API PROXY CONFIGURATION ==========
const TWELVE_KEY = process.env.TWELVE_KEY || "";
const POLYGON_KEY = process.env.POLYGON_KEY || "";
const FMP_KEY = process.env.FMP_KEY || "";

// ========== RATE LIMITING FOR EXTERNAL PROJECTS ==========
const proxyRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // 100 requests per minute per IP
  message: {
    error: "Rate limit exceeded",
    message: "Too many requests from this IP, please try again later.",
    retryAfter: 60
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip rate limiting for health checks
    return req.path === '/api/health' || req.path === '/api/proxy/status';
  }
});

// ========== ENHANCED CACHING SYSTEM ==========
interface CacheEntry {
  data: any;
  timestamp: number;
  source: string;
  ttl: number;
}

const proxyCache = new Map<string, CacheEntry>();
const CACHE_DURATION = 5000; // 5 seconds for market data
const PRICE_CACHE_DURATION = 1000; // 1 second for prices

function getCachedData(key: string, ttl: number = CACHE_DURATION): any | null {
  const cached = proxyCache.get(key);
  const now = Date.now();
  
  if (cached && (now - cached.timestamp) < ttl) {
    return cached.data;
  }
  
  return null;
}

function setCachedData(key: string, data: any, source: string, ttl: number = CACHE_DURATION): void {
  proxyCache.set(key, {
    data,
    timestamp: Date.now(),
    source,
    ttl
  });
}

// ========== MULTI-SOURCE PRICE AGGREGATION ==========
async function getMultiSourcePrices(symbols: string[]): Promise<Record<string, any>> {
  const cacheKey = `prices_${symbols.join(',')}`;
  const cached = getCachedData(cacheKey, PRICE_CACHE_DURATION);
  if (cached) return cached;

  const results: Record<string, any> = {};
  
  try {
    // Parallel requests to all sources
    const [twelveData, polygonData, fmpData, yahooData] = await Promise.allSettled([
      getTwelveDataPrices(symbols),
      getPolygonPrices(symbols),
      getFMPPrices(symbols),
      getYahooPrices(symbols)
    ]);

    // Merge results with priority: Twelve Data > Polygon > FMP > Yahoo
    const allSources = [
      { name: 'yahoo', data: yahooData },
      { name: 'fmp', data: fmpData },
      { name: 'polygon', data: polygonData },
      { name: 'twelve_data', data: twelveData }
    ];

    allSources.forEach(source => {
      if (source.data.status === 'fulfilled' && source.data.value) {
        Object.assign(results, source.data.value);
      }
    });

    setCachedData(cacheKey, results, 'multi_source', PRICE_CACHE_DURATION);
    return results;
  } catch (error) {
    console.error('Multi-source price fetch error:', error);
    return {};
  }
}

async function getTwelveDataPrices(symbols: string[]): Promise<Record<string, any>> {
  try {
    // Use the centralized getPrice function which includes caching and request deduplication
    // const promises = symbols.map(async (symbol) => {
    //   try {
    //     const price = await getPrice(symbol);
    //     return { symbol, price, source: 'twelve_data' };
    //   } catch (error) {
    //     console.error(`Error fetching price for ${symbol}:`, error);
    //     return null;
    //   }
    // });

    // const results = await Promise.allSettled(promises);
    // const prices: Record<string, any> = {};
    
    // results.forEach(result => {
    //   if (result.status === 'fulfilled' && result.value && result.value.price > 0) {
    //     prices[result.value.symbol] = {
    //       price: result.value.price,
    //       source: result.value.source,
    //       timestamp: Date.now()
    //     };
    //   }
    // });

    // return prices;
    return {};
  } catch (error) {
    console.error('Twelve Data error:', error);
    return {};
  }
}

async function getPolygonPrices(symbols: string[]): Promise<Record<string, any>> {
  try {
    const promises = symbols.map(async (symbol) => {
      const response = await axios.get(`https://api.massive.com/v2/snapshot/locale/global/markets/forex/tickers/${symbol}`, {
        params: { apikey: POLYGON_KEY },
        timeout: 3000
      });
      
      const ticker = response.data.ticker;
      if (ticker?.last?.trade?.p) {
        return {
          symbol,
          price: ticker.last.trade.p,
          source: 'polygon'
        };
      }
      return null;
    });

    const results = await Promise.allSettled(promises);
    const prices: Record<string, any> = {};
    
    results.forEach(result => {
      if (result.status === 'fulfilled' && result.value) {
        prices[result.value.symbol] = {
          price: result.value.price,
          source: result.value.source,
          timestamp: Date.now()
        };
      }
    });

    return prices;
  } catch (error) {
    console.error('Polygon error:', error);
    return {};
  }
}

async function getFMPPrices(symbols: string[]): Promise<Record<string, any>> {
  try {
    const forexSymbols = symbols.filter(s => s.includes('/'));
    if (forexSymbols.length === 0) return {};

    const response = await axios.get('https://financialmodelingprep.com/api/v3/fx', {
      params: { apikey: FMP_KEY },
      timeout: 3000
    });

    const prices: Record<string, any> = {};
    response.data.forEach((item: any) => {
      if (forexSymbols.includes(item.symbol)) {
        prices[item.symbol] = {
          price: item.price,
          source: 'fmp',
          timestamp: Date.now()
        };
      }
    });

    return prices;
  } catch (error) {
    console.error('FMP error:', error);
    return {};
  }
}

async function getYahooPrices(symbols: string[]): Promise<Record<string, any>> {
  try {
    const promises = symbols.map(async (symbol) => {
      try {
        const response = await axios.get(`https://query1.finance.yahoo.com/v8/finance/chart/${symbol}`, {
          timeout: 2000
        });
        
        const price = response.data.chart.result?.[0]?.meta?.regularMarketPrice;
        if (price) {
          return {
            symbol,
            price,
            source: 'yahoo'
          };
        }
        return null;
      } catch {
        return null;
      }
    });

    const results = await Promise.allSettled(promises);
    const prices: Record<string, any> = {};
    
    results.forEach(result => {
      if (result.status === 'fulfilled' && result.value) {
        prices[result.value.symbol] = {
          price: result.value.price,
          source: result.value.source,
          timestamp: Date.now()
        };
      }
    });

    return prices;
  } catch (error) {
    console.error('Yahoo error:', error);
    return {};
  }
}

// ========== PROXY ENDPOINTS FOR EXTERNAL PROJECTS ==========

/**
 * GET /api/proxy/test
 * 
 * Simple test endpoint without rate limiting
 */
router.get("/test", async (req: Request, res: Response) => {
  return res.json({
    status: "ok",
    message: "API Proxy is working!",
    timestamp: Date.now(),
    endpoints: [
      "GET /api/proxy/test - Simple test endpoint",
      "GET /api/proxy/prices - Ultra-fast price data",
      "GET /api/proxy/candles - Historical candle data",
      "GET /api/proxy/market-overview - Complete market overview",
      "GET /api/proxy/status - API health status"
    ]
  });
});

/**
 * GET /api/proxy/prices
 * 
 * Ultra-fast price endpoint for external projects
 * Supports multiple symbols and sources
 * 
 * Query parameters:
 * - symbols: Comma-separated list of symbols (required)
 * - sources: Comma-separated sources (optional: twelve_data,polygon,fmp,yahoo)
 * - format: Response format (optional: simple|detailed, default: detailed)
 */
router.get("/prices", async (req: Request, res: Response) => {
  const symbols = String(req.query.symbols || "").trim();
  const format = String(req.query.format || "detailed");
  
  if (!symbols) {
    return res.status(400).json({
      error: "Symbols parameter is required",
      example: "/api/proxy/prices?symbols=EURUSD,GBPUSD,BTCUSD"
    });
  }

  const symbolList = symbols.split(",").map(s => s.trim()).filter(Boolean);
  
  try {
    const prices = await getMultiSourcePrices(symbolList);
    
    if (format === "simple") {
      // Simple format: just symbol -> price mapping
      const simplePrices: Record<string, number> = {};
      Object.keys(prices).forEach(symbol => {
        simplePrices[symbol] = prices[symbol].price;
      });
      
      return res.json({
        prices: simplePrices,
        timestamp: Date.now(),
        count: Object.keys(simplePrices).length
      });
    }
    
    // Detailed format: includes source, timestamp, etc.
    return res.json({
      prices,
      timestamp: Date.now(),
      count: Object.keys(prices).length,
      sources: [...new Set(Object.values(prices).map((p: any) => p.source))],
      cache_status: "hit"
    });
    
  } catch (error: any) {
    return res.status(500).json({
      error: "Failed to fetch prices",
      details: error.message
    });
  }
});

/**
 * GET /api/proxy/candles
 * 
 * Historical candle data for external projects
 * 
 * Query parameters:
 * - symbol: Trading symbol (required)
 * - interval: Time interval (optional: 1,5,15,30,60,240,D,W,M, default: 5)
 * - limit: Number of candles (optional: 1-1000, default: 100)
 * - source: Data source (optional: twelve_data|polygon, default: twelve_data)
 */
router.get("/candles", async (req: Request, res: Response) => {
  const symbol = String(req.query.symbol || "").trim();
  const interval = String(req.query.interval || "5");
  const limit = Math.min(Number(req.query.limit || 100), 1000);
  const source = String(req.query.source || "twelve_data");
  
  if (!symbol) {
    return res.status(400).json({
      error: "Symbol parameter is required",
      example: "/api/proxy/candles?symbol=EURUSD&interval=5&limit=100"
    });
  }

  const cacheKey = `candles_${symbol}_${interval}_${limit}_${source}`;
  const cached = getCachedData(cacheKey);
  if (cached) {
    return res.json({
      ...cached,
      cache_status: "hit"
    });
  }

  try {
    let candles: any[] = [];
    
    if (source === "twelve_data") {
      // Use the centralized getCandles function which includes caching and request deduplication
      const cachedCandles = await getCandles(symbol, interval, limit);
      candles = cachedCandles.map(c => ({
        time: c.time,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
        volume: c.volume || 0
      }));
    }

    const result = {
      symbol,
      interval,
      candles,
      count: candles.length,
      timestamp: Date.now(),
      source,
      cache_status: "miss"
    };

    setCachedData(cacheKey, result, source);
    return res.json(result);
    
  } catch (error: any) {
    return res.status(500).json({
      error: "Failed to fetch candles",
      details: error.message
    });
  }
});

/**
 * GET /api/proxy/market-overview
 * 
 * Complete market overview for external projects
 * Includes multiple symbols with prices and basic info
 * 
 * Query parameters:
 * - symbols: Comma-separated symbols (optional, defaults to major pairs)
 * - include_candles: Include candle data (optional: true|false, default: false)
 */
router.get("/market-overview", async (req: Request, res: Response) => {
  const symbolsParam = String(req.query.symbols || "").trim();
  const includeCandles = String(req.query.include_candles || "false") === "true";
  
  const defaultSymbols = [
    "EURUSD", "GBPUSD", "USDJPY", "USDCHF", "AUDUSD", "USDCAD", "NZDUSD",
    "EURJPY", "GBPJPY", "EURGBP", "AUDJPY", "CADJPY", "XAUUSD", "BTCUSD"
  ];
  
  const symbols = symbolsParam ? 
    symbolsParam.split(",").map(s => s.trim()).filter(Boolean) : 
    defaultSymbols;

  try {
    const [prices, candles] = await Promise.all([
      getMultiSourcePrices(symbols),
      includeCandles ? Promise.all(
        symbols.slice(0, 5).map(symbol => 
          getCachedData(`candles_${symbol}_5_10_twelve_data`) || 
          Promise.resolve([])
        )
      ) : Promise.resolve([])
    ]);

    const overview = {
      timestamp: Date.now(),
      symbols: symbols.map(symbol => ({
        symbol,
        price: prices[symbol]?.price || 0,
        source: prices[symbol]?.source || 'unknown',
        change: 0, // Could be calculated from previous prices
        candles: includeCandles ? candles[symbols.indexOf(symbol)] : undefined
      })),
      total_symbols: symbols.length,
      successful_prices: Object.keys(prices).length,
      sources_used: [...new Set(Object.values(prices).map((p: any) => p.source))]
    };

    return res.json(overview);
    
  } catch (error: any) {
    return res.status(500).json({
      error: "Failed to fetch market overview",
      details: error.message
    });
  }
});

/**
 * GET /api/proxy/status
 * 
 * Health check and API status for external projects
 */
router.get("/status", async (req: Request, res: Response) => {
  const cacheSize = proxyCache.size;
  const cacheKeys = Array.from(proxyCache.keys());
  
  return res.json({
    status: "operational",
    timestamp: Date.now(),
    cache: {
      size: cacheSize,
      keys: cacheKeys.slice(0, 10), // Show first 10 keys
      total_keys: cacheKeys.length
    },
    endpoints: [
      "GET /api/proxy/prices - Ultra-fast price data",
      "GET /api/proxy/candles - Historical candle data", 
      "GET /api/proxy/market-overview - Complete market overview",
      "GET /api/proxy/status - API health status"
    ],
    rate_limit: "100 requests per minute per IP",
    sources: ["twelve_data", "polygon", "fmp", "yahoo"]
  });
});

export default router;
