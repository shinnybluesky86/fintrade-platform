/**
 * AllTick API Service
 * Handles price fetching for Forex, Commodities, and Stocks
 * API Documentation: https://en.apis.alltick.co/
 */

import axios from 'axios';
import { CONFIG } from '../config/keys';
import { toAllTickSymbol } from './alltick.symbols';

const ALLTICK_BASE_URL = 'https://quote.alltick.co';

// Rate limit: 60 API calls per minute (1 per second)
const RATE_LIMIT_PER_MINUTE = 60;
const RATE_LIMIT_DELAY_MS = 1000; // 1 second between requests

// Simple in-memory metrics for AllTick (useful for debugging)
export const AllTickMetrics = {
  rateLimitHits: 0,
  hostRotations: 0,
  codeInvalidCount: 0,
};

export function getAllTickMetrics() {
  return { ...AllTickMetrics };
}

export function resetAllTickMetrics() {
  AllTickMetrics.rateLimitHits = 0;
  AllTickMetrics.hostRotations = 0;
  AllTickMetrics.codeInvalidCount = 0;
}

// Request queue for rate limiting
const requestQueue: Array<{
  resolve: (value: any) => void;
  reject: (error: any) => void;
  fn: () => Promise<any>;
}> = [];

let isProcessingQueue = false;
let lastRequestTime = 0;
let requestsThisMinute = 0;
let minuteWindowStart = Date.now();

/**
 * Check if we can make a request based on rate limits
 */
function canMakeRequest(): boolean {
  const now = Date.now();
  
  // Reset minute window if needed
  if (now - minuteWindowStart >= 60000) {
    requestsThisMinute = 0;
    minuteWindowStart = now;
  }
  
  // Check if we've exceeded rate limit
  if (requestsThisMinute >= RATE_LIMIT_PER_MINUTE) {
    return false;
  }
  
  return true;
}

/**
 * Execute request with rate limiting
 */
async function executeWithRateLimit<T>(fn: () => Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    requestQueue.push({ resolve, reject, fn });
    processRequestQueue();
  });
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
    // Check rate limit
    if (!canMakeRequest()) {
      // Wait until we can make a request
      const waitTime = 60000 - (Date.now() - minuteWindowStart);
      if (waitTime > 0) {
        await new Promise(resolve => setTimeout(resolve, waitTime));
        continue;
      }
    }
    
    // Ensure minimum delay between requests (1 second)
    const timeSinceLastRequest = Date.now() - lastRequestTime;
    if (timeSinceLastRequest < RATE_LIMIT_DELAY_MS) {
      await new Promise(resolve => setTimeout(resolve, RATE_LIMIT_DELAY_MS - timeSinceLastRequest));
    }
    
    const entry = requestQueue.shift()!;
    const { resolve, reject, fn } = entry;
    
    // Increment counter
    requestsThisMinute++;
    lastRequestTime = Date.now();
    
    try {
      const result = await fn();
      resolve(result);
    } catch (error) {
      reject(error);
    }
  }
  
  isProcessingQueue = false;
}

/**
 * Translate symbol to AllTick format
 * AllTick uses different formats for different asset classes:
 * - Forex: EURUSD (no slash)
 * - Commodities: XAUUSD, XAGUSD, etc. (no slash)
 * - Stocks: AAPL.US, TSLA.US, etc. (with exchange suffix)
 */
export function translateSymbolToAllTick(symbol: string, category: string): string {
  const code = toAllTickSymbol(symbol);
  if (code) return code;
  const s = symbol.trim().toUpperCase();
  if (category === 'Forex' && s.includes('/')) {
    return s.replace('/', '');
  }
  if (category === 'Index' && s.startsWith('I:')) {
    return s.substring(2);
  }
  return s;
}

/**
 * Get AllTick Kline endpoint based on category
 */
function getAllTickKlineEndpoint(category: string): string {
  return `${ALLTICK_BASE_URL}/quote-b-api/kline`;
}

/**
 * Fetch latest price for a single symbol from AllTick
 */
export async function fetchAllTickPrice(symbol: string, category: string): Promise<number> {
  const alltickKey = CONFIG.alltickKey || '';
  if (!alltickKey || alltickKey.trim() === '') {
    throw new Error('AllTick API key is not configured');
  }
  
  // Require explicit AllTick mapping - if symbol not mapped, we should not attempt random requests
  const alltickSymbol = toAllTickSymbol(symbol);
  if (!alltickSymbol) {
    throw new Error('AllTick symbol not supported');
  }

  const baseUrls = [ALLTICK_BASE_URL, 'https://quote.alltick.io'];
  let triedAlternateHost = false;
  const endpointPath = '/quote-b-api/trade-tick';

  const maxRetries = 3;
  let attempt = 0;
  let lastError: any = null;
  while (attempt < maxRetries) {
    attempt++;
    try {
      const baseUrl = baseUrls[0];
      const url = `${baseUrl}${endpointPath}`;
      const params = {
        token: alltickKey,
        query: JSON.stringify({
          code: alltickSymbol,
        }),
      };

      const response = await executeWithRateLimit(() =>
        axios.get(url, {
          params,
          headers: { 'Content-Type': 'application/json' },
          timeout: 30000,
        })
      );

      let price: number | null = null;
      const msg = response.data;
      if (msg) {
        if (typeof msg.price !== 'undefined') {
          price = Number.parseFloat(String(msg.price));
        } else if (msg.data && typeof msg.data.price !== 'undefined') {
          price = Number.parseFloat(String(msg.data.price));
        } else if (msg.data && Array.isArray(msg.data.symbol_list)) {
          const last = msg.data.symbol_list[msg.data.symbol_list.length - 1];
          if (last && (last.price || last.trade_price || last.last_price)) {
            price = Number.parseFloat(String(last.price || last.trade_price || last.last_price));
          }
        }
      }

      // Detect AllTick-specific error formats and act accordingly
      if (response.data && response.data.ret && response.data.ret === 600) {
        // Code invalid - this symbol is not supported by AllTick
        console.error(`❌ AllTick returned code invalid for ${symbol} (${alltickSymbol}):`, response.data);
        AllTickMetrics.codeInvalidCount++;
        throw new Error('AllTick code invalid');
      }

      if (!price || isNaN(price) || price <= 0) {
        throw new Error(`Invalid price received from AllTick API for ${symbol}`);
      }

      return price;
    } catch (error: any) {
      lastError = error;

      // If we received an HTTP response
      if (error.response) {
        const status = error.response.status;
        // Log details
        console.error(`❌ AllTick API error for ${symbol} (${alltickSymbol}):`, {
          status: status,
          statusText: error.response.statusText,
          data: error.response.data,
        });

        // Handle 429 - Too Many Requests
        if (status === 429) {
          const retryHeader = error.response.headers?.['retry-after'];
          const retryAfter = retryHeader != null ? Number(retryHeader) : 60;
          console.warn(`⚠️ AllTick rate limited. Retrying after ${retryAfter}s (attempt ${attempt}/${maxRetries})`);
          // Metrics
          AllTickMetrics.rateLimitHits++;
          // Only apply a global cooldown if Retry-After is positive; a retryAfter of 0 should not block the queue
          if (retryAfter > 0) {
            requestsThisMinute = RATE_LIMIT_PER_MINUTE;
            minuteWindowStart = Date.now();
          }
          await new Promise((resolve) => setTimeout(resolve, retryAfter * 1000));
          continue;
        }

        // Handle 404 route not found - try alternate base host once
        const bodyMsg = String(error.response.data?.error_msg || '');
        if (!triedAlternateHost && (status === 404 || bodyMsg.includes('404'))) {
          console.warn('⚠️ AllTick endpoint returned 404. Trying alternate host...');
          // Rotate base url
          baseUrls.reverse();
          triedAlternateHost = true;
          AllTickMetrics.hostRotations++;
          await new Promise((resolve) => setTimeout(resolve, 1000));
          continue;
        }

        // Treat code invalid from API as a terminal error so caller can fallback
        if (error.response.data && (error.response.data.ret === 600 || String(error.response.data?.msg || '').toLowerCase().includes('code invalid'))) {
          throw new Error('AllTick code invalid');
        }
      } else if (error.request) {
        console.error(`❌ AllTick network error for ${symbol} (${alltickSymbol}):`, error.message);
      } else {
        console.error(`❌ AllTick error for ${symbol} (${alltickSymbol}):`, error.message);
      }

      if (attempt < maxRetries) {
        const backoff = Math.min(5000, attempt * 1000);
        await new Promise((resolve) => setTimeout(resolve, backoff));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

/**
 * Fetch prices for multiple symbols in batch
 * AllTick may support batch requests, but we'll make individual requests
 * to respect rate limits (60 per minute = 1 per second)
 */
export async function fetchAllTickBatchPrices(
  symbols: string[],
  category: string
): Promise<Record<string, number>> {
  const alltickKey = CONFIG.alltickKey || '';
  if (!alltickKey || alltickKey.trim() === '') {
    throw new Error('AllTick API key is not configured');
  }
  
  if (symbols.length === 0) {
    return {};
  }
  
  const results: Record<string, number> = {};
  
  // Process symbols sequentially to respect rate limits
  // AllTick allows 60 requests per minute, so we need to space them out
  for (const symbol of symbols) {
    try {
      const price = await fetchAllTickPrice(symbol, category);
      results[symbol] = price;
    } catch (error: any) {
      console.error(`❌ Failed to fetch AllTick price for ${symbol}:`, error.message);
      // Continue with other symbols even if one fails
    }
  }
  
  return results;
}

/**
 * Fetch historical candles from AllTick
 * Uses the kline endpoint
 */
export async function fetchAllTickCandles(
  symbol: string,
  category: string,
  interval: string,
  limit = 100
): Promise<Array<{
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}>> {
  const alltickKey = CONFIG.alltickKey || '';
  if (!alltickKey || alltickKey.trim() === '') {
    throw new Error('AllTick API key is not configured');
  }
  
  // Require explicit AllTick mapping - do not attempt arbitrary symbols
  const alltickSymbol = toAllTickSymbol(symbol);
  if (!alltickSymbol) {
    throw new Error('AllTick symbol not supported');
  }

  // Map interval to AllTick format
  // AllTick uses: 1 (1min), 5 (5min), 15 (15min), 30 (30min), 60 (1h), 240 (4h), 1440 (1day)
  const intervalMap: Record<string, number> = {
    '1': 1,
    '5': 5,
    '15': 15,
    '30': 30,
    '60': 60,
    '120': 120,
    '240': 240,
    'D': 1440,
    'W': 10080, // Weekly (approximate)
    'M': 43200, // Monthly (approximate)
  };
  
  const alltickInterval = intervalMap[interval] || 5; // Default to 5min
  
  // Determine endpoint based on category - try alternate hosts on 404
  const baseUrls = [ALLTICK_BASE_URL, 'https://quote.alltick.io'];
  let triedAlternateHost = false;
  const endpointPath = '/quote-b-api/kline';
  
  const maxRetries = 3;
  let attempt = 0;
  let lastError: any = null;
  while (attempt < maxRetries) {
    attempt++;
    try {
      const baseUrl = baseUrls[0];
      const url = `${baseUrl}${endpointPath}`;
      const params = {
        token: alltickKey,
        query: JSON.stringify({
          data: {
            code: alltickSymbol,
            kline_type: alltickInterval,
            kline_timestamp_end: 0,
            query_kline_num: Math.min(limit, 1000),
            adjust_type: 0,
          },
        }),
      };
      
      const response = await executeWithRateLimit(() =>
        axios.get(url, {
          params,
          headers: {
            'Content-Type': 'application/json',
          },
          timeout: 60000,
        })
      );
      
      let klines: any[] = [];
      
      // Look for various payload shapes and detect unsupported code ret
      if (response.data) {
        if (response.data.ret && response.data.ret === 600) {
          console.error(`❌ AllTick kline returned code invalid for ${symbol} (${alltickSymbol}):`, response.data);
          throw new Error('AllTick code invalid');
        }

        if (Array.isArray(response.data)) {
          klines = response.data;
        } else if (response.data.data && Array.isArray(response.data.data)) {
          klines = response.data.data;
        } else if (response.data.kline && Array.isArray(response.data.kline)) {
          klines = response.data.kline;
        } else if (response.data.data && Array.isArray(response.data.data?.kline_list)) {
          klines = response.data.data.kline_list;
        }
      }
      
      const candles = klines.map((k: any) => {
        const time = k.timestamp || k.time || k.datetime || Date.now();
        const open = Number.parseFloat(k.open || k.open_price || k.o || 0);
        const high = Number.parseFloat(k.high || k.high_price || k.h || 0);
        const low = Number.parseFloat(k.low || k.low_price || k.l || 0);
        const close = Number.parseFloat(k.close || k.close_price || k.c || 0);
        const volume = k.volume || k.vol || k.v ? Number.parseFloat(k.volume || k.vol || k.v) : undefined;
        const timeMs = time > 1000000000000 ? time : time * 1000;
        return { time: timeMs, open, high, low, close, volume };
      });
      
      candles.sort((a, b) => a.time - b.time);
      return candles;
    } catch (error: any) {
      lastError = error;
      if (error.response) {
        const status = error.response.status;
        console.error(`❌ AllTick kline API error for ${symbol} (${alltickSymbol}):`, {
          status: status,
          statusText: error.response.statusText,
          data: error.response.data,
        });

        if (status === 429) {
          const retryAfter = Number(error.response.headers?.['retry-after'] || 0) || 60;
          console.warn(`⚠️ AllTick kline rate limited. Retrying after ${retryAfter}s (attempt ${attempt}/${maxRetries})`);
          await new Promise((resolve) => setTimeout(resolve, retryAfter * 1000));
          continue;
        }

        const bodyMsg = String(error.response.data?.error_msg || '');
        if (!triedAlternateHost && (status === 404 || bodyMsg.includes('404'))) {
          console.warn('⚠️ AllTick kline endpoint returned 404. Trying alternate host...');
          baseUrls.reverse();
          triedAlternateHost = true;
          await new Promise((resolve) => setTimeout(resolve, 1000));
          continue;
        }

        if (error.response.data && (error.response.data.ret === 600 || String(error.response.data?.msg || '').toLowerCase().includes('code invalid'))) {
          throw new Error('AllTick code invalid');
        }
      } else {
        console.error(`❌ AllTick kline error for ${symbol} (${alltickSymbol}):`, error.message);
      }
      if (attempt < maxRetries) {
        const backoff = Math.min(5000, attempt * 1000);
        await new Promise((resolve) => setTimeout(resolve, backoff));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

