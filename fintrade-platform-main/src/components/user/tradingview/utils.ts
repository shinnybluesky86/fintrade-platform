/**
 * TradingView Chart Utilities
 * Helper functions for chart operations
 */

import type { IntervalKey, Candle } from "@/services/api";
import type { Timeframe, TimeframeConfig, ChartType, UTCTimestamp } from "./types";
import { getSymbolPrecision } from "@/config/symbols";

/**
 * Get timeframe configuration based on selected timeframe and interval
 */
export function getTimeframeConfig(timeframe: Timeframe, interval: IntervalKey = "1"): TimeframeConfig {
  let optimalInterval: IntervalKey = interval;

  switch (timeframe) {
    case "1D":
      optimalInterval = "1"; // 1 minute for 1 day
      break;
    case "5D":
      optimalInterval = "5"; // Keep current or use 5 min
      break;
    case "1M":
      optimalInterval = "30";
      break;
    case "3M":
      optimalInterval = "60";
      break;
    case "6M":
      optimalInterval = "120"; 
      break;
    case "1Y":
      optimalInterval = "240"; 
      break;
    case "5Y":
      optimalInterval = "D"; // Daily for longer timeframes
      break;
    default:
      optimalInterval = "1";
  }

  return {
    interval: optimalInterval,
    label: timeframe
  };
}

/**
 * Intelligent candle sampling/aggregation for large datasets
 * Reduces data points while preserving important price information
 */
export function sampleCandles(candles: Candle[], maxPoints = 2000): Candle[] {
  if (candles.length <= maxPoints) {
    return candles;
  }

  const ratio = Math.ceil(candles.length / maxPoints);
  const sampled: Candle[] = [];

  for (let i = 0; i < candles.length; i += ratio) {
    const chunk = candles.slice(i, Math.min(i + ratio, candles.length));
    if (chunk.length === 0) continue;

    const aggregated: Candle = {
      time: chunk[0].time,
      open: chunk[0].open,
      high: Math.max(...chunk.map((c) => c.high)),
      low: Math.min(...chunk.map((c) => c.low)),
      close: chunk[chunk.length - 1].close,
    };

    sampled.push(aggregated);
  }

  // Always include the last candle to show current price
  if (sampled.length > 0 && candles.length > 0) {
    const lastOriginal = candles[candles.length - 1];
    const lastSampled = sampled[sampled.length - 1];

    if (lastSampled.time !== lastOriginal.time) {
      sampled[sampled.length - 1] = lastOriginal;
    }
  }

  return sampled;
}

/**
 * Filter candles to ensure maximum 5 years of data
 */
export function filterToMax5Years(candles: Candle[]): Candle[] {
  if (candles.length === 0) return candles;

  const now = Date.now();
  const fiveYearsAgo = now - 5 * 365 * 24 * 60 * 60 * 1000;

  return candles.filter((candle) => {
    let t = 0;
    if (typeof candle.time === "number") {
      t = candle.time > 1_000_000_000_000 ? candle.time : candle.time * 1000;
    } else {
      const parsed = Date.parse(String(candle.time));
      t = Number.isNaN(parsed) ? 0 : parsed;
    }
    return t >= fiveYearsAgo;
  });
}

/**
 * Calculate EMA (Exponential Moving Average)
 */
export function calculateEMA(values: number[], period: number): number[] {
  if (!values.length) return [];
  const k = 2 / (period + 1);
  const out: number[] = [];
  let prev = values[0];
  out.push(prev);
  for (let i = 1; i < values.length; i++) {
    const cur = values[i] * k + prev * (1 - k);
    out.push(cur);
    prev = cur;
  }
  return out;
}

/**
 * TradingView-style time format determination based on visible time range
 */
export function getTimeFormatForRange(timeSpanSeconds: number, tickMarkType: any): {
  format: 'minutes' | 'hours' | 'day' | 'month' | 'year' | 'full';
  showTime: boolean;
  showDate: boolean;
  showYear: boolean;
} {
  const timeSpanMinutes = timeSpanSeconds / 60;
  const timeSpanHours = timeSpanMinutes / 60;
  const timeSpanDays = timeSpanHours / 24;
  const timeSpanMonths = timeSpanDays / 30;
  const timeSpanYears = timeSpanDays / 365;

  // TradingView-style logic: format based on visible time span
  if (timeSpanMinutes <= 60) {
    return { format: 'minutes', showTime: true, showDate: false, showYear: false };
  } else if (timeSpanHours <= 24) {
    return { format: 'hours', showTime: true, showDate: false, showYear: false };
  } else if (timeSpanDays <= 7) {
    return { format: 'day', showTime: true, showDate: true, showYear: false };
  } else if (timeSpanDays <= 90) {
    return { format: 'month', showTime: false, showDate: true, showYear: false };
  } else if (timeSpanDays <= 365) {
    return { format: 'year', showTime: false, showDate: false, showYear: true };
  } else {
    return { format: 'full', showTime: false, showDate: false, showYear: true };
  }
}

/**
 * Convert candle data to the appropriate format based on chart type
 */
export function convertCandlesToChartData(
  candles: Candle[],
  chartType: ChartType
): Array<{ time: UTCTimestamp; [key: string]: any }> {
  if (chartType === "Candlestick") {
    return candles.map((c) => ({
      time:
        (typeof c.time === "number"
          ? (c.time > 1_000_000_000_000 ? Math.floor(c.time / 1000) : c.time)
          : Math.floor((Date.parse(String(c.time)) || Date.now()) / 1000)) as UTCTimestamp,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    }));
  } else {
    return candles.map((c) => ({
      time:
        (typeof c.time === "number"
          ? (c.time > 1_000_000_000_000 ? Math.floor(c.time / 1000) : c.time)
          : Math.floor((Date.parse(String(c.time)) || Date.now()) / 1000)) as UTCTimestamp,
      value: c.close,
    }));
  }
}

/**
 * Create update data object based on chart type
 */
export function createUpdateData(
  time: UTCTimestamp,
  price: number,
  chartType: ChartType,
  lastPoint?: any
): { time: UTCTimestamp; [key: string]: any } {
  if (chartType === "Candlestick") {
    const lastOpen = lastPoint?.open || lastPoint?.value || price;
    const lastHigh = lastPoint?.high || lastPoint?.value || price;
    const lastLow = lastPoint?.low || lastPoint?.value || price;
    return {
      time,
      open: lastOpen,
      high: Math.max(lastHigh, price),
      low: Math.min(lastLow, price),
      close: price,
    };
  } else {
    return {
      time,
      value: price,
    };
  }
}

/**
 * Format time for display based on timeframe and interval
 */
export function formatTimeLabel(
  timestamp: number,
  interval: IntervalKey,
  timeframe: Timeframe
): string {
  const date = new Date(timestamp * 1000);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const day = date.getUTCDate();
  const hours = date.getUTCHours();
  const minutes = date.getUTCMinutes();

  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  const isIntraday =
    interval === "1" ||
    interval === "5" ||
    interval === "30" ||
    interval === "60" ||
    interval === "240";
  const isDaily = timeframe === "1D" || timeframe === "5D";
  const isMonthly = timeframe === "1M" || timeframe === "3M" || timeframe === "6M";
  const isYearly = timeframe === "1Y" || timeframe === "5Y";

  if (isIntraday || isDaily) {
    return `${day} ${monthNames[month]} ${hours.toString().padStart(2, "0")}:${minutes
      .toString()
      .padStart(2, "0")}`;
  } else if (isMonthly) {
    return `${day} ${monthNames[month]}`;
  } else if (isYearly) {
    return `${monthNames[month]} ${year}`;
  } else {
    return `${day} ${monthNames[month]}`;
  }
}

/**
 * Format price with appropriate decimals based on symbol
 */
export function formatPrice(price: number, symbol: string): string {
  const precision = getSymbolPrecision(symbol);
  return price.toFixed(precision);
}

/**
 * Get chart theme colors
 */
export function getChartTheme(isDark: boolean) {
  return {
    backgroundColor: isDark ? "#0B1220" : "#FFFFFF",
    textColor: isDark ? "#E5E7EB" : "#111827",
    gridColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
    upColor: "#26a69a",
    downColor: "#ef5350",
    lineColor: "#00D4FF",
    areaTopColor: isDark ? "rgba(0, 212, 255, 0.3)" : "rgba(0, 212, 255, 0.2)",
    areaBottomColor: isDark ? "rgba(0, 212, 255, 0.0)" : "rgba(0, 212, 255, 0.0)",
    crosshairColor: isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)",
  };
}

