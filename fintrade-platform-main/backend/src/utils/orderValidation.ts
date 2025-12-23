/**
 * Order Validation Utilities
 * Validates order prices and timestamps against chart data
 */

import { getCandles } from "../services/dataProxy.js";

export interface OrderValidationResult {
  isValid: boolean;
  orderTimestamp: number;
  orderPrice: number;
  chartPrice?: number;
  chartTimestamp?: number;
  discrepancy?: number;
  message: string;
}

/**
 * Find the candle that contains a specific timestamp
 * Returns the candle's close price (or interpolated price) at that moment
 */
function findCandleForTimestamp(
  candles: Array<{ time: number; open: number; high: number; low: number; close: number }>,
  targetTimestamp: number,
  intervalSeconds: number
): { candle: typeof candles[0] | null; price: number | null } {
  if (candles.length === 0) {
    return { candle: null, price: null };
  }

  // Convert target timestamp to seconds if it's in milliseconds
  const targetTime = targetTimestamp > 1e12 ? Math.floor(targetTimestamp / 1000) : targetTimestamp;

  // Find the candle that contains this timestamp
  // Candles are typically: [time, time + interval)
  for (let i = 0; i < candles.length; i++) {
    const candle = candles[i];
    if (!candle) continue;

    const candleTime = candle.time > 1e12 ? Math.floor(candle.time / 1000) : candle.time;
    const candleEndTime = candleTime + intervalSeconds;

    // Check if target timestamp falls within this candle's time range
    if (targetTime >= candleTime && targetTime < candleEndTime) {
      // Use close price (or interpolate between open and close based on time within candle)
      const timeWithinCandle = targetTime - candleTime;
      const candleDuration = intervalSeconds;
      const progress = candleDuration > 0 ? timeWithinCandle / candleDuration : 0;

      // Interpolate price between open and close based on time progress
      // For more accuracy, we could use high/low, but close is standard
      const interpolatedPrice = candle.open + (candle.close - candle.open) * progress;

      return { candle, price: interpolatedPrice };
    }
  }

  // If no exact match, find the closest candle
  let closestCandle: typeof candles[0] | null = null;
  let minDiff = Number.POSITIVE_INFINITY;

  for (const candle of candles) {
    const candleTime = candle.time > 1e12 ? Math.floor(candle.time / 1000) : candle.time;
    const diff = Math.abs(candleTime - targetTime);
    if (diff < minDiff) {
      minDiff = diff;
      closestCandle = candle;
    }
  }

  if (closestCandle) {
    return { candle: closestCandle, price: closestCandle.close };
  }

  return { candle: null, price: null };
}

/**
 * Validate an order's price and timestamp against chart data
 * 
 * @param symbol - Trading symbol
 * @param orderTimestamp - Order execution timestamp (Date object or milliseconds)
 * @param orderPrice - Price at which order was executed
 * @param interval - Chart interval (e.g., "1", "5", "60", "D")
 * @returns Validation result with discrepancy information
 */
export async function validateOrderAgainstChart(
  symbol: string,
  orderTimestamp: Date | number,
  orderPrice: number,
  interval = "1"
): Promise<OrderValidationResult> {
  try {
    // Convert timestamp to milliseconds
    const timestampMs = orderTimestamp instanceof Date 
      ? orderTimestamp.getTime() 
      : (orderTimestamp > 1e12 ? orderTimestamp : orderTimestamp * 1000);

    // Convert interval to seconds
    const intervalSeconds = parseIntervalToSeconds(interval);

    // Fetch candles around the order timestamp (get enough to cover the time)
    // Fetch 100 candles to ensure we have the order timestamp covered
    const candles = await getCandles(symbol, interval, 100);

    if (candles.length === 0) {
      return {
        isValid: false,
        orderTimestamp: timestampMs,
        orderPrice,
        message: `No chart data available for ${symbol} at interval ${interval}`,
      };
    }

    // Find the candle for this timestamp
    const { candle, price: chartPrice } = findCandleForTimestamp(
      candles,
      timestampMs,
      intervalSeconds
    );

    if (!chartPrice || !candle) {
      return {
        isValid: false,
        orderTimestamp: timestampMs,
        orderPrice,
        chartTimestamp: candle?.time,
        message: `No candle found for timestamp ${new Date(timestampMs).toISOString()}`,
      };
    }

    // Calculate discrepancy (percentage difference)
    const discrepancy = Math.abs(orderPrice - chartPrice);
    const discrepancyPercent = (discrepancy / chartPrice) * 100;

    // Allow small discrepancies due to:
    // 1. Spread (bid/ask difference)
    // 2. Price movement within the candle interval
    // 3. Rounding differences
    // Typical spread for major pairs: 0.01-0.05%, so we allow up to 0.1% discrepancy
    const maxAllowedDiscrepancyPercent = 0.1;
    const isValid = discrepancyPercent <= maxAllowedDiscrepancyPercent;

    return {
      isValid,
      orderTimestamp: timestampMs,
      orderPrice,
      chartPrice,
      chartTimestamp: candle.time,
      discrepancy,
      message: isValid
        ? `Order price matches chart data (discrepancy: ${discrepancyPercent.toFixed(4)}%)`
        : `Order price discrepancy: ${discrepancyPercent.toFixed(4)}% (${orderPrice} vs ${chartPrice})`,
    };
  } catch (error: any) {
    return {
      isValid: false,
      orderTimestamp: orderTimestamp instanceof Date 
        ? orderTimestamp.getTime() 
        : (orderTimestamp > 1e12 ? orderTimestamp : orderTimestamp * 1000),
      orderPrice,
      message: `Validation error: ${error.message}`,
    };
  }
}

/**
 * Parse interval string to seconds
 * Examples: "1" -> 60, "5" -> 300, "60" -> 3600, "D" -> 86400
 */
function parseIntervalToSeconds(interval: string): number {
  const intervalMap: Record<string, number> = {
    "1": 60,        // 1 minute
    "5": 300,       // 5 minutes
    "15": 900,      // 15 minutes
    "30": 1800,     // 30 minutes
    "60": 3600,     // 1 hour
    "120": 7200,    // 2 hours
    "240": 14400,   // 4 hours
    "D": 86400,     // 1 day
    "W": 604800,    // 1 week
    "M": 2592000,   // 1 month (approx)
  };

  return intervalMap[interval] || 60; // Default to 1 minute
}

/**
 * Get the appropriate chart interval for order validation
 * Uses the smallest interval available (1 minute) for maximum accuracy
 */
export function getValidationInterval(symbol: string): string {
  // Always use 1-minute interval for validation to get the most precise price match
  return "1";
}

