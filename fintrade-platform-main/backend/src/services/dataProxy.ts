import axios from 'axios';
import WebSocket from 'ws';
import { CONFIG } from '../config/keys';
import { toAllTickSymbol } from './alltick.symbols';

const TWELVE_DATA_BASE_URL = 'https://api.twelvedata.com';
const TWELVE_DATA_WS_URL = 'wss://ws.twelvedata.com/v1/quotes/price';

/**
 * Get the machine's local timezone in IANA format
 * This will be used for TwelveData API requests to ensure timestamps are in local timezone
 */
function getLocalTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch (error) {
    // Fallback to UTC if timezone detection fails
    console.warn('⚠️ Failed to detect local timezone, using UTC as fallback');
    return 'UTC';
  }
}

// ========== IN-MEMORY CACHE (NO MONGODB) ==========
interface CachedCandle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
  cachedAt: number;
}

interface CachedPrice {
  price: number;
  timestamp: number;
  cachedAt: number;
}

// In-memory caches
const candleCache = new Map<string, CachedCandle[]>(); // key: `${symbol}_${interval}`
const priceCache = new Map<string, CachedPrice>(); // key: symbol

// Request deduplication: track in-flight requests to prevent duplicate API calls
const inFlightPriceRequests = new Map<string, Promise<number>>(); // key: symbol
const inFlightCandleRequests = new Map<string, Promise<CachedCandle[]>>(); // key: `${symbol}_${interval}`

// Cache TTLs
const CANDLE_CACHE_TTL = 60000; // 1 minute for candles
const PRICE_CACHE_TTL = 5000; // 5 seconds for prices

// ========== RATE LIMIT MANAGEMENT ==========
interface RateLimitTracker {
  requests: number;
  windowStart: number;
  perMinute: number;
  perDay: number;
  dailyRequests: number;
  dailyWindowStart: number;
}

// ULTRA PLAN: No rate limits - unlimited requests
const rateLimits: RateLimitTracker = {
  requests: 0,
  windowStart: Date.now(),
  perMinute: 10000, // Ultra plan: effectively unlimited
  perDay: 1000000, // Ultra plan: effectively unlimited
  dailyRequests: 0,
  dailyWindowStart: Date.now(),
};

// Track request types for different timeout handling
interface QueueEntry {
  resolve: (value: any) => void;
  reject: (error: any) => void;
  fn: () => Promise<any>;
  type?: 'price' | 'candle'; // Track if it's a price or candle request
  timeout?: number; // Custom timeout for this request
}

// Request queue for rate limiting
const requestQueue: QueueEntry[] = [];

let isProcessingQueue = false;

export function setCachedPrice(symbol: string, price: number): void {
  priceCache.set(symbol, {
    price,
    timestamp: Date.now(),
    cachedAt: Date.now(),
  });
}

export function getCachedPrice(symbol: string): number {
  const now = Date.now();
  const direct = priceCache.get(symbol);
  if (direct && now - direct.cachedAt < PRICE_CACHE_TTL && direct.price > 0) {
    return direct.price;
  }
  const code = toAllTickSymbol(symbol);
  if (code) {
    const mapped = priceCache.get(code);
    if (mapped && now - mapped.cachedAt < PRICE_CACHE_TTL && mapped.price > 0) {
      return mapped.price;
    }
  }
  const td = translateSymbol(symbol);
  const tdEntry = priceCache.get(td);
  if (tdEntry && now - tdEntry.cachedAt < PRICE_CACHE_TTL && tdEntry.price > 0) {
    return tdEntry.price;
  }
  return 0;
}

/**
 * Check if we can make a request based on rate limits
 */
function canMakeRequest(): boolean {
  const now = Date.now();
  
  // Reset minute window if needed
  if (now - rateLimits.windowStart >= 60000) {
    rateLimits.requests = 0;
    rateLimits.windowStart = now;
  }
  
  // Reset daily window if needed
  if (now - rateLimits.dailyWindowStart >= 86400000) {
    rateLimits.dailyRequests = 0;
    rateLimits.dailyWindowStart = now;
  }
  
  // Check limits
  if (rateLimits.requests >= rateLimits.perMinute) {
    return false;
  }
  
  if (rateLimits.dailyRequests >= rateLimits.perDay) {
    return false;
  }
  
  return true;
}

/**
 * Execute a request - ULTRA PLAN: No rate limiting, execute immediately
 * For ultra plan with no limits, we execute directly without queue
 */
async function executeWithRateLimit<T>(fn: () => Promise<T>, timeout = 60000, type: 'price' | 'candle' = 'price'): Promise<T> {
  // ULTRA PLAN: Execute immediately without queue or delays
  // Just track for statistics, but don't limit
  rateLimits.requests++;
  rateLimits.dailyRequests++;
  
  // Use longer timeout for candle requests
  const actualTimeout = type === 'candle' ? Math.max(timeout, 120000) : timeout;
  
  // Execute immediately with timeout protection
  return Promise.race([
    fn(),
    new Promise<T>((_, reject) => 
      setTimeout(() => reject(new Error(`Request timeout after ${actualTimeout}ms`)), actualTimeout)
    )
  ]);
}

/**
 * Process the request queue respecting rate limits
 */
async function processRequestQueue() {
  if (isProcessingQueue || requestQueue.length === 0) {
    return;
  }
  
  isProcessingQueue = true;
  
  while (requestQueue.length > 0) {
    if (!canMakeRequest()) {
      // Wait until we can make a request
      const waitTime = 60000 - (Date.now() - rateLimits.windowStart);
      if (waitTime > 0) {
        await new Promise(resolve => setTimeout(resolve, waitTime));
      }
      continue;
    }
    
    const entry = requestQueue.shift()!;
    const { resolve, reject, fn } = entry;
    
    // Increment counters
    rateLimits.requests++;
    rateLimits.dailyRequests++;
    
    try {
      const result = await fn();
      resolve(result);
      
      // Adaptive delay: shorter for prices, longer for candles
      // Price requests: 30ms delay = ~33 requests/second max (but rate limited to perMinute)
      // Candle requests: 100ms delay = ~10 requests/second max (they're bigger)
      const delay = entry.type === 'candle' ? 100 : 30;
      await new Promise(resolve => setTimeout(resolve, delay));
    } catch (error) {
      reject(error);
    }
  }
  
  isProcessingQueue = false;
}

// ========== TWELVE DATA API FUNCTIONS ==========

/**
 * Map interval to Twelve Data format
 */
function mapIntervalToTwelveData(interval: string): string {
  const intervalMap: Record<string, string> = {
    '1': '1min',
    '5': '5min',
    '15': '15min',
    '30': '30min',
    '60': '1h',
    '120': '2h',
    '240': '4h',
    'D': '1day',
    'W': '1week',
    'M': '1month',
  };
  return intervalMap[interval] || '5min';
}

/**
 * Translate symbol to Twelve Data format
 * Handles all symbol types: Forex, Stocks, Crypto, Commodities
 */
export function translateSymbol(symbol: string): string {
  // Indices are not supported by Twelve Data
  if (symbol.startsWith('I:')) {
    return symbol; // Will need Polygon for these
  }
  
  // Remove any whitespace
  const cleanSymbol = symbol.trim().toUpperCase();
  
  // Forex pairs: Keep slash format (EUR/USD, GBP/USD, etc.)
  if (cleanSymbol.includes('/') && cleanSymbol.match(/^[A-Z]{3}\/[A-Z]{3}$/)) {
    return cleanSymbol;
  }
  
  // Crypto: Keep slash format (BTC/USD, ETH/USD, etc.)
  // Twelve Data supports major cryptos with /USD format
  if (cleanSymbol.includes('/')) {
    const [base, quote] = cleanSymbol.split('/');
    // Normalize quote to USD for consistency
    if (quote === 'USDT' || quote === 'USD') {
      return `${base}/USD`;
    }
    return cleanSymbol; // Keep other formats as-is
  }
  
  // Commodities: Some use slash format, some don't
  // Commodity symbols that might need special handling
  const commoditySymbols = ['XAU', 'XAG', 'XBR', 'WTI', 'NG', 'XPT', 'XG', 'W_1', 'KC1', 'CT1', 'SB1', 'CORN', 'LMAHDS03'];
  if (commoditySymbols.some(c => cleanSymbol.startsWith(c))) {
    // If it already has /USD, keep it; otherwise add it for known commodities
    if (cleanSymbol.includes('/')) {
      return cleanSymbol;
    }
    // For commodities without slash, try with /USD
    if (['XAU', 'XAG', 'XBR', 'WTI', 'NG', 'XPT', 'XG'].includes(cleanSymbol)) {
      return `${cleanSymbol}/USD`;
    }
    // For futures contracts, keep as-is (W_1, KC1, etc.)
    return cleanSymbol;
  }
  
  // Stocks: use as-is (AAPL, TSLA, etc.)
  return cleanSymbol;
}


/**
 * Check if symbol is crypto (24/7 trading)
 */
function isCrypto(symbol: string): boolean {
  const cryptoList = ['BTC', 'ETH', 'LTC', 'XRP', 'BNB', 'SOL', 'USDC', 'ADA', 'DOGE', 'DOT', 
                      'TRX', 'AVAX', 'LINK', 'XLM', 'BCH', 'TON', 'CRO', 'DAI', 'XMR', 'AAVE',
                      'NEAR', 'LPT', 'ICP', 'APT', 'UNI', 'IMX', 'LDO', 'TAO', 'ALGO', 'CHZ',
                      'ETC', 'CKB', 'AXS', 'CRV', 'EOS'];
  const upperSymbol = symbol.toUpperCase().replace('/', '');
  return cryptoList.some(c => upperSymbol.includes(c));
}

/**
 * Check if market is closed (weekend for non-crypto)
 */
function isMarketClosed(symbol: string): boolean {
  if (isCrypto(symbol)) {
    return false; // Crypto never closes
  }
  
  const now = new Date();
  const dayOfWeek = now.getUTCDay(); // 0 = Sunday, 6 = Saturday
  const hour = now.getUTCHours();
  
  // Saturday (all day) or Sunday before 22:00 UTC
  if (dayOfWeek === 6) {
    return true; // Saturday - closed
  }
  
  if (dayOfWeek === 0 && hour < 22) {
    return true; // Sunday before 22:00 UTC - closed
  }
  
  // Friday after 22:00 UTC - closed
  if (dayOfWeek === 5 && hour >= 22) {
    return true;
  }
  
  return false;
}

/**
 * Fetch historical candles from Twelve Data API
 * Automatically fetches 5 years of data when limit is large
 * Implements request deduplication to prevent multiple API calls for the same symbol/interval
 */
export async function fetchCandles(
  symbol: string,
  interval: string,
  limit = 1000
): Promise<CachedCandle[]> {
  if (!CONFIG.twelveKey || CONFIG.twelveKey.trim() === '') {
    const error = new Error('Twelve Data API key is not configured');
    console.error('❌', error.message);
    console.error('❌ Set TWELVE_KEY in your .env file');
    throw error;
  }
  
  // Indices are not supported by Twelve Data - return error early (silently, as this is expected)
  if (isIndex(symbol)) {
    const error = new Error(`Index symbols are not supported by Twelve Data API. Please use Polygon or another data source for indices.`);
    // Don't log this error - it's expected behavior for index symbols
    throw error;
  }
  
  const tdSymbol = translateSymbol(symbol);
  const tdInterval = mapIntervalToTwelveData(interval);
  const cacheKey = `${tdSymbol}_${tdInterval}`;
  
  const actualLimit = limit ;
  
  const cached = candleCache.get(cacheKey);
  if (cached && cached.length > 0) {
    const firstCandle = cached[0];
    if (firstCandle && firstCandle.cachedAt && Date.now() - firstCandle.cachedAt < CANDLE_CACHE_TTL) {
      return cached.slice(0, actualLimit);
    }
  }
  
  const existingRequest = inFlightCandleRequests.get(cacheKey);
  if (existingRequest) {
    const candles = await existingRequest;
    return candles.slice(0, actualLimit);
  }
  
  const candlesPromise = executeWithRateLimit(async () => {
    try {
      // First, try to get data from database (time series storage)
      // const { MarketCandle } = await import('../models/MarketData');
      // const dbCandles = await MarketCandle.find({
      //   symbol,
      //   interval: tdInterval,
      // })
      //   .sort({ time: -1 }) // Latest first
      //   .limit(actualLimit)
      //   .lean();

      // if (dbCandles.length > 0) {
      //   // Convert database candles to CachedCandle format
      //   const now = Date.now();
      //   const candles: CachedCandle[] = dbCandles
      //     .reverse() // Convert to ascending order (oldest first)
      //     .map((c: any) => ({
      //       time: c.time,
      //       open: c.open,
      //       high: c.high,
      //       low: c.low,
      //       close: c.close,
      //       volume: c.volume,
      //       cachedAt: now,
      //     }));

      //   // Enforce 5-year maximum before caching
      //   let finalCandles = candles;
      //   if (maxForInterval && candles.length > maxForInterval) {
      //     console.log(`⚠️ Truncating ${candles.length} candles to ${maxForInterval} (5-year maximum)`);
      //     finalCandles = candles.slice(0, maxForInterval);
      //   }

      //   // Update in-memory cache with all candles (for future requests)
      //   candleCache.set(cacheKey, finalCandles);

      //   // Return only the requested limit
      //   return finalCandles.slice(0, limit);
      // }

      // If not in database, use direct API call to Twelve Data
      const timezone = getLocalTimezone();
      const url = `${TWELVE_DATA_BASE_URL}/time_series?symbol=${encodeURIComponent(tdSymbol)}&interval=${tdInterval}&apikey=${CONFIG.twelveKey}&outputsize=${Math.min(actualLimit, 5000)}&format=JSON&order=desc&timezone=${encodeURIComponent(timezone)}`;
      const response = await axios.get(url, {
        timeout: 120000,
      });

      if (!response.data || response.data.status === 'error') {
        const errorMsg = response.data?.message || 'Unknown error from Twelve Data API';
        console.error(`❌ Error from Twelve Data API for ${symbol}:`, errorMsg);
        throw new Error(errorMsg);
      }

      const batchCandles = response.data.values || [];

      if (batchCandles.length === 0) {
        return [];
      }

      const now = Date.now();
      const candles: CachedCandle[] = batchCandles
        .reverse() // Convert to ascending order (oldest first)
        .map((v: any) => ({
          time: new Date(v.datetime).getTime(),
          open: Number.parseFloat(v.open),
          high: Number.parseFloat(v.high),
          low: Number.parseFloat(v.low),
          close: Number.parseFloat(v.close),
          volume: v.volume ? Number.parseFloat(v.volume) : undefined,
          cachedAt: now,
        }));

      // Enforce 5-year maximum before caching
      const finalCandles = candles;
      // if (maxForInterval && candles.length > maxForInterval) {
      //   console.log(`⚠️ Truncating ${candles.length} candles to ${maxForInterval} (5-year maximum)`);
      //   finalCandles = candles.slice(0, maxForInterval);
      // }

      candleCache.set(cacheKey, finalCandles);

      return finalCandles.slice(0, limit);
    } catch (error: any) {
      console.error(`Error fetching candles for ${symbol}:`, error.message);
      throw error;
    } finally {
      inFlightCandleRequests.delete(cacheKey);
    }
  }, 120000, 'candle'); // Ultra plan: 120 second timeout for candles, type='candle'
  
  inFlightCandleRequests.set(cacheKey, candlesPromise);
  
  const candles = await candlesPromise;
  return candles.slice(0, limit);
}

/**
 * Get last Friday's price from candles (for weekend freezing)
 */
function getLastFridayPrice(symbol: string): number | null {
  const tdSymbol = translateSymbol(symbol);
  
  // Try to find last Friday price from daily candles cache
  const dailyCacheKey = `${tdSymbol}_1day`;
  const dailyCandles = candleCache.get(dailyCacheKey);
  
  if (dailyCandles && dailyCandles.length > 0) {
    // Go backwards to find last Friday
    for (let i = dailyCandles.length - 1; i >= 0; i--) {
      const candle = dailyCandles[i];
      if (!candle) continue;
      const candleDate = new Date(candle.time);
      const dayOfWeek = candleDate.getUTCDay(); // 0 = Sunday, 5 = Friday
      
      if (dayOfWeek === 5) { // Friday
        return candle.close;
      }
    }
  }
  
  return null;
}

/**
 * Check if symbol is an index (not supported by Twelve Data)
 */
function isIndex(symbol: string): boolean {
  return symbol.startsWith('I:');
}

/**
 * Fetch latest price from Twelve Data API
 * Handles weekend freezing for non-crypto symbols
 * Implements request deduplication to prevent multiple API calls for the same symbol
 */
export async function fetchLatestPrice(symbol: string): Promise<number> {
  if (!CONFIG.twelveKey || CONFIG.twelveKey.trim() === '') {
    const error = new Error('Twelve Data API key is not configured');
    console.error('❌', error.message);
    console.error('❌ Set TWELVE_KEY in your .env file');
    throw error;
  }
  
  // Indices are not supported by Twelve Data - return error early (silently, as this is expected)
  if (isIndex(symbol)) {
    const error = new Error(`Index symbols are not supported by Twelve Data API. Please use Polygon or another data source for indices.`);
    // Don't log this error - it's expected behavior for index symbols
    throw error;
  }
  
  const tdSymbol = translateSymbol(symbol);
  const marketClosed = isMarketClosed(symbol);
  const isCryptoSymbol = isCrypto(symbol);
  
  // For non-crypto during weekends, return last Friday's price
  if (marketClosed && !isCryptoSymbol) {
    const lastFridayPrice = getLastFridayPrice(symbol);
    if (lastFridayPrice !== null && lastFridayPrice > 0) {
      // Update cache with Friday price
      priceCache.set(tdSymbol, {
        price: lastFridayPrice,
        timestamp: Date.now(),
        cachedAt: Date.now(),
      });
      return lastFridayPrice;
    }
  }
  
  // Check cache first (for live prices)
  const cached = priceCache.get(tdSymbol);
  if (cached && Date.now() - cached.cachedAt < PRICE_CACHE_TTL) {
    // If market is closed and we have cached price, use it
    if (marketClosed && !isCryptoSymbol) {
      return cached.price;
    }
    // If market is open or crypto, use cached price
    return cached.price;
  }
  
  // For crypto or open markets, fetch live price
  // For closed markets, try to get last Friday price from candles
  if (marketClosed && !isCryptoSymbol) {
    const lastFridayPrice = getLastFridayPrice(symbol);
    if (lastFridayPrice !== null && lastFridayPrice > 0) {
      priceCache.set(tdSymbol, {
        price: lastFridayPrice,
        timestamp: Date.now(),
        cachedAt: Date.now(),
      });
      return lastFridayPrice;
    }
  }
  
  // REQUEST DEDUPLICATION: Check if there's already an in-flight request for this symbol
  const existingRequest = inFlightPriceRequests.get(tdSymbol);
  if (existingRequest) {
    // Another request is already fetching this symbol, wait for it
    return existingRequest;
  }
  
  // Create a new request promise
  const pricePromise = executeWithRateLimit(async () => {
    const url = `${TWELVE_DATA_BASE_URL}/price`;
    const params = {
      symbol: tdSymbol,
      apikey: CONFIG.twelveKey,
    };
    
    try {
      const response = await axios.get(url, { params, timeout: 60000 }); // Ultra plan: 60s timeout
      
      if (response.data.status === 'error') {
        const errorMsg = response.data.message || 'API error';
        // Log specific error details
        console.error(`❌ Twelve Data API error for ${symbol} (${tdSymbol}):`, errorMsg);
        throw new Error(`API error: ${errorMsg}`);
      }
      
      // Handle case where price might be in different format
      let price: number;
      if (typeof response.data.price === 'string') {
        price = Number.parseFloat(response.data.price);
      } else if (typeof response.data.price === 'number') {
        price = response.data.price;
      } else {
        throw new Error('Price not found in response');
      }
      
      if (isNaN(price) || price <= 0) {
        console.error(`❌ Invalid price received for ${symbol} (${tdSymbol}):`, response.data.price);
        throw new Error(`Invalid price received: ${response.data.price}`);
      }
      
      // Update cache
      priceCache.set(tdSymbol, {
        price,
        timestamp: Date.now(),
        cachedAt: Date.now(),
      });
      
      return price;
    } catch (error: any) {
      // Enhanced error logging
      if (error.response) {
        console.error(`❌ HTTP error fetching price for ${symbol} (${tdSymbol}):`, {
          status: error.response.status,
          statusText: error.response.statusText,
          data: error.response.data,
        });
      } else if (error.request) {
        console.error(`❌ Network error fetching price for ${symbol} (${tdSymbol}):`, error.message);
      } else {
        console.error(`❌ Error fetching price for ${symbol} (${tdSymbol}):`, error.message);
      }
      throw error;
    } finally {
      // Remove from in-flight requests when done (success or failure)
      inFlightPriceRequests.delete(tdSymbol);
    }
  }, 60000, 'price'); // Ultra plan: 60 second timeout for prices, type='price'
  
  // Store the promise so other concurrent requests can wait for it
  inFlightPriceRequests.set(tdSymbol, pricePromise);
  
  return pricePromise;
}

/**
 * Fetch prices for multiple symbols in a single batch request
 * Routes to AllTick API for Forex, Commodities, and Stocks
 * Routes to Twelve Data API for Crypto
 * Returns a map of symbol -> price
 */
export async function fetchBatchPrices(symbols: string[], category?: string): Promise<Record<string, number>> {
  if (symbols.length === 0) {
    return {};
  }

  // Check cache first
  const results: Record<string, number> = {};
  const missingSymbols: string[] = [];

  for (const symbol of symbols) {
    const price = getCachedPrice(symbol);
    if (price > 0) {
      results[symbol] = price;
    } else {
      missingSymbols.push(symbol);
    }
  }

  // If all symbols are cached, return immediately
  if (missingSymbols.length === 0) {
    return results;
  }

  // Fetch missing symbols from API
  try {
    // 1. Try AllTick if configured and category is provided
    if (CONFIG.alltickKey && category) {
      try {
        const { fetchAllTickBatchPrices } = await import("./alltick");
        const fetchedPrices = await fetchAllTickBatchPrices(missingSymbols, category);
        
        // Merge results and update cache
        for (const [symbol, price] of Object.entries(fetchedPrices)) {
          if (price > 0) {
            results[symbol] = price;
            setCachedPrice(symbol, price);
          }
        }
        
        // If we got all prices, return
        const stillMissing = missingSymbols.filter(s => !results[s]);
        if (stillMissing.length === 0) {
          return results;
        }
      } catch (error) {
        console.warn(`⚠️ AllTick batch fetch failed for ${category}:`, error);
      }
    }

    // 2. Fallback to Twelve Data (serial/parallel fetch) for remaining missing symbols
    // Only if Twelve Key is configured
    if (CONFIG.twelveKey) {
      const remainingSymbols = missingSymbols.filter(s => !results[s]);
      if (remainingSymbols.length > 0) {
        await Promise.allSettled(remainingSymbols.map(async (symbol) => {
          try {
            const price = await fetchLatestPrice(symbol);
            if (price > 0) {
              results[symbol] = price;
              // fetchLatestPrice already updates cache
            }
          } catch (e) {
            // Ignore individual failures
          }
        }));
      }
    }
  } catch (error) {
    console.error("❌ Error in fetchBatchPrices:", error);
  }

  return results;
}

// ========== WEBSOCKET CONNECTION POOL ==========

interface WebSocketSubscriber {
  id: string;
  send: (data: any) => void;
  symbols: Set<string>;
}

class TwelveDataWebSocketPool {
  private ws: WebSocket | null = null;
  private subscribers = new Map<string, WebSocketSubscriber>();
  private subscribedSymbols = new Set<string>();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 5000;
  
  /**
   * Connect to Twelve Data WebSocket
   */
  private connect(): void {
    if (!CONFIG.twelveKey) {
      console.warn('Twelve Data API key not configured - WebSocket disabled');
      return;
    }
    
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return; // Already connected
    }
    
    const url = `${TWELVE_DATA_WS_URL}?apikey=${CONFIG.twelveKey}`;
    
    // try {
    //   this.ws = new WebSocket(url);
      
    //   this.ws.on('open', () => {
    //     console.log('✅ Twelve Data WebSocket connected');
    //     this.reconnectAttempts = 0;
        
    //     // Subscribe to all symbols
    //     if (this.subscribedSymbols.size > 0) {
    //       this.subscribe(Array.from(this.subscribedSymbols));
    //     }
    //   });
      
    //   this.ws.on('message', (data: Buffer) => {
    //     try {
    //       const message = JSON.parse(data.toString());
          
    //       // Handle different message types from Twelve Data WebSocket
    //       // Format can be:
    //       // { event: 'price', symbol: 'EUR/USD', price: '1.0850', timestamp: 1234567890 }
    //       // OR: { type: 'price', symbol: 'EUR/USD', price: '1.0850' }
    //       // OR: { symbol: 'EUR/USD', price: '1.0850' }
          
    //       let symbol: string | undefined;
    //       let price: number | undefined;
    //       let timestamp: number | undefined;
          
    //       // Try different message formats
    //       if (message.event === 'price' || message.type === 'price') {
    //         symbol = message.symbol;
    //         price = parseFloat(message.price || message.value);
    //         timestamp = message.timestamp || Date.now();
    //       } else if (message.symbol && message.price) {
    //         // Direct format
    //         symbol = message.symbol;
    //         price = parseFloat(message.price);
    //         timestamp = message.timestamp || Date.now();
    //       }
          
    //       if (!symbol || !price || isNaN(price) || price <= 0) {
    //         return; // Invalid message
    //       }
          
    //       // Check if market is closed (for non-crypto)
    //       const marketClosed = isMarketClosed(symbol);
    //       const isCryptoSymbol = isCrypto(symbol);
          
    //       // ULTRA PLAN: Always update cache and broadcast (even on weekends for consistency)
    //       // Update cache
    //       priceCache.set(symbol, {
    //         price,
    //         timestamp: timestamp || Date.now(),
    //         cachedAt: Date.now(),
    //       });
          
    //       // ULTRA PLAN: Broadcast to ALL subscribers immediately (live updates!)
    //       // This allows multiple projects (FinTrade + external) to receive updates
    //       let updateCount = 0;
    //       this.subscribers.forEach((sub) => {
    //         try {
    //           sub.send({
    //             type: 'price_update',
    //             symbol,
    //             price,
    //             timestamp: timestamp || Date.now(),
    //           });
    //           updateCount++;
    //         } catch (error) {
    //           console.error(`❌ Error sending to subscriber ${sub.id}:`, error);
    //         }
    //       });
          
    //       // Log every 10th update to reduce console spam
    //       if (updateCount > 0 && Math.random() < 0.1) {
    //         console.log(`📡 WebSocket: Broadcasted ${symbol} = ${price} to ${updateCount} subscribers`);
    //       }
    //     } catch (error) {
    //       console.error('Error parsing WebSocket message:', error);
    //     }
    //   });
      
    //   this.ws.on('error', (error) => {
    //     console.error('Twelve Data WebSocket error:', error);
    //   });
      
    //   this.ws.on('close', () => {
    //     console.warn('Twelve Data WebSocket closed');
    //     this.ws = null;
        
    //     // Attempt to reconnect
    //     if (this.reconnectAttempts < this.maxReconnectAttempts) {
    //       this.reconnectAttempts++;
    //       setTimeout(() => this.connect(), this.reconnectDelay);
    //     }
    //   });
    // } catch (error) {
    //   console.error('Error creating WebSocket connection:', error);
    // }
  }
  
  /**
   * Subscribe to symbols via Twelve Data WebSocket
   * Format: { action: 'subscribe', params: { symbols: 'EUR/USD,GBP/USD,BTC/USD' } }
   */
  private subscribe(symbols: string[]): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return;
    }
    
    const tdSymbols = symbols.map(translateSymbol).filter(s => !s.startsWith('I:'));
    
    if (tdSymbols.length === 0) {
      return;
    }
    
    try {
      // Twelve Data WebSocket subscription format
      const subscribeMessage = {
        action: 'subscribe',
        params: {
          symbols: tdSymbols.join(','),
        },
      };
      
      this.ws.send(JSON.stringify(subscribeMessage));
      
      tdSymbols.forEach(s => this.subscribedSymbols.add(s));
    } catch (error) {
      console.error('Error subscribing to symbols:', error);
    }
  }
  
  /**
   * Add a subscriber - ULTRA PLAN: Auto-subscribe to all symbols immediately
   */
  addSubscriber(id: string, send: (data: any) => void, symbols: string[]): void {
    this.subscribers.set(id, {
      id,
      send,
      symbols: new Set(symbols.map(translateSymbol).filter(s => !s.startsWith('I:'))),
    });
    
    // ULTRA PLAN: Add ALL symbols to subscription set immediately
    symbols.forEach(s => {
      const tdSymbol = translateSymbol(s);
      if (!tdSymbol.startsWith('I:')) {
        this.subscribedSymbols.add(tdSymbol);
      }
    });
    
    // Connect if not connected
    this.connect();
    
    // ULTRA PLAN: Subscribe to ALL new symbols immediately (no batching)
    const newSymbols = symbols.filter(s => {
      const tdSymbol = translateSymbol(s);
      return !tdSymbol.startsWith('I:') && !this.subscribedSymbols.has(tdSymbol);
    });
    
    if (newSymbols.length > 0) {
      // Subscribe immediately - ultra plan allows unlimited subscriptions
      this.subscribe(newSymbols);
    } else if (this.ws && this.ws.readyState === WebSocket.OPEN && this.subscribedSymbols.size > 0) {
      // If already connected, ensure all symbols are subscribed
      const allSymbols = Array.from(this.subscribedSymbols);
      if (allSymbols.length > 0) {
        this.subscribe(allSymbols);
      }
    }
  }
  
  /**
   * Remove a subscriber
   */
  removeSubscriber(id: string): void {
    this.subscribers.delete(id);
    
    // If no subscribers, close connection
    if (this.subscribers.size === 0) {
      if (this.ws) {
        this.ws.close();
        this.ws = null;
      }
      this.subscribedSymbols.clear();
    }
  }
  
  /**
   * Get current connection status
   */
  isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }
}

// Singleton instance
export const wsPool = new TwelveDataWebSocketPool();

// ========== EXPORTED FUNCTIONS ==========

/**
 * Get cached candles (or fetch if not cached)
 */
export async function getCandles(
  symbol: string,
  interval: string,
  limit = 1000
): Promise<CachedCandle[]> {
  try {
    const { getSymbolMetadata } = await import("../config/symbols");
    const { fetchAllTickCandles } = await import("./alltick");
    const { toAllTickSymbol } = await import("./alltick.symbols");
    const meta = getSymbolMetadata(symbol);
    const category = meta.category;
    const supported = ['Forex', 'Commodities', 'Index', 'Indices'].includes(category);
    const code = toAllTickSymbol(symbol);
    const tryTwelve = async (): Promise<CachedCandle[]> => {
      try {
        if (!isIndex(symbol) && CONFIG.twelveKey && CONFIG.twelveKey.trim() !== "") {
          const tdCandles = await fetchCandles(symbol, interval, limit);
          if (tdCandles && tdCandles.length > 0) return tdCandles;
        }
      } catch {}
      return [];
    };
    const tryYahoo = async (): Promise<CachedCandle[]> => {
      const y = await fetchYahooCandles(symbol, interval, limit);
      return y && y.length > 0 ? y : [];
    };
    if (!supported || !code) {
      const td = await tryTwelve();
      if (td.length > 0) return td;
      const yh = await tryYahoo();
      if (yh.length > 0) return yh;
      return [];
    }
    try {
      const raw = await fetchAllTickCandles(symbol, category, interval, limit);
      const now = Date.now();
      const mapped = (raw || []).map((c: any) => ({
        time: c.time,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
        volume: c.volume,
        cachedAt: now,
      }));
      if (mapped.length > 0) {
        return mapped;
      }
    } catch {}
    const td = await tryTwelve();
    if (td.length > 0) return td;
    const yh = await tryYahoo();
    if (yh.length > 0) return yh;
    return [];
  } catch (error: any) {
    console.error(`Failed to get candles for ${symbol}:`, error.message || error);
    return [];
  }
}

function toYahooSymbol(symbol: string): string {
  const s = symbol.trim().toUpperCase();
  const commodityMap: Record<string, string> = {
    // Oil & Energy
    'WTI/USD': 'CL=F',
    'USOIL': 'CL=F',
    'XBR/USD': 'BZ=F',
    'BRENT': 'BZ=F',
    'NG/USD': 'NG=F',
    'NATURAL GAS': 'NG=F',
    'NG': 'NG=F',
    // Metals
    'XAU/USD': 'GC=F',
    'GOLD': 'GC=F',
    'XAG/USD': 'SI=F',
    'SILVER': 'SI=F',
    'XG/USD': 'HG=F', // Copper (custom symbol -> Yahoo HG=F)
    'COPPER': 'HG=F',
    'XPT/USD': 'PL=F',
    'PLATIN': 'PL=F',
    'LMAHDS03': 'ALI=F', // Aluminum (LME)
    'ALUMIN': 'ALI=F',
    // Agricultural
    'KC1': 'KC=F',      // Coffee
    'COFFEE': 'KC=F',
    'CT1': 'CT=F',      // Cotton
    'COTTON': 'CT=F',
    'SB1': 'SB=F',      // Sugar
    'SUGAR': 'SB=F',
    'W_1': 'ZW=F',      // Wheat
    'WHEAT': 'ZW=F',
    'CORN': 'ZC=F',
  };
  if (commodityMap[s]) {
    return commodityMap[s];
  }
  if (s.includes('/') && s.match(/^[A-Z]{3}\/[A-Z]{3}$/)) {
    return s.replace('/', '') + '=X';
  }
  if (s.endsWith('/USD')) {
    return s.replace('/', '') + '=X';
  }
  return s;
}

function mapIntervalToYahoo(interval: string): string {
  const m: Record<string, string> = {
    '1': '1m',
    '2': '2m',
    '5': '5m',
    '15': '15m',
    '30': '30m',
    '60': '60m',
    'D': '1d',
  };
  return m[interval] || '5m';
}

function getYahooRange(interval: string, limit: number): string {
  const iv = mapIntervalToYahoo(interval);
  if (iv.endsWith('m')) {
    if (limit <= 1440) return '7d';
    if (limit <= 4320) return '1mo';
    return '3mo';
  }
  if (iv === '1d') {
    if (limit <= 365) return '1y';
    if (limit <= 1825) return '5y';
    return '10y';
  }
  return '1mo';
}

async function fetchYahooCandles(symbol: string, interval: string, limit = 1000): Promise<CachedCandle[]> {
  try {
    const yahooSymbol = toYahooSymbol(symbol);
    const iv = mapIntervalToYahoo(interval);
    const range = getYahooRange(interval, limit);
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?interval=${iv}&range=${range}`;
    const response = await axios.get(url, { timeout: 60000 });
    const result = response.data?.chart?.result?.[0];
    const timestamps: number[] = result?.timestamp || [];
    const quote = result?.indicators?.quote?.[0] || {};
    const opens: number[] = quote.open || [];
    const highs: number[] = quote.high || [];
    const lows: number[] = quote.low || [];
    const closes: number[] = quote.close || [];
    const volumes: number[] = quote.volume || [];
    const now = Date.now();
    let candles: CachedCandle[] = [];
    const n = Math.min(timestamps.length, Math.min(opens.length, Math.min(highs.length, Math.min(lows.length, closes.length))));
    for (let i = 0; i < n; i++) {
      const ti = timestamps[i];
      const t = typeof ti === 'number' ? ti * 1000 : now;
      const o = Number(opens[i] ?? closes[i] ?? 0);
      const h = Number(highs[i] ?? o);
      const l = Number(lows[i] ?? o);
      const c = Number(closes[i] ?? o);
      const v = volumes[i] != null ? Number(volumes[i]) : undefined;
      if (!isNaN(o) && !isNaN(h) && !isNaN(l) && !isNaN(c) && o > 0 && h > 0 && l > 0 && c > 0) {
        candles.push({ time: t, open: o, high: h, low: l, close: c, volume: v, cachedAt: now });
      }
    }
    // Fallback: if intraday request returned no candles (common for futures), retry with daily
    if (candles.length === 0 && iv.endsWith('m')) {
      const dailyIv = '1d';
      const dailyRange = getYahooRange('D', limit);
      const dailyUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?interval=${dailyIv}&range=${dailyRange}`;
      try {
        const dailyResp = await axios.get(dailyUrl, { timeout: 60000 });
        const dailyRes = dailyResp.data?.chart?.result?.[0];
        const dTimestamps: number[] = dailyRes?.timestamp || [];
        const dQuote = dailyRes?.indicators?.quote?.[0] || {};
        const dOpens: number[] = dQuote.open || [];
        const dHighs: number[] = dQuote.high || [];
        const dLows: number[] = dQuote.low || [];
        const dCloses: number[] = dQuote.close || [];
        const dVolumes: number[] = dQuote.volume || [];
        const dn = Math.min(dTimestamps.length, Math.min(dOpens.length, Math.min(dHighs.length, Math.min(dLows.length, dCloses.length))));
        for (let i = 0; i < dn; i++) {
          const ti = dTimestamps[i];
          const t = typeof ti === 'number' ? ti * 1000 : now;
          const o = Number(dOpens[i] ?? dCloses[i] ?? 0);
          const h = Number(dHighs[i] ?? o);
          const l = Number(dLows[i] ?? o);
          const c = Number(dCloses[i] ?? o);
          const v = dVolumes[i] != null ? Number(dVolumes[i]) : undefined;
          if (!isNaN(o) && !isNaN(h) && !isNaN(l) && !isNaN(c) && o > 0 && h > 0 && l > 0 && c > 0) {
            candles.push({ time: t, open: o, high: h, low: l, close: c, volume: v, cachedAt: now });
          }
        }
      } catch {
        // ignore and proceed with empty candles
      }
    }
    const target = interval;
    if (target === '120' || target === '240') {
      const factor = target === '120' ? 2 : 4;
      const agg: CachedCandle[] = [];
      for (let i = 0; i < candles.length; i += factor) {
        const group = candles.slice(i, i + factor);
        if (group.length === 0) continue;
        const first = group[0]!;
        const last = group[group.length - 1]!;
        const open = first.open;
        const close = last.close;
        const high = Math.max(...group.map(g => g.high));
        const low = Math.min(...group.map(g => g.low));
        const time = first.time;
        const volume = group.reduce((sum, g) => sum + (g.volume || 0), 0);
        agg.push({ time, open, high, low, close, volume, cachedAt: now });
      }
      candles = agg;
    }
    return candles.slice(0, limit);
  } catch {
    return [];
  }
}

/**
 * Get cached price (or fetch if not cached)
 */
export async function getPrice(symbol: string): Promise<number> {
  const price = getCachedPrice(symbol);
  if (price > 0) {
    return price;
  }
  
  // Cache miss - fetch from API
  try {
    // 1. Try AllTick first if configured (supports more assets)
    if (CONFIG.alltickKey) {
      try {
        const { getSymbolMetadata } = await import("../config/symbols");
        const meta = getSymbolMetadata(symbol);
        if (meta && meta.category) {
          const { fetchAllTickPrice } = await import("./alltick");
          const p = await fetchAllTickPrice(symbol, meta.category);
          if (p > 0) {
            setCachedPrice(symbol, p);
            return p;
          }
        }
      } catch (e) {
        // Ignore AllTick errors, fallback to Twelve Data
      }
    }

    // 2. Fallback to Twelve Data
    if (CONFIG.twelveKey) {
      return await fetchLatestPrice(symbol);
    }
  } catch (error) {
    console.error(`❌ Failed to get price for ${symbol}:`, error);
  }

  return 0;
}

/**
 * Get rate limit status
 */
export function getRateLimitStatus() {
  return {
    requestsThisMinute: rateLimits.requests,
    requestsPerMinute: rateLimits.perMinute,
    requestsToday: rateLimits.dailyRequests,
    requestsPerDay: rateLimits.perDay,
    queueLength: requestQueue.length,
    isProcessing: isProcessingQueue,
  };
}
