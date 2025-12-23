/**
 * TradingView Chart Constants
 * Configuration constants and intervals
 */

import type { IntervalKey } from "@/services/api";

export const INTERVALS: { value: IntervalKey; label: string }[] = [
  { value: "1", label: "1m" },    // Used for 1D timeframe
  { value: "5", label: "5m" },    // Used for 5D timeframe
  { value: "30", label: "30m" },   // Used for 1M timeframe
  { value: "60", label: "1h" },   // Used for 3M timeframe
  { value: "120", label: "2h" },   // Used for 6M timeframe
  { value: "240", label: "4h" },  // Used for 1Y timeframe
  { value: "D", label: "1d" },   // Used for 5Y timeframe
];

export const MAX_CHART_POINTS = 2000;
export const MOBILE_BREAKPOINT = 768;
export const RESIZE_THROTTLE_MS = 150;

