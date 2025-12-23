import axios from 'axios';
import { MarketCandle, DataCache } from '../models/MarketData';
import { CONFIG } from '../config/keys';
import { getCandles } from './dataProxy';

const TWELVE_DATA_BASE_URL = 'https://api.twelvedata.com';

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

// Timeframe configurations
export interface TimeframeConfig {
  name: string; // "1d", "1w", "1m", "3m", "6m", "1y", "5y"
  displayName: string;
  interval: string; // TwelveData interval format
  intervalMinutes: number; // Interval in minutes
  dataPeriodDays: number; // How many days of data to fetch
  updateIntervalMs: number; // How often to update (in milliseconds)
  limit: number; // Maximum number of candles to fetch
}

export const TIMEFRAME_CONFIGS: TimeframeConfig[] = [
  {
    name: '1d',
    displayName: '1 Day',
    interval: '1min',
    intervalMinutes: 1,
    dataPeriodDays: 1,
    updateIntervalMs: 60 * 1000, // 1 minute
    limit: 1440, // 1 day * 24 hours * 60 minutes
  },
  {
    name: '1w',
    displayName: '1 Week',
    interval: '5min',
    intervalMinutes: 5,
    dataPeriodDays: 7,
    updateIntervalMs: 5 * 60 * 1000, // 5 minutes
    limit: 2016, // 7 days * 24 hours * 12 (5-min intervals per hour)
  },
  {
    name: '1m',
    displayName: '1 Month',
    interval: '30min',
    intervalMinutes: 30,
    dataPeriodDays: 30,
    updateIntervalMs: 30 * 60 * 1000, // 30 minutes
    limit: 1440, // 30 days * 24 hours * 2 (30-min intervals per hour)
  },
  {
    name: '3m',
    displayName: '3 Months',
    interval: '1h',
    intervalMinutes: 60,
    dataPeriodDays: 90,
    updateIntervalMs: 60 * 60 * 1000, // 1 hour
    limit: 2160, // 90 days * 24 hours
  },
  {
    name: '6m',
    displayName: '6 Months',
    interval: '2h',
    intervalMinutes: 120,
    dataPeriodDays: 180,
    updateIntervalMs: 2 * 60 * 60 * 1000, // 2 hours
    limit: 2160, // 180 days * 12 (2-hour intervals per day)
  },
  {
    name: '1y',
    displayName: '1 Year',
    interval: '1day',
    intervalMinutes: 1440,
    dataPeriodDays: 365,
    updateIntervalMs: 24 * 60 * 60 * 1000, // 1 day
    limit: 365, // 365 days
  },
  {
    name: '5y',
    displayName: '5 Years',
    interval: '1week',
    intervalMinutes: 10080,
    dataPeriodDays: 1825,
    updateIntervalMs: 7 * 24 * 60 * 60 * 1000, // 1 week
    limit: 260, // ~5 years of weekly candles
  },
];

/**
 * Translate symbol to TwelveData format
 */
function translateSymbol(symbol: string): string {
  if (symbol.startsWith('I:')) {
    return symbol; // Indices not supported by TwelveData
  }
  
  const cleanSymbol = symbol.trim().toUpperCase();
  
  // Forex pairs: Keep slash format
  if (cleanSymbol.includes('/') && cleanSymbol.match(/^[A-Z]{3}\/[A-Z]{3}$/)) {
    return cleanSymbol;
  }
  
  // Crypto: Keep slash format
  if (cleanSymbol.includes('/')) {
    const [base, quote] = cleanSymbol.split('/');
    if (quote === 'USDT' || quote === 'USD') {
      return `${base}/USD`;
    }
    return cleanSymbol;
  }
  
  // Commodities: Add /USD if needed
  const commoditySymbols = ['XAU', 'XAG', 'XBR', 'WTI', 'NG', 'XPT', 'XG'];
  if (commoditySymbols.includes(cleanSymbol)) {
    if (!cleanSymbol.includes('/')) {
      return `${cleanSymbol}/USD`;
    }
    return cleanSymbol;
  }
  
  // Stocks: use as-is
  return cleanSymbol;
}

/**
 * Check if symbol is an index (not supported by TwelveData)
 */
function isIndex(symbol: string): boolean {
  return symbol.startsWith('I:');
}

function mapInternalInterval(interval: string): string {
  const m: Record<string, string> = {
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
  };
  return m[interval] || '5';
}

/**
 * Batch request item interface
 */
export interface BatchRequestItem {
  symbol: string;
  interval: string;
  limit: number;
}

/**
 * Batch response item interface
 */
interface BatchResponseItem {
  values?: Array<{ datetime: string; open: string; high: string; low: string; close: string; volume?: string }>;
  status?: string;
  message?: string;
}

/**
 * Fetch time series data from TwelveData using batch API
 */
export async function fetchTimeSeriesBatch(
  requests: BatchRequestItem[]
): Promise<Map<string, Array<{ datetime: string; open: string; high: string; low: string; close: string; volume?: string }>>> {
  if (!CONFIG.twelveKey || CONFIG.twelveKey.trim() === '') {
    throw new Error('TWELVE_KEY is not configured');
  }

  if (requests.length === 0) {
    return new Map();
  }

  // Build batch request body
  const batchBody: Record<string, { url: string }> = {};
  const requestMap = new Map<string, { symbol: string; interval: string }>(); // Map request key to symbol/interval
  
  let requestIndex = 1;
  requests.forEach((req) => {
    if (isIndex(req.symbol)) {
      return; // Skip indices
    }

    const tdSymbol = translateSymbol(req.symbol);
    const requestKey = `req_${requestIndex}`;
    const timezone = getLocalTimezone();
    const url = `/time_series?symbol=${encodeURIComponent(tdSymbol)}&interval=${req.interval}&apikey=${CONFIG.twelveKey}&outputsize=${Math.min(req.limit, 5000)}&format=JSON&order=desc&timezone=${encodeURIComponent(timezone)}`;
    
    batchBody[requestKey] = { url };
    requestMap.set(requestKey, { symbol: req.symbol, interval: req.interval });
    requestIndex++;
  });

  if (Object.keys(batchBody).length === 0) {
    return new Map();
  }

  try {
    const response = await axios.post(
      `${TWELVE_DATA_BASE_URL}/batch`,
      batchBody,
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `apikey ${CONFIG.twelveKey}`,
        },
        timeout: 120000,
      }
    );
    
    let responseKeys: string[] = [];
    if (typeof response.data === 'object' && !Array.isArray(response.data)) {
      responseKeys = Object.keys(response.data);
    } else {
      console.error(`❌ Unexpected response format:`, {
        type: typeof response.data,
        isArray: Array.isArray(response.data),
        sample: JSON.stringify(response.data).substring(0, 500),
      });
    }
    
    const results = new Map<string, Array<{ datetime: string; open: string; high: string; low: string; close: string; volume?: string }>>();

    // Process each response using the request map
    requestMap.forEach((reqInfo, requestKey) => {
      const responseData: any = response.data[requestKey];

      if (!responseData) {
        console.warn(`⚠️  No response for ${reqInfo.symbol} ${reqInfo.interval} (key: ${requestKey})`);
        // Try to find response with different key format
        results.set(`${reqInfo.symbol}_${reqInfo.interval}`, []);
        return;
      }

      if (responseData.status === 'error') {
        console.error(`❌ Error in batch response for ${reqInfo.symbol} ${reqInfo.interval}:`, responseData.message);
        results.set(`${reqInfo.symbol}_${reqInfo.interval}`, []);
        return;
      }

      // Check if response has values array
      if (!responseData.values || !Array.isArray(responseData.values)) {
        console.warn(`⚠️  Invalid response format for ${reqInfo.symbol} ${reqInfo.interval}:`, {
          hasValues: !!responseData.values,
          isArray: Array.isArray(responseData.values),
          responseKeys: Object.keys(responseData),
          responseType: typeof responseData,
          responseSample: JSON.stringify(responseData).substring(0, 200),
        });
        results.set(`${reqInfo.symbol}_${reqInfo.interval}`, []);
        return;
      }

      results.set(`${reqInfo.symbol}_${reqInfo.interval}`, responseData.values);
    });

    if (results.size > 0) {
      for (const [requestKey, info] of requestMap.entries()) {
        const key = `${info.symbol}_${info.interval}`;
        const arr = results.get(key) || [];
        if (!arr || arr.length === 0) {
          try {
            if (!isIndex(info.symbol)) {
              const internalInterval = mapInternalInterval(info.interval);
              const fallback = await getCandles(info.symbol, internalInterval, (requests.find(r => r.symbol === info.symbol && r.interval === info.interval)?.limit || 100));
              if (fallback && fallback.length > 0) {
                const values = fallback.map(c => ({
                  datetime: new Date(c.time).toISOString(),
                  open: String(c.open),
                  high: String(c.high),
                  low: String(c.low),
                  close: String(c.close),
                  volume: typeof c.volume === 'number' ? String(c.volume) : undefined,
                }));
                results.set(key, values);
              }
            }
          } catch (e: any) {
            console.error(`❌ Yahoo fallback failed for ${info.symbol} ${info.interval}:`, e.message || e);
          }
        }
      }
    }

    return results;
  } catch (error: any) {
    console.error('Error fetching time series batch:', error.message);
    throw error;
  }
}

/**
 * Fetch time series data from TwelveData (single request - uses batch API internally)
 */
async function fetchTimeSeriesFromTwelveData(
  symbol: string,
  interval: string,
  limit: number
): Promise<Array<{ datetime: string; open: string; high: string; low: string; close: string; volume?: string }>> {
  if (isIndex(symbol)) {
    throw new Error(`Index symbols are not supported by TwelveData: ${symbol}`);
  }

  const results = await fetchTimeSeriesBatch([{ symbol, interval, limit }]);
  const key = `${symbol}_${interval}`;
  return results.get(key) || [];
}

/**
 * Store candles in database
 */
async function storeCandles(
  symbol: string,
  interval: string,
  candles: Array<{ datetime: string; open: string; high: string; low: string; close: string; volume?: string }>
): Promise<void> {
  if (candles.length === 0) {
    return;
  }

  try {
    const bulkOps = candles.map((candle) => {
      const time = new Date(candle.datetime).getTime();
      
      // Validate time
      if (isNaN(time) || time <= 0) {
        console.error(`Invalid datetime for ${symbol} ${interval}: ${candle.datetime}`);
        return null;
      }

      const open = Number.parseFloat(candle.open);
      const high = Number.parseFloat(candle.high);
      const low = Number.parseFloat(candle.low);
      const close = Number.parseFloat(candle.close);

      // Validate prices
      if (isNaN(open) || isNaN(high) || isNaN(low) || isNaN(close)) {
        console.error(`Invalid price data for ${symbol} ${interval} at ${candle.datetime}`);
        return null;
      }

      return {
        updateOne: {
          filter: { symbol, interval, time },
          update: {
            $set: {
              symbol,
              interval,
              time,
              open,
              high,
              low,
              close,
              volume: candle.volume ? Number.parseFloat(candle.volume) : undefined,
            },
          },
          upsert: true,
        },
      };
    }).filter(op => op !== null) as Array<{
      updateOne: {
        filter: { symbol: string; interval: string; time: number };
        update: { $set: any };
        upsert: boolean;
      };
    }>;

    if (bulkOps.length === 0) {
      console.error(`❌ No valid candles to store for ${symbol} ${interval}`);
      return;
    }

    
    const result = await MarketCandle.bulkWrite(bulkOps, { ordered: false });
    

    // Update cache metadata
    const times = candles
      .map((c) => new Date(c.datetime).getTime())
      .filter(t => !isNaN(t) && t > 0);
    
    if (times.length === 0) {
      console.error(`❌ No valid timestamps for ${symbol} ${interval}`);
      return;
    }

    const oldestTime = Math.min(...times);
    const newestTime = Math.max(...times);

    await DataCache.findOneAndUpdate(
      { symbol, interval },
      {
        $set: {
          symbol,
          interval,
          oldestTime,
          newestTime,
          candleCount: bulkOps.length,
          lastFetched: new Date(),
        },
      },
      { upsert: true }
    );

  } catch (error: any) {
    console.error(`❌ Error storing candles for ${symbol} ${interval}:`, error.message);
    console.error(`Error details:`, error);
    throw error;
  }
}

/**
 * Fetch and store time series data for a symbol and timeframe
 */
export async function fetchAndStoreTimeSeries(
  symbol: string,
  timeframe: TimeframeConfig
): Promise<{ success: boolean; candleCount: number; error?: string }> {
  try {
    if (isIndex(symbol)) {
      console.log(`⏭️  Skipping index symbol: ${symbol} (not supported by TwelveData)`);
      return { success: false, candleCount: 0, error: 'Index not supported' };
    }

    console.log(`📊 Fetching ${timeframe.name} data for ${symbol}...`);
    
    const candles = await fetchTimeSeriesFromTwelveData(
      symbol,
      timeframe.interval,
      timeframe.limit
    );

    if (candles.length === 0) {
      console.log(`⚠️  No data received for ${symbol} ${timeframe.name}`);
      return { success: false, candleCount: 0, error: 'No data received' };
    }

    // Reverse to get oldest first (for proper storage)
    const reversedCandles = candles.reverse();
    
    await storeCandles(symbol, timeframe.interval, reversedCandles);
    
    console.log(`✅ Stored ${reversedCandles.length} candles for ${symbol} ${timeframe.name}`);
    
    return { success: true, candleCount: reversedCandles.length };
  } catch (error: any) {
    console.error(`❌ Error fetching/storing ${timeframe.name} data for ${symbol}:`, error.message);
    return { success: false, candleCount: 0, error: error.message };
  }
}

/**
 * Fetch and store time series data for all timeframes for a symbol
 */
export async function fetchAndStoreAllTimeframes(symbol: string): Promise<void> {
  console.log(`\n🔄 Processing symbol: ${symbol}`);
  
  if (isIndex(symbol)) {
    console.log(`⏭️  Skipping index symbol: ${symbol}`);
    return;
  }

  // Use batch API to fetch all timeframes at once
  const requests: BatchRequestItem[] = TIMEFRAME_CONFIGS.map(tf => ({
    symbol,
    interval: tf.interval,
    limit: tf.limit,
  }));

  try {
    const batchResults = await fetchTimeSeriesBatch(requests);

    // Store each timeframe's data
    for (const timeframe of TIMEFRAME_CONFIGS) {
      const key = `${symbol}_${timeframe.interval}`;
      const candles = batchResults.get(key) || [];

      if (candles.length > 0) {
        // Reverse to get oldest first (for proper storage)
        const reversedCandles = candles.reverse();
        console.log(`📥 Preparing to store ${reversedCandles.length} candles for ${symbol} ${timeframe.name} (${timeframe.interval})...`);
        try {
          await storeCandles(symbol, timeframe.interval, reversedCandles);
          console.log(`✅ Successfully stored ${reversedCandles.length} candles for ${symbol} ${timeframe.name}`);
        } catch (error: any) {
          console.error(`❌ Failed to store candles for ${symbol} ${timeframe.name}:`, error.message);
          throw error;
        }
      } else {
        console.log(`⚠️  No data received for ${symbol} ${timeframe.name}`);
      }
    }
  } catch (error: any) {
    console.error(`Error processing ${symbol}:`, error.message);
    // Fallback to individual requests if batch fails
    for (const timeframe of TIMEFRAME_CONFIGS) {
      try {
        await fetchAndStoreTimeSeries(symbol, timeframe);
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (err: any) {
        console.error(`Error processing ${symbol} ${timeframe.name}:`, err.message);
      }
    }
  }
}

/**
 * Update time series data for multiple symbols and a single timeframe using batch API
 */
export async function updateTimeSeriesBatch(
  symbols: string[],
  timeframe: TimeframeConfig
): Promise<Map<string, { success: boolean; newCandles: number }>> {
  const results = new Map<string, { success: boolean; newCandles: number }>();

  // Filter out indices
  const validSymbols = symbols.filter(s => !isIndex(s));
  
  if (validSymbols.length === 0) {
    return results;
  }

  try {
    // Build batch request for all symbols
    const requests: BatchRequestItem[] = validSymbols.map(symbol => ({
      symbol,
      interval: timeframe.interval,
      limit: Math.min(100, timeframe.limit), // Only fetch last 100 candles for updates
    }));

    const batchResults = await fetchTimeSeriesBatch(requests);

    // Process each symbol's data
    await Promise.all(
      validSymbols.map(async (symbol) => {
        try {
          const key = `${symbol}_${timeframe.interval}`;
          const candles = batchResults.get(key) || [];

          if (candles.length === 0) {
            results.set(symbol, { success: false, newCandles: 0 });
            return;
          }

          // Check what we already have
          const cache = await DataCache.findOne({ symbol, interval: timeframe.interval });
          const newestTime = cache?.newestTime || 0;

          // Filter out candles we already have
          const reversedCandles = candles.reverse();
          const newCandles = reversedCandles.filter((c) => {
            const time = new Date(c.datetime).getTime();
            return time > newestTime;
          });

          if (newCandles.length > 0) {
            await storeCandles(symbol, timeframe.interval, newCandles);
            results.set(symbol, { success: true, newCandles: newCandles.length });
          } else {
            results.set(symbol, { success: true, newCandles: 0 });
          }
        } catch (error: any) {
          console.error(`Error updating ${symbol} ${timeframe.name}:`, error.message);
          results.set(symbol, { success: false, newCandles: 0 });
        }
      })
    );

    return results;
  } catch (error: any) {
    console.error(`Error in batch update for ${timeframe.name}:`, error.message);
    // Set all to failed
    validSymbols.forEach(symbol => {
      results.set(symbol, { success: false, newCandles: 0 });
    });
    return results;
  }
}

/**
 * Update time series data for a symbol and timeframe (fetch latest candles)
 */
export async function updateTimeSeries(
  symbol: string,
  timeframe: TimeframeConfig
): Promise<{ success: boolean; newCandles: number }> {
  const batchResults = await updateTimeSeriesBatch([symbol], timeframe);
  return batchResults.get(symbol) || { success: false, newCandles: 0 };
}

/**
 * Get all symbols to process (excluding indices if needed)
 */
export async function getSymbolsToProcess(): Promise<string[]> {
  try {
    // Dynamic import to handle path resolution
    const symbolsModule = await import('../../../src/config/symbols');
    const allSymbols = symbolsModule.allSymbols || [];
    
    return allSymbols.filter(symbol => {
      // Optionally filter out indices if you want to skip them
      // return !isIndex(symbol);
      return true; // Process all symbols
    });
  } catch (error: any) {
    console.error('Error importing symbols:', error.message);
    // Return empty array if import fails
    return [];
  }
}

